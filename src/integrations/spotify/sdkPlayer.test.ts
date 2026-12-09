import { describe, expect, it } from 'vitest';
import type { SpotifyTrack } from '../../core';
import { createApiClient } from './api';
import {
  createSdkPlayer,
  SdkUnsupportedError,
  type SdkEvent,
  type SdkPlayerLike,
  type SdkStateLike,
  type SpotifySdk,
} from './sdkPlayer';
import { createFakeFetch, fakeTimers, flushMicrotasks, noContent } from './testing';

const track: SpotifyTrack = {
  id: 't1',
  uri: 'spotify:track:t1',
  name: 'Lagu',
  artists: ['A'],
  album: 'Al',
  imageUrl: null,
  durationMs: 30_000,
  isrc: null,
  isPlayable: true,
};

// Pemeriksaan tipe saja: Spotify.Player asli harus memenuhi subset yang dipakai pemutar.
const sdkCompatible: (p: Spotify.Player) => SdkPlayerLike = (p) => p;
void sdkCompatible;

type Behaviour = 'ready' | 'init-error' | 'account-error' | 'auth-error' | 'diam' | 'connect-false';

class FakeSdkPlayer implements SdkPlayerLike {
  static last: FakeSdkPlayer | null = null;
  listeners = new Map<SdkEvent, Set<(p: unknown) => void>>();
  disconnected = false;
  paused = 0;
  activated = 0;
  state: SdkStateLike | null = null;
  tokens: string[] = [];

  constructor(
    readonly init: { name: string; getOAuthToken(cb: (t: string) => void): void },
    readonly behaviour: Behaviour,
  ) {
    FakeSdkPlayer.last = this;
  }

  emit(event: SdkEvent, payload: unknown): void {
    for (const cb of this.listeners.get(event) ?? []) cb(payload);
  }

  connect(): Promise<boolean> {
    this.init.getOAuthToken((t) => this.tokens.push(t));
    queueMicrotask(() => {
      if (this.behaviour === 'ready') this.emit('ready', { device_id: 'sdk-dev' });
      if (this.behaviour === 'init-error') this.emit('initialization_error', { message: 'EME' });
      if (this.behaviour === 'account-error') this.emit('account_error', { message: 'premium' });
      if (this.behaviour === 'auth-error') this.emit('authentication_error', { message: 'x' });
    });
    return Promise.resolve(this.behaviour !== 'connect-false');
  }
  disconnect(): void {
    this.disconnected = true;
  }
  pause(): Promise<void> {
    this.paused += 1;
    return Promise.resolve();
  }
  activateElement(): Promise<void> {
    this.activated += 1;
    return Promise.resolve();
  }
  getCurrentState(): Promise<SdkStateLike | null> {
    return Promise.resolve(this.state);
  }
  addListener(event: SdkEvent, cb: (p: unknown) => void): boolean {
    const set = this.listeners.get(event) ?? new Set();
    set.add(cb);
    this.listeners.set(event, set);
    return true;
  }
  removeListener(event: SdkEvent, cb?: (p: unknown) => void): boolean {
    if (cb) this.listeners.get(event)?.delete(cb);
    else this.listeners.delete(event);
    return true;
  }
  listenerCount(): number {
    let n = 0;
    for (const set of this.listeners.values()) n += set.size;
    return n;
  }
}

function fakeSdk(behaviour: Behaviour): SpotifySdk {
  return {
    Player: class extends FakeSdkPlayer {
      constructor(init: { name: string; getOAuthToken(cb: (t: string) => void): void }) {
        super(init, behaviour);
      }
    },
  };
}

function setup(behaviour: Behaviour, readyTimeoutMs = 10_000) {
  const fake = createFakeFetch();
  const timers = fakeTimers();
  const api = createApiClient({
    auth: { getAccessToken: () => Promise.resolve('T'), refresh: () => Promise.resolve('T') },
    fetch: fake.fetch,
    sleep: () => Promise.resolve(),
  });
  const promise = createSdkPlayer({
    sdk: fakeSdk(behaviour),
    api,
    track,
    getToken: () => Promise.resolve('TOKEN'),
    audioOffsetMs: 0,
    timers,
    readyTimeoutMs,
  });
  return { fake, timers, promise };
}

