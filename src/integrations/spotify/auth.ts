import { PKCE_MAX_AGE_MS, REFRESH_MARGIN_MS, TOKEN_URL } from './config';
import { rateLimitError, spotifyError } from './errors';
import {
  buildAuthorizeUrl,
  challengeFromVerifier,
  generateState,
  generateVerifier,
  type CallbackParams,
  type RandomFill,
} from './pkce';
import type { PkceStore, StoredToken, TokenStore } from './tokenStore';

/** Bentuk minimal navigator.locks yang dipakai, supaya bisa diganti di tes. */
export interface LockLike {
  request<T>(name: string, cb: () => Promise<T>): Promise<T>;
}

export interface AuthDeps {
  tokens: TokenStore;
  pkce: PkceStore;
  fetch: typeof fetch;
  /** Jam dinding ms epoch, untuk kedaluwarsa token. */
  now: () => number;
  clientId: () => string;
  locks: LockLike | null;
  random?: RandomFill;
}

export interface Auth {
  /** Menyiapkan verifier dan state lalu mengembalikan URL otorisasi. */
  beginLogin(redirectUri: string): Promise<string>;
  completeLogin(params: CallbackParams): Promise<void>;
  hasToken(): boolean;
  /** Token yang masih berlaku, disegarkan dulu bila tersisa kurang dari 60 detik. */
  getAccessToken(): Promise<string>;
  /** Refresh paksa setelah 401. staleToken adalah token yang baru saja ditolak. */
  refresh(staleToken: string): Promise<string>;
  logout(): void;
}

const LOCK_NAME = 'fb-spotify-refresh';

interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  scope?: string;
}

function parseTokenResponse(value: unknown): TokenResponse | null {
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Record<string, unknown>;
  if (typeof v.access_token !== 'string' || v.access_token === '') return null;
  if (typeof v.expires_in !== 'number' || !Number.isFinite(v.expires_in)) return null;
  return {
    access_token: v.access_token,
    refresh_token: typeof v.refresh_token === 'string' ? v.refresh_token : undefined,
    expires_in: v.expires_in,
    scope: typeof v.scope === 'string' ? v.scope : undefined,
  };
}

async function readJsonSafe(res: Response): Promise<unknown> {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

function oauthErrorName(body: unknown): string {
  if (typeof body === 'object' && body !== null) {
    const e = (body as Record<string, unknown>).error;
    if (typeof e === 'string') return e;
  }
  return '';
}

export function retryAfterSeconds(res: Response, fallback: number): number {
  const raw = res.headers.get('retry-after');
  const n = raw === null ? NaN : Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export function createAuth(deps: AuthDeps): Auth {
  let inFlight: Promise<string> | null = null;

  /** Galat endpoint token. onInvalidGrant dipanggil sebelum melempar agar token bisa dihapus. */
  async function postToken(
    body: URLSearchParams,
    onInvalidGrant: () => void,
  ): Promise<TokenResponse> {
    let res: Response;
    try {
      res = await deps.fetch(TOKEN_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      });
    } catch (cause) {
      throw spotifyError('spotify-jaringan', cause);
    }
    const data = await readJsonSafe(res);
    if (res.ok) {
      const parsed = parseTokenResponse(data);
      if (parsed === null) throw spotifyError('spotify-login');
      return parsed;
    }
    if (res.status === 429) throw rateLimitError(retryAfterSeconds(res, 1));
    if (res.status >= 500) throw spotifyError('spotify-jaringan');
    const name = oauthErrorName(data);
    // Client ID salah bukan salah pengguna, jadi token pengguna tidak dihapus.
    if (name === 'invalid_client') throw spotifyError('spotify-belum-diatur');
    if (name === 'invalid_grant') onInvalidGrant();
    throw spotifyError('spotify-login');
  }

  function requireClientId(): string {
    const id = deps.clientId();
    if (id === '') throw spotifyError('spotify-belum-diatur');
    return id;
  }

  async function doRefresh(stale: string | null): Promise<string> {
    // Dibaca ulang di dalam kunci: tab lain mungkin sudah menyegarkan dan memutar refresh token.
    const current = deps.tokens.load();
    if (current === null) throw spotifyError('spotify-login');
    const fresh = current.expiresAt - REFRESH_MARGIN_MS > deps.now();
    if (fresh && (stale === null || current.accessToken !== stale)) return current.accessToken;

    const clientId = requireClientId();
    const res = await postToken(
      new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: current.refreshToken,
        client_id: clientId,
      }),
      () => deps.tokens.clear(),
    );
    // Bila pemain memutus sambungan selama refresh berjalan, hasilnya tidak boleh disimpan lagi.
    const latest = deps.tokens.load();
    if (latest === null || latest.refreshToken !== current.refreshToken) {
      throw spotifyError('spotify-login');
    }
    const next: StoredToken = {
      accessToken: res.access_token,
      refreshToken: res.refresh_token ?? current.refreshToken,
      expiresAt: deps.now() + res.expires_in * 1000,
      scope: res.scope ?? current.scope,
    };
    deps.tokens.save(next);
    return next.accessToken;
  }

  function singleFlight(stale: string | null): Promise<string> {
    if (inFlight !== null) return inFlight;
    const run = (): Promise<string> => doRefresh(stale);
    const promise = (deps.locks !== null ? deps.locks.request(LOCK_NAME, run) : run()).finally(
      () => {
        inFlight = null;
      },
    );
    inFlight = promise;
    return promise;
  }

  return {
    async beginLogin(redirectUri) {
      const clientId = requireClientId();
      const verifier = generateVerifier(deps.random);
      const state = generateState(deps.random);
      const challenge = await challengeFromVerifier(verifier);
      deps.pkce.save({ verifier, state, redirectUri, createdAt: deps.now() });
      return buildAuthorizeUrl({ clientId, redirectUri, state, challenge });
    },

    async completeLogin(params) {
      const record = deps.pkce.take();
      if (record === null) throw spotifyError('spotify-login');
      if (params.state === '' || params.state !== record.state) throw spotifyError('spotify-login');
      if (deps.now() - record.createdAt > PKCE_MAX_AGE_MS) throw spotifyError('spotify-login');
      if ('error' in params) throw spotifyError('spotify-login');
      const clientId = requireClientId();
      const res = await postToken(
        new URLSearchParams({
          grant_type: 'authorization_code',
          code: params.code,
          redirect_uri: record.redirectUri,
          client_id: clientId,
          code_verifier: record.verifier,
        }),
        () => undefined,
      );
      if (res.refresh_token === undefined || res.refresh_token === '') {
        throw spotifyError('spotify-login');
      }
      deps.tokens.save({
        accessToken: res.access_token,
        refreshToken: res.refresh_token,
        expiresAt: deps.now() + res.expires_in * 1000,
        scope: res.scope ?? '',
      });
    },

    hasToken() {
      return deps.tokens.load() !== null;
    },

    async getAccessToken() {
      const token = deps.tokens.load();
      if (token === null) throw spotifyError('spotify-login');
      if (token.expiresAt - REFRESH_MARGIN_MS > deps.now()) return token.accessToken;
      return singleFlight(null);
    },

    refresh(staleToken) {
      return singleFlight(staleToken);
    },

    logout() {
      deps.tokens.clear();
      deps.pkce.clear();
    },
  };
}
