import { describe, expect, it } from 'vitest';
import { AppError } from '../../core';
import { createApiClient } from './api';
import { createFakeFetch, json, noContent } from './testing';

function setup(timeoutMs = 10_000) {
  const fake = createFakeFetch();
  const sleeps: number[] = [];
  let token = 'A1';
  const refreshed: string[] = [];
  const api = createApiClient({
    auth: {
      getAccessToken: () => Promise.resolve(token),
      refresh: (stale) => {
        refreshed.push(stale);
        token = 'A2';
        return Promise.resolve(token);
      },
    },
    fetch: fake.fetch,
    sleep: (ms) => {
      sleeps.push(ms);
      return Promise.resolve();
    },
    timeoutMs,
  });
  return { api, fake, sleeps, refreshed };
}

async function errorOf(promise: Promise<unknown>): Promise<AppError> {
  try {
    await promise;
  } catch (e) {
    if (e instanceof AppError) return e;
    throw e;
  }
  throw new Error('tidak gagal');
}

const spotifyErr = (status: number, message: string, reason?: string) =>
  json(status, { error: { status, message, ...(reason ? { reason } : {}) } });

describe('klien API', () => {
  it('mengirim token Bearer dan query ke basis API', async () => {
    const { api, fake } = setup();
    fake.queue(json(200, { ok: 1 }));
    expect(await api.request('GET', '/me/tracks', { query: { offset: 0, limit: 20 } })).toEqual({
      ok: 1,
    });
    expect(fake.requests[0]?.url).toBe('https://api.spotify.com/v1/me/tracks?offset=0&limit=20');
    expect(fake.requests[0]?.headers.authorization).toBe('Bearer A1');
    expect(api.requestCount()).toBe(1);
  });

  it('mengirim body JSON dan menerima 204 sebagai null', async () => {
    const { api, fake } = setup();
    fake.queue(noContent());
    const res = await api.request('PUT', '/me/player/play', {
      query: { device_id: 'd 1' },
      body: { uris: ['spotify:track:x'], position_ms: 0 },
      kind: 'player',
    });
    expect(res).toBeNull();
    expect(fake.requests[0]?.url).toBe('https://api.spotify.com/v1/me/player/play?device_id=d+1');
    expect(fake.requests[0]?.headers['content-type']).toBe('application/json');
    expect(JSON.parse(fake.requests[0]?.body ?? '')).toEqual({
      uris: ['spotify:track:x'],
      position_ms: 0,
    });
  });

  it('401 memicu satu refresh lalu satu ulangan dengan token baru', async () => {
    const { api, fake, refreshed } = setup();
    fake.queue(spotifyErr(401, 'The access token expired'), json(200, { id: 'u' }));
    expect(await api.request('GET', '/me')).toEqual({ id: 'u' });
    expect(refreshed).toEqual(['A1']);
    expect(fake.requests[1]?.headers.authorization).toBe('Bearer A2');
  });

  it('401 lagi setelah refresh meminta login ulang', async () => {
    const { api, fake, refreshed } = setup();
    fake.queue(spotifyErr(401, 'x'), spotifyErr(401, 'x'));
    expect((await errorOf(api.request('GET', '/me'))).code).toBe('spotify-login');
    expect(refreshed).toHaveLength(1);
    expect(fake.requests).toHaveLength(2);
  });

  it('403 akun belum terdaftar memakai kode spotify-belum-terdaftar', async () => {
    const { api, fake } = setup();
    fake.queue(
      spotifyErr(
        403,
        'Check settings on https://developer.spotify.com/dashboard, the user may not be registered.',
      ),
    );
    const err = await errorOf(api.request('GET', '/me'));
    expect(err.code).toBe('spotify-belum-terdaftar');
    expect(err.message).toContain('belum terdaftar');
  });

  it('403 dari pemutar berarti Premium, dari pustaka berarti login', async () => {
    const { api, fake } = setup();
    fake.queue(spotifyErr(403, 'Player command failed: Premium required', 'PREMIUM_REQUIRED'));
    expect((await errorOf(api.request('PUT', '/me/player/play', { kind: 'player' }))).code).toBe(
      'spotify-premium',
    );
    fake.queue(spotifyErr(403, 'Insufficient client scope'));
    expect((await errorOf(api.request('GET', '/me/tracks'))).code).toBe('spotify-login');
  });

  it('404 dari pemutar berarti tanpa perangkat, dari lagu berarti tidak tersedia', async () => {
    const { api, fake } = setup();
    fake.queue(spotifyErr(404, 'Device not found', 'NO_ACTIVE_DEVICE'));
    expect((await errorOf(api.request('PUT', '/me/player/pause', { kind: 'player' }))).code).toBe(
      'spotify-tanpa-perangkat',
    );
    fake.queue(spotifyErr(404, 'Not found'));
    expect((await errorOf(api.request('GET', '/tracks/x', { kind: 'track' }))).code).toBe(
      'spotify-lagu-tidak-tersedia',
    );
  });

  it('NO_ACTIVE_DEVICE di status lain tetap tanpa perangkat', async () => {
    const { api, fake } = setup();
    fake.queue(spotifyErr(403, 'No active device', 'NO_ACTIVE_DEVICE'));
    expect((await errorOf(api.request('PUT', '/me/player/play', { kind: 'player' }))).code).toBe(
      'spotify-tanpa-perangkat',
    );
  });

  it('429 menunggu Retry-After lalu berhasil', async () => {
    const { api, fake, sleeps } = setup();
    fake.queue(json(429, {}, { 'retry-after': '2' }), json(200, { ok: true }));
    expect(await api.request('GET', '/me/playlists')).toEqual({ ok: true });
    expect(sleeps).toEqual([2000]);
  });

  it('429 tanpa Retry-After menunggu 1 detik, diulang paling banyak 3 kali', async () => {
    const { api, fake, sleeps } = setup();
    fake.queue(json(429, {}));
    const err = await errorOf(api.request('GET', '/me/playlists'));
    expect(err.code).toBe('spotify-batas-permintaan');
    expect(err.message).toBe(
      'Spotify sedang membatasi permintaan. Tunggu 1 detik, lalu coba lagi.',
    );
    expect(sleeps).toEqual([1000, 1000, 1000]);
    expect(fake.requests).toHaveLength(4);
  });

  it('pesan batas permintaan memakai Retry-After terakhir', async () => {
    const { api, fake } = setup();
    fake.queue(json(429, {}, { 'retry-after': '5' }));
    expect((await errorOf(api.request('GET', '/me'))).message).toContain('Tunggu 5 detik');
  });

  it('QUOTA_EXCEEDED tidak diulang dan endpoint itu dihentikan selama sesi', async () => {
    const { api, fake, sleeps } = setup();
    fake.queue(
      json(429, { error: { status: 429, reason: 'QUOTA_EXCEEDED' } }, { 'retry-after': '60' }),
    );
    const err = await errorOf(api.request('GET', '/me/tracks', { query: { offset: 0 } }));
    expect(err.code).toBe('spotify-batas-permintaan');
    expect(err.message).toContain('Kuota Spotify');
    expect(sleeps).toEqual([]);
    const again = await errorOf(api.request('GET', '/me/tracks', { query: { offset: 20 } }));
    expect(again.message).toContain('Kuota Spotify');
    expect(fake.requests).toHaveLength(1);
    fake.queue(json(200, {}));
    await api.request('GET', '/me');
    expect(fake.requests).toHaveLength(2);
    api.resetQuota();
    await api.request('GET', '/me/tracks');
    expect(fake.requests).toHaveLength(3);
  });

  it('5xx dan fetch gagal menjadi spotify-jaringan', async () => {
    const { api, fake } = setup();
    fake.queue(json(502, {}));
    expect((await errorOf(api.request('GET', '/me'))).code).toBe('spotify-jaringan');
    fake.queue(() => Promise.reject(new TypeError('Failed to fetch')));
    expect((await errorOf(api.request('GET', '/me'))).code).toBe('spotify-jaringan');
  });

  it('batas waktu habis membatalkan permintaan dan menjadi spotify-jaringan', async () => {
    const { api, fake } = setup(5);
    fake.queue(
      (req) =>
        new Promise<Response>((_, reject) => {
          void req;
          setTimeout(() => reject(new DOMException('aborted', 'AbortError')), 50);
        }),
    );
    const started = Date.now();
    expect((await errorOf(api.request('GET', '/me'))).code).toBe('spotify-jaringan');
    expect(Date.now() - started).toBeLessThan(45);
  });

  it('galat token dari auth diteruskan apa adanya', async () => {
    const fake = createFakeFetch();
    const api = createApiClient({
      auth: {
        getAccessToken: () => Promise.reject(new AppError('spotify-login', 'x')),
        refresh: () => Promise.reject(new Error('tidak dipanggil')),
      },
      fetch: fake.fetch,
      sleep: () => Promise.resolve(),
    });
    expect((await errorOf(api.request('GET', '/me'))).code).toBe('spotify-login');
    expect(fake.requests).toHaveLength(0);
  });
});