describe('pemutar Web Playback SDK', () => {
  it('menunggu ready lalu play memakai device SDK dan membaca posisi lokal', async () => {
    const { fake, timers, promise } = setup('ready');
    const player = await promise;
    const sdk = FakeSdkPlayer.last as FakeSdkPlayer;
    expect(sdk.init.name).toBe('Fantastic Beat');
    expect(sdk.tokens).toEqual(['TOKEN']);
    expect(player.kind).toBe('spotify-sdk');
    expect(player.syncQuality).toBe('perkiraan');

    fake.queue(noContent());
    await player.play(4);
    expect(sdk.activated).toBe(1);
    expect(fake.requests[0]?.url).toBe(
      'https://api.spotify.com/v1/me/player/play?device_id=sdk-dev',
    );
    expect(JSON.parse(fake.requests[0]?.body ?? '')).toEqual({
      uris: ['spotify:track:t1'],
      position_ms: 4000,
    });

    sdk.state = {
      position: 5000,
      paused: false,
      loading: false,
      track_window: { current_track: { id: 't1', uri: 'spotify:track:t1' } },
    };
    await timers.advance(250);
    expect(player.pollStats().samples).toBe(1);
    expect(fake.requests).toHaveLength(1);
    expect(player.now()).toBeCloseTo(5, 3);

    await player.pause();
    expect(sdk.paused).toBe(1);
    player.dispose();
    expect(sdk.disconnected).toBe(true);
    expect(sdk.listenerCount()).toBe(0);
  });

  it('initialization_error menjadi SdkUnsupportedError agar layanan beralih ke Connect', async () => {
    const { promise } = setup('init-error');
    await expect(promise).rejects.toBeInstanceOf(SdkUnsupportedError);
    expect(FakeSdkPlayer.last?.disconnected).toBe(true);
  });

  it('connect() bernilai false juga dianggap tidak didukung', async () => {
    const { promise } = setup('connect-false');
    await expect(promise).rejects.toBeInstanceOf(SdkUnsupportedError);
  });

  it('account_error menjadi spotify-premium dan authentication_error menjadi spotify-login', async () => {
    await expect(setup('account-error').promise).rejects.toMatchObject({ code: 'spotify-premium' });
    await expect(setup('auth-error').promise).rejects.toMatchObject({ code: 'spotify-login' });
  });

  it('ready yang tidak datang menjadi spotify-jaringan setelah batas waktu', async () => {
    const { promise, timers } = setup('diam', 1000);
    const caught = promise.catch((e: unknown) => e);
    await flushMicrotasks();
    await timers.advance(1000);
    expect(await caught).toMatchObject({ code: 'spotify-jaringan' });
  });

  it('galat saat main diteruskan lewat onError dan autoplay_failed lewat onAutoplayBlocked', async () => {
    const { promise } = setup('ready');
    const player = await promise;
    const sdk = FakeSdkPlayer.last as FakeSdkPlayer;
    const codes: string[] = [];
    let blocked = 0;
    player.onError((e) => codes.push(e.code));
    player.onAutoplayBlocked(() => (blocked += 1));
    sdk.emit('playback_error', { message: 'x' });
    sdk.emit('account_error', { message: 'x' });
    sdk.emit('not_ready', { device_id: 'sdk-dev' });
    sdk.emit('authentication_error', { message: 'x' });
    sdk.emit('autoplay_failed', undefined);
    expect(codes).toEqual([
      'spotify-lagu-tidak-tersedia',
      'spotify-premium',
      'spotify-jaringan',
      'spotify-login',
    ]);
    expect(blocked).toBe(1);
    await player.activate();
    expect(sdk.activated).toBe(1);
    player.dispose();
  });

  it('state lagu lain, jeda, atau sedang memuat tidak dijadikan sampel', async () => {
    const { fake, timers, promise } = setup('ready');
    const player = await promise;
    const sdk = FakeSdkPlayer.last as FakeSdkPlayer;
    fake.queue(noContent());
    await player.play(0);
    const base = {
      position: 100,
      track_window: { current_track: { id: 't1', uri: 'spotify:track:t1' } },
    };
    sdk.state = { ...base, paused: true, loading: false };
    await timers.advance(250);
    sdk.state = { ...base, paused: false, loading: true };
    await timers.advance(250);
    sdk.state = {
      position: 100,
      paused: false,
      loading: false,
      track_window: { current_track: { id: 'lain', uri: 'spotify:track:lain' } },
    };
    await timers.advance(250);
    expect(player.pollStats().samples).toBe(0);
    sdk.state = {
      position: 100,
      paused: false,
      loading: false,
      track_window: {
        current_track: { id: 'relink', uri: 'spotify:track:relink', linked_from: { id: 't1' } },
      },
    };
    await timers.advance(250);
    expect(player.pollStats().samples).toBe(1);
    player.dispose();
  });
});
