import { isAppError, type AppError } from '../../core';
import type { Auth } from './auth';
import { retryAfterSeconds } from './auth';
import {
  API_BASE,
  DEFAULT_RETRY_AFTER_SEC,
  MAX_RATE_LIMIT_RETRIES,
  REQUEST_TIMEOUT_MS,
} from './config';
import { quotaError, rateLimitError, spotifyError } from './errors';

/** Menentukan arti 403 dan 404, yang berbeda antara endpoint pemutar dan endpoint lain. */
export type RequestKind = 'library' | 'player' | 'track';

export interface RequestOptions {
  query?: Record<string, string | number | undefined>;
  body?: unknown;
  kind?: RequestKind;
}

export interface ApiDeps {
  auth: Pick<Auth, 'getAccessToken' | 'refresh'>;
  fetch: typeof fetch;
  sleep: (ms: number) => Promise<void>;
  timeoutMs?: number;
}

export interface ApiClient {
  /** Mengembalikan body JSON, atau null untuk respons tanpa isi. */
  request(method: 'GET' | 'PUT' | 'POST', path: string, opts?: RequestOptions): Promise<unknown>;
  /** Jumlah permintaan HTTP yang benar-benar dikirim, untuk mencatat beban polling. */
  requestCount(): number;
  /** Membuka lagi endpoint yang dihentikan karena kuota, misalnya setelah login ulang. */
  resetQuota(): void;
}

interface SpotifyErrorBody {
  message: string;
  reason: string;
}

function parseErrorBody(value: unknown): SpotifyErrorBody {
  const root =
    typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
  const inner =
    typeof root.error === 'object' && root.error !== null
      ? (root.error as Record<string, unknown>)
      : root;
  return {
    message: typeof inner.message === 'string' ? inner.message : '',
    reason: typeof inner.reason === 'string' ? inner.reason : '',
  };
}

async function readBody(res: Response): Promise<unknown> {
  const text = await res.text().catch(() => '');
  if (text === '') return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

function buildUrl(path: string, query: RequestOptions['query']): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) params.append(key, String(value));
  }
  const qs = params.toString();
  return `${API_BASE}${path}${qs === '' ? '' : `?${qs}`}`;
}

function statusError(status: number, body: SpotifyErrorBody, kind: RequestKind): AppError {
  if (body.reason === 'NO_ACTIVE_DEVICE') return spotifyError('spotify-tanpa-perangkat');
  if (status === 403) {
    if (/may not be registered/i.test(body.message)) return spotifyError('spotify-belum-terdaftar');
    return spotifyError(kind === 'player' ? 'spotify-premium' : 'spotify-login');
  }
  if (status === 404) {
    return spotifyError(
      kind === 'player' ? 'spotify-tanpa-perangkat' : 'spotify-lagu-tidak-tersedia',
    );
  }
  if (status === 401) return spotifyError('spotify-login');
  if (status >= 500) return spotifyError('spotify-jaringan');
  return spotifyError(kind === 'player' ? 'spotify-lagu-tidak-tersedia' : 'spotify-jaringan');
}

export function createApiClient(deps: ApiDeps): ApiClient {
  const timeoutMs = deps.timeoutMs ?? REQUEST_TIMEOUT_MS;
  const quotaBlocked = new Set<string>();
  let count = 0;

  async function send(
    method: string,
    url: string,
    token: string,
    body: unknown,
  ): Promise<Response> {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(spotifyError('spotify-jaringan'));
      }, timeoutMs);
    });
    const headers: Record<string, string> = { authorization: `Bearer ${token}` };
    if (body !== undefined) headers['content-type'] = 'application/json';
    count += 1;
    try {
      return await Promise.race([
        deps.fetch(url, {
          method,
          headers,
          body: body === undefined ? undefined : JSON.stringify(body),
          signal: controller.signal,
        }),
        timeout,
      ]);
    } catch (cause) {
      if (isAppError(cause)) throw cause;
      throw spotifyError('spotify-jaringan', cause);
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    async request(method, path, opts = {}) {
      const kind = opts.kind ?? 'library';
      const blockKey = `${method} ${path}`;
      if (quotaBlocked.has(blockKey)) throw quotaError();
      const url = buildUrl(path, opts.query);

      let token = await deps.auth.getAccessToken();
      let refreshed = false;
      let rateLimitRetries = 0;
      for (;;) {
        const res = await send(method, url, token, opts.body);
        if (res.ok) return res.status === 204 ? null : await readBody(res);

        const body = parseErrorBody(await readBody(res));
        if (res.status === 401 && !refreshed) {
          refreshed = true;
          token = await deps.auth.refresh(token);
          continue;
        }
        if (res.status === 429) {
          // Kuota habis tidak akan pulih dalam hitungan detik, jadi endpoint itu dihentikan.
          if (body.reason === 'QUOTA_EXCEEDED') {
            quotaBlocked.add(blockKey);
            throw quotaError();
          }
          const waitSec = retryAfterSeconds(res, DEFAULT_RETRY_AFTER_SEC);
          if (rateLimitRetries >= MAX_RATE_LIMIT_RETRIES) throw rateLimitError(waitSec);
          rateLimitRetries += 1;
          await deps.sleep(waitSec * 1000);
          continue;
        }
        throw statusError(res.status, body, kind);
      }
    },
    requestCount: () => count,
    resetQuota: () => quotaBlocked.clear(),
  };
}
