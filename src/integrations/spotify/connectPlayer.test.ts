import { describe, expect, it } from 'vitest';
import { AppError, type SpotifyTrack } from '../../core';
import { createApiClient } from './api';
import { createConnectPlayer } from './connectPlayer';
import {
  createFakeFetch,
  fakeTimers,
  flushMicrotasks,
  json,
  noContent,
  type RecordedRequest,
} from './testing';

const track: SpotifyTrack = {
  id: 't1',
  uri: 'spotify:track:t1',
  name: 'Lagu',
  artists: ['A'],
  album: 'Al',
  imageUrl: null,
  durationMs: 10_000,
  isrc: null,
  isPlayable: true,
};

function setup(over: Partial<SpotifyTrack> = {}) {
  const fake = createFakeFetch();
  const timers = fakeTimers();
  const api = createApiClient({
    auth: { getAccessToken: () => Promise.resolve('T'), refresh: () => Promise.resolve('T') },
    fetch: fake.fetch,
    sleep: () => Promise.resolve(),
  });
  // Posisi pemutar nyata: mulai dari 2 detik pada perf 0, berjalan seiring jam.
  let trueOffsetSec = 2;
  const playerState = (req: RecordedRequest): Response => {
    if (req.method === 'PUT') return noContent();
    return json(200, {
      is_playing: true,
      progress_ms: Math.round((timers.perfNow() / 1000 + trueOffsetSec) * 1000),
      timestamp: 1,
      item: { type: 'track', id: 't1', uri: 'spotify:track:t1' },
      device: { id: 'd1' },
    });
  };
  const player = createConnectPlayer({
    api,
    track: { ...track, ...over },
    deviceId: 'd1',
    audioOffsetMs: 0,
    timers,
  });
  return {
    fake,
    timers,
    player,
    playerState,
    setOffset: (s: number) => (trueOffsetSec = s),
  };
}

describe('pemutar Spotify Connect', () => {
  it('memenuhi SongPlayer dengan syncQuality perkiraan', () => {
    const { player } = setup();
    expect(player.kind).toBe('spotify-connect');
    expect(player.syncQuality).toBe('perkiraan');
    expect(player.durationSec).toBe(10);
    expect(player.playing).toBe(false);
  });

  it('play mengirim device_id, uris, dan position_ms lalu polling memperbaiki jam', async () => {
    const { fake, timers, player, playerState } = setup();
    fake.queue(playerState);
    await player.play(2);
    expect(fake.requests[0]?.method).toBe('PUT');
    expect(fake.requests[0]?.url).toBe('https://api.spotify.com/v1/me/player/play?device_id=d1');
    expect(JSON.parse(fake.requests[0]?.body ?? '')).toEqual({
      uris: ['spotify:track:t1'],
      position_ms: 2000,
    });
    expect(player.playing).toBe(true);
    await timers.advance(1000);
    expect(fake.requests.slice(1).every((r) => r.url.endsWith('/me/player'))).toBe(true);
    expect(player.now()).toBeCloseTo(timers.perfNow() / 1000 + 2, 3);
    player.dispose();
  });

  it('waktu negatif dimulai dari 0', async () => {
    const { fake, player, playerState } = setup();
    fake.queue(playerState);
    await player.play(-3);
    expect(JSON.parse(fake.requests[0]?.body ?? '').position_ms).toBe(0);
    player.dispose();
  });

  it('lagu yang ditandai tidak bisa diputar ditolak sebelum permintaan', async () => {
    const { fake, player } = setup({ isPlayable: false });
    await expect(player.play(0)).rejects.toMatchObject({ code: 'spotify-lagu-tidak-tersedia' });
    expect(fake.requests).toHaveLength(0);
  });

  it('404 saat play menjadi spotify-tanpa-perangkat', async () => {
    const { fake, player } = setup();
    fake.queue(json(404, { error: { status: 404, message: 'Device not found' } }));
    const err: unknown = await player.play(0).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(AppError);
    expect((err as AppError).code).toBe('spotify-tanpa-perangkat');
    expect(player.playing).toBe(false);
  });

  it('pause membekukan jam lalu mengirim pause ke perangkat', async () => {
    const { fake, timers, player, playerState } = setup();
    fake.queue(playerState);
    await player.play(2);
    await timers.advance(500);
    await player.pause();
    const frozen = player.now();
    const last = fake.requests.at(-1);
    expect(last?.method).toBe('PUT');
    expect(last?.url).toBe('https://api.spotify.com/v1/me/player/pause?device_id=d1');
    const count = fake.requests.length;
    await timers.advance(5000);
    expect(player.now()).toBe(frozen);
    expect(fake.requests).toHaveLength(count);
  });

  it('stop tidak gagal walau perangkat hilang', async () => {
    const { fake, player, playerState } = setup();
    fake.queue(playerState, json(404, {}));
    await player.play(0);
    await expect(player.stop()).resolves.toBeUndefined();
    expect(player.playing).toBe(false);
  });

  it('state lagu lain atau jeda tidak dipakai sebagai sampel', async () => {
    const { fake, timers, player } = setup();
    fake.queue(
      noContent(),
      json(200, { is_playing: true, progress_ms: 99_000, item: { id: 'lain' } }),
    );
    await player.play(1);
    await timers.advance(1000);
    expect(player.pollStats().samples).toBe(0);
    expect(player.now()).toBeCloseTo(2, 6);
    player.dispose();
  });

  it('onEnded terpanggil sekali saat jam melewati durasi', async () => {
    const { fake, timers, player, playerState } = setup();
    fake.queue(playerState);
    let ended = 0;
    player.onEnded(() => (ended += 1));
    await player.play(2);
    await timers.advance(7000);
    expect(ended).toBe(0);
    await timers.advance(2000);
    expect(ended).toBe(1);
    expect(player.playing).toBe(false);
    await timers.advance(2000);
    expect(ended).toBe(1);
  });

  it('nudge dan setRate memenuhi kontrak', async () => {
    const { fake, timers, player, playerState } = setup();
    fake.queue(playerState);
    await player.play(2);
    await timers.advance(250);
    const before = player.now();
    player.nudge(40);
    player.setRate(0.75);
    expect(player.now()).toBeCloseTo(before - 0.04, 6);
    player.dispose();
    await flushMicrotasks();
    expect(timers.pending()).toBe(0);
  });
});
