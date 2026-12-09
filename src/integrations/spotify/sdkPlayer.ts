import { isAppError, type AppError, type SpotifyTrack } from '../../core';
import type { ApiClient } from './api';
import type { PositionReading, TimerHandle } from './clock';
import { SDK_URL } from './config';
import { spotifyError } from './errors';
import {
  createEstimatedPlayer,
  type PlayerTimers,
  type SpotifySongPlayer,
} from './estimatedPlayer';

export type SdkEvent =
  | 'ready'
  | 'not_ready'
  | 'player_state_changed'
  | 'autoplay_failed'
  | 'initialization_error'
  | 'authentication_error'
  | 'account_error'
  | 'playback_error';

/** Bagian state SDK yang dipakai. Field timestamp tidak didokumentasikan resmi, jadi tidak dibaca. */
export interface SdkStateLike {
  position: number;
  paused: boolean;
  loading?: boolean;
  track_window: {
    current_track: { id: string | null; uri: string; linked_from?: { id: string | null } };
  };
}

/** Subset Spotify.Player yang dipakai, supaya pemutar bisa diuji tanpa SDK asli. */
export interface SdkPlayerLike {
  connect(): Promise<boolean>;
  disconnect(): void;
  pause(): Promise<void>;
  activateElement(): Promise<void>;
  getCurrentState(): Promise<SdkStateLike | null>;
  addListener(event: SdkEvent, cb: (payload: unknown) => void): unknown;
  removeListener(event: SdkEvent, cb?: (payload: unknown) => void): unknown;
}

export interface SpotifySdk {
  Player: new (init: Spotify.PlayerInit) => SdkPlayerLike;
}

/** SDK menolak lingkungan ini (biasanya EME tidak didukung). Layanan beralih ke Connect tanpa galat. */
export class SdkUnsupportedError extends Error {
  constructor(message = 'Web Playback SDK tidak didukung di browser ini') {
    super(message);
    this.name = 'SdkUnsupportedError';
  }
}

type SdkWindow = Window & { Spotify?: SpotifySdk };

const SCRIPT_ID = 'fb-spotify-sdk';
const loads = new WeakMap<Window, Promise<SpotifySdk>>();

/**
 * Memuat SDK hanya saat pemutar browser dibutuhkan. Hanya alamat tetap SDK_URL yang dipakai, dan
 * CSP build membatasi script-src ke sdk.scdn.co.
 */
export function loadSpotifySdk(win: SdkWindow = window, timeoutMs = 15_000): Promise<SpotifySdk> {
  if (win.Spotify !== undefined) return Promise.resolve(win.Spotify);
  const existing = loads.get(win);
  if (existing !== undefined) return existing;

  const promise = new Promise<SpotifySdk>((resolve, reject) => {
    const doc = win.document;
    const fail = (cause?: unknown): void => {
      win.clearTimeout(timer);
      loads.delete(win);
      doc.getElementById(SCRIPT_ID)?.remove();
      reject(spotifyError('spotify-jaringan', cause));
    };
    const timer = win.setTimeout(() => fail(new Error('SDK tidak selesai dimuat')), timeoutMs);
    win.onSpotifyWebPlaybackSDKReady = () => {
      win.clearTimeout(timer);
      if (win.Spotify !== undefined) resolve(win.Spotify);
      else fail(new Error('window.Spotify kosong'));
    };
    const script = doc.createElement('script');
    script.id = SCRIPT_ID;
    script.src = SDK_URL;
    script.async = true;
    script.onerror = (e) => fail(e);
    doc.head.appendChild(script);
  });
  loads.set(win, promise);
  return promise;
}

export interface SdkPlayerDeps {
  sdk: SpotifySdk;
  api: ApiClient;
  track: SpotifyTrack;
  getToken: () => Promise<string>;
  audioOffsetMs: number;
  timers: PlayerTimers;
  readyTimeoutMs?: number;
}

function sameTrack(state: SdkStateLike, track: SpotifyTrack): boolean {
  const cur = state.track_window.current_track;
  return cur.id === track.id || cur.uri === track.uri || cur.linked_from?.id === track.id;
}

