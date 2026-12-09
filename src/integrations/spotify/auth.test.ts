import { describe, expect, it } from 'vitest';
import { AppError } from '../../core';
import { createAuth, type AuthDeps } from './auth';
import { PKCE_KEY, TOKEN_KEY } from './config';
import { challengeFromVerifier } from './pkce';
import { createFakeFetch, json, type FakeFetch } from './testing';
import {
  createPkceStore,
  createTokenStore,
  memoryStorage,
  type KeyValueStorage,
} from './tokenStore';

const REDIRECT = 'http://127.0.0.1:5173/';

function setup(over: Partial<AuthDeps> = {}) {
  const storage = memoryStorage();
  const fake = createFakeFetch();
  let clock = 1_000_000;
  const auth = createAuth({
    tokens: createTokenStore(storage),
    pkce: createPkceStore(storage),
    fetch: fake.fetch,
    now: () => clock,
    clientId: () => 'client-1',
    locks: null,
    ...over,
  });
  return {
    auth,
    storage,
    fake,
    advance: (ms: number) => (clock += ms),
    nowMs: () => clock,
  };
}

function saveToken(storage: KeyValueStorage, expiresAt: number, refreshToken = 'R1'): void {
  createTokenStore(storage).save({ accessToken: 'A1', refreshToken, expiresAt, scope: 's' });
}

async function codeOf(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (e) {
    if (e instanceof AppError) return e.code;
    throw e;
  }
  return 'tidak-gagal';
}

function form(fake: FakeFetch, index: number): Record<string, string> {
  return Object.fromEntries(new URLSearchParams(fake.requests[index]?.body ?? ''));
}

describe('login PKCE', () => {
  it('beginLogin menyimpan verifier dan state lalu mengembalikan URL dengan challenge-nya', async () => {
    const { auth, storage } = setup();
    const url = new URL(await auth.beginLogin(REDIRECT));
    const saved = JSON.parse(storage.getItem(PKCE_KEY) ?? '') as {
      verifier: string;
      state: string;
      redirectUri: string;
    };
    expect(saved.redirectUri).toBe(REDIRECT);
    expect(url.searchParams.get('state')).toBe(saved.state);
    expect(url.searchParams.get('code_challenge')).toBe(
      await challengeFromVerifier(saved.verifier),
    );
    expect(url.searchParams.get('client_id')).toBe('client-1');
  });

  it('tanpa Client ID menolak dengan spotify-belum-diatur', async () => {
    const { auth } = setup({ clientId: () => '' });
    expect(await codeOf(auth.beginLogin(REDIRECT))).toBe('spotify-belum-diatur');
  });

  it('state salah ditolak tanpa menukar kode dan verifier terhapus', async () => {
    const { auth, storage, fake } = setup();
    await auth.beginLogin(REDIRECT);
    expect(await codeOf(auth.completeLogin({ code: 'K', state: 'palsu' }))).toBe('spotify-login');
    expect(fake.requests).toHaveLength(0);
    expect(storage.getItem(PKCE_KEY)).toBeNull();
    expect(auth.hasToken()).toBe(false);
  });

  it('state kosong dan tanpa catatan PKCE ditolak', async () => {
    const { auth, fake } = setup();
    expect(await codeOf(auth.completeLogin({ code: 'K', state: '' }))).toBe('spotify-login');
    expect(fake.requests).toHaveLength(0);
  });

  it('catatan PKCE yang basi ditolak', async () => {
    const { auth, storage, advance } = setup();
    await auth.beginLogin(REDIRECT);
    const { state } = JSON.parse(storage.getItem(PKCE_KEY) ?? '') as { state: string };
    advance(16 * 60_000);
    expect(await codeOf(auth.completeLogin({ code: 'K', state }))).toBe('spotify-login');
  });

  it('galat dari Spotify (login dibatalkan) menjadi spotify-login dan verifier terhapus', async () => {
    const { auth, storage } = setup();
    await auth.beginLogin(REDIRECT);
    const { state } = JSON.parse(storage.getItem(PKCE_KEY) ?? '') as { state: string };
    expect(await codeOf(auth.completeLogin({ error: 'access_denied', state }))).toBe(
      'spotify-login',
    );
    expect(storage.getItem(PKCE_KEY)).toBeNull();
  });

  it('state benar menukar kode dengan body form yang benar lalu menyimpan token', async () => {
    const { auth, storage, fake, nowMs } = setup();
    await auth.beginLogin(REDIRECT);
    const pkce = JSON.parse(storage.getItem(PKCE_KEY) ?? '') as { state: string; verifier: string };
    fake.queue(
      json(200, {
        access_token: 'A',
        refresh_token: 'R',
        expires_in: 3600,
        scope: 'streaming',
        token_type: 'Bearer',
      }),
    );
    await auth.completeLogin({ code: 'KODE', state: pkce.state });
    expect(fake.requests[0]?.url).toBe('https://accounts.spotify.com/api/token');
    expect(fake.requests[0]?.method).toBe('POST');
    expect(fake.requests[0]?.headers['content-type']).toBe('application/x-www-form-urlencoded');
    expect(form(fake, 0)).toEqual({
      grant_type: 'authorization_code',
      code: 'KODE',
      redirect_uri: REDIRECT,
      client_id: 'client-1',
      code_verifier: pkce.verifier,
    });
    expect(JSON.parse(storage.getItem(TOKEN_KEY) ?? '')).toEqual({
      accessToken: 'A',
      refreshToken: 'R',
      expiresAt: nowMs() + 3_600_000,
      scope: 'streaming',
    });
    expect(storage.getItem(PKCE_KEY)).toBeNull();
    expect(await auth.getAccessToken()).toBe('A');
  });

  it('respons token tanpa refresh_token saat login ditolak', async () => {
    const { auth, storage, fake } = setup();
    await auth.beginLogin(REDIRECT);
    const { state } = JSON.parse(storage.getItem(PKCE_KEY) ?? '') as { state: string };
    fake.queue(json(200, { access_token: 'A', expires_in: 3600 }));
    expect(await codeOf(auth.completeLogin({ code: 'K', state }))).toBe('spotify-login');
    expect(auth.hasToken()).toBe(false);
  });
});

