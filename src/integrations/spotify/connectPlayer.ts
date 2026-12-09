import type { SpotifyTrack } from '../../core';
import type { ApiClient } from './api';
import type { PositionReading } from './clock';
import { spotifyError } from './errors';
import {
  createEstimatedPlayer,
  type PlayerTimers,
  type SpotifySongPlayer,
} from './estimatedPlayer';

export interface ConnectPlayerDeps {
  api: ApiClient;
  track: SpotifyTrack;
  deviceId: string;
  audioOffsetMs: number;
  timers: PlayerTimers;
}

type Raw = Record<string, unknown>;

function asObj(v: unknown): Raw | null {
  return typeof v === 'object' && v !== null ? (v as Raw) : null;
}

/** Lagu yang di-relink Spotify punya id lain, tetapi linked_from menunjuk ke lagu yang diminta. */
export function isSameTrack(item: Raw | null, track: SpotifyTrack): boolean {
  if (item === null) return false;
  return item.id === track.id || item.uri === track.uri || asObj(item.linked_from)?.id === track.id;
}

export function createConnectPlayer(deps: ConnectPlayerDeps): SpotifySongPlayer {
  const { api, track, deviceId } = deps;

  async function readPosition(): Promise<PositionReading | null> {
    const state = asObj(await api.request('GET', '/me/player', { kind: 'player' }));
    if (state === null || !isSameTrack(asObj(state.item), track)) return null;
    if (typeof state.progress_ms !== 'number') return null;
    return { positionMs: state.progress_ms, playing: state.is_playing === true };
  }

  const { player } = createEstimatedPlayer({
    kind: 'spotify-connect',
    durationSec: track.durationMs / 1000,
    audioOffsetMs: deps.audioOffsetMs,
    timers: deps.timers,
    readPosition,
    async startPlayback(fromSec) {
      if (track.isPlayable === false) throw spotifyError('spotify-lagu-tidak-tersedia');
      await api.request('PUT', '/me/player/play', {
        query: { device_id: deviceId },
        body: { uris: [track.uri], position_ms: Math.round(fromSec * 1000) },
        kind: 'player',
      });
    },
    async pausePlayback() {
      await api.request('PUT', '/me/player/pause', {
        query: { device_id: deviceId },
        kind: 'player',
      });
    },
    release() {
      // Connect tidak memegang sumber daya lokal selain timer yang sudah dibersihkan jam.
    },
  });
  return player;
}