export async function createSdkPlayer(deps: SdkPlayerDeps): Promise<SpotifySongPlayer> {
  const { api, track } = deps;
  let onRuntimeError: (e: AppError) => void = () => undefined;

  const sdkPlayer = new deps.sdk.Player({
    name: 'Fantastic Beat',
    getOAuthToken: (cb) => {
      deps
        .getToken()
        .then(cb, (e: unknown) =>
          onRuntimeError(isAppError(e) ? e : spotifyError('spotify-login', e)),
        );
    },
  });

  const attached: Array<[SdkEvent, (p: unknown) => void]> = [];
  const listen = (event: SdkEvent, cb: (p: unknown) => void): void => {
    sdkPlayer.addListener(event, cb);
    attached.push([event, cb]);
  };
  const detachAll = (): void => {
    for (const [event, cb] of attached) sdkPlayer.removeListener(event, cb);
    attached.length = 0;
  };

  let deviceId: string;
  try {
    deviceId = await new Promise<string>((resolve, reject) => {
      let timer: TimerHandle | null = deps.timers.setTimer(
        () => reject(spotifyError('spotify-jaringan')),
        deps.readyTimeoutMs ?? 10_000,
      );
      const settle = (fn: () => void): void => {
        if (timer !== null) deps.timers.clearTimer(timer);
        timer = null;
        fn();
      };
      listen('ready', (p) => {
        const id = (p as { device_id?: unknown } | null)?.device_id;
        settle(() =>
          typeof id === 'string' ? resolve(id) : reject(spotifyError('spotify-jaringan')),
        );
      });
      listen('initialization_error', () => settle(() => reject(new SdkUnsupportedError())));
      listen('authentication_error', () => settle(() => reject(spotifyError('spotify-login'))));
      listen('account_error', () => settle(() => reject(spotifyError('spotify-premium'))));
      sdkPlayer.connect().then(
        (ok) => {
          if (!ok) settle(() => reject(new SdkUnsupportedError()));
        },
        (cause: unknown) => settle(() => reject(new SdkUnsupportedError(String(cause)))),
      );
    });
  } catch (error) {
    detachAll();
    sdkPlayer.disconnect();
    throw error;
  }
  detachAll();

  async function readPosition(): Promise<PositionReading | null> {
    const state = await sdkPlayer.getCurrentState();
    if (state === null || !sameTrack(state, track)) return null;
    return { positionMs: state.position, playing: !state.paused && state.loading !== true };
  }

  const { player, emitError, emitAutoplayBlocked } = createEstimatedPlayer({
    kind: 'spotify-sdk',
    durationSec: track.durationMs / 1000,
    audioOffsetMs: deps.audioOffsetMs,
    timers: deps.timers,
    readPosition,
    async startPlayback(fromSec) {
      if (track.isPlayable === false) throw spotifyError('spotify-lagu-tidak-tersedia');
      // Safari mewajibkan elemen audio diaktifkan dalam gesture; di browser lain tanpa efek.
      await sdkPlayer.activateElement().catch(() => undefined);
      await api.request('PUT', '/me/player/play', {
        query: { device_id: deviceId },
        body: { uris: [track.uri], position_ms: Math.round(fromSec * 1000) },
        kind: 'player',
      });
    },
    async pausePlayback() {
      await sdkPlayer.pause();
    },
    activate: () => sdkPlayer.activateElement(),
    release() {
      detachAll();
      sdkPlayer.disconnect();
    },
  });

  onRuntimeError = emitError;
  listen('not_ready', () => emitError(spotifyError('spotify-jaringan')));
  listen('authentication_error', () => emitError(spotifyError('spotify-login')));
  listen('account_error', () => emitError(spotifyError('spotify-premium')));
  listen('playback_error', () => emitError(spotifyError('spotify-lagu-tidak-tersedia')));
  listen('autoplay_failed', () => emitAutoplayBlocked());
  return player;
}