describe('refresh token', () => {
  it('token yang masih jauh dari kedaluwarsa dipakai tanpa refresh', async () => {
    const { auth, storage, fake, nowMs } = setup();
    saveToken(storage, nowMs() + 120_000);
    expect(await auth.getAccessToken()).toBe('A1');
    expect(fake.requests).toHaveLength(0);
  });

  it('menyegarkan 60 detik sebelum kedaluwarsa dan menyimpan refresh token baru', async () => {
    const { auth, storage, fake, nowMs } = setup();
    saveToken(storage, nowMs() + 59_000);
    fake.queue(json(200, { access_token: 'A2', refresh_token: 'R2', expires_in: 3600 }));
    expect(await auth.getAccessToken()).toBe('A2');
    expect(form(fake, 0)).toEqual({
      grant_type: 'refresh_token',
      refresh_token: 'R1',
      client_id: 'client-1',
    });
    expect(createTokenStore(storage).load()).toMatchObject({
      accessToken: 'A2',
      refreshToken: 'R2',
      expiresAt: nowMs() + 3_600_000,
    });
  });

  it('memakai refresh token lama bila respons tidak membawa yang baru', async () => {
    const { auth, storage, fake, nowMs } = setup();
    saveToken(storage, nowMs() - 1);
    fake.queue(json(200, { access_token: 'A2', expires_in: 3600 }));
    await auth.getAccessToken();
    expect(createTokenStore(storage).load()?.refreshToken).toBe('R1');
  });

  it('beberapa pemanggil bersamaan hanya memicu satu refresh', async () => {
    const { auth, storage, fake, nowMs } = setup();
    saveToken(storage, nowMs() - 1);
    fake.queue(json(200, { access_token: 'A2', expires_in: 3600 }));
    const tokens = await Promise.all([
      auth.getAccessToken(),
      auth.getAccessToken(),
      auth.refresh('A1'),
    ]);
    expect(tokens).toEqual(['A2', 'A2', 'A2']);
    expect(fake.requests).toHaveLength(1);
  });

  it('refresh paksa setelah 401 tidak mengulang bila token sudah diganti pemanggil lain', async () => {
    const { auth, storage, fake, nowMs } = setup();
    saveToken(storage, nowMs() + 600_000);
    fake.queue(json(200, { access_token: 'A2', expires_in: 3600 }));
    expect(await auth.refresh('A1')).toBe('A2');
    expect(await auth.refresh('A1')).toBe('A2');
    expect(fake.requests).toHaveLength(1);
  });

  it('memakai navigator.locks bila ada', async () => {
    const names: string[] = [];
    const locks = {
      request: <T>(name: string, cb: () => Promise<T>): Promise<T> => {
        names.push(name);
        return cb();
      },
    };
    const { auth, storage, fake, nowMs } = setup({ locks });
    saveToken(storage, nowMs() - 1);
    fake.queue(json(200, { access_token: 'A2', expires_in: 3600 }));
    await auth.getAccessToken();
    expect(names).toEqual(['fb-spotify-refresh']);
  });

  it('invalid_grant menghapus token dan meminta login ulang', async () => {
    const { auth, storage, fake, nowMs } = setup();
    saveToken(storage, nowMs() - 1);
    fake.queue(json(400, { error: 'invalid_grant', error_description: 'Refresh token revoked' }));
    expect(await codeOf(auth.getAccessToken())).toBe('spotify-login');
    expect(storage.getItem(TOKEN_KEY)).toBeNull();
    expect(auth.hasToken()).toBe(false);
  });

  it('invalid_client menjadi spotify-belum-diatur tanpa menghapus token', async () => {
    const { auth, storage, fake, nowMs } = setup();
    saveToken(storage, nowMs() - 1);
    fake.queue(json(400, { error: 'invalid_client' }));
    expect(await codeOf(auth.getAccessToken())).toBe('spotify-belum-diatur');
    expect(auth.hasToken()).toBe(true);
  });

  it('galat jaringan, 5xx, dan 429 dari endpoint token tidak menghapus token', async () => {
    const { auth, storage, fake, nowMs } = setup();
    saveToken(storage, nowMs() - 1);
    fake.queue(
      () => Promise.reject(new TypeError('Failed to fetch')),
      json(503, {}),
      json(429, {}, { 'retry-after': '7' }),
    );
    expect(await codeOf(auth.getAccessToken())).toBe('spotify-jaringan');
    expect(await codeOf(auth.getAccessToken())).toBe('spotify-jaringan');
    await expect(auth.getAccessToken()).rejects.toThrow('Tunggu 7 detik');
    expect(auth.hasToken()).toBe(true);
  });

  it('tanpa token getAccessToken meminta login', async () => {
    const { auth } = setup();
    expect(await codeOf(auth.getAccessToken())).toBe('spotify-login');
  });

  it('logout menghapus token dan catatan PKCE', async () => {
    const { auth, storage, nowMs } = setup();
    await auth.beginLogin(REDIRECT);
    saveToken(storage, nowMs() + 1e6);
    auth.logout();
    expect(storage.getItem(TOKEN_KEY)).toBeNull();
    expect(storage.getItem(PKCE_KEY)).toBeNull();
  });
});
