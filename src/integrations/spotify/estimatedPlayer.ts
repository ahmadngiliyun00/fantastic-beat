import type { AppError, SongPlayer } from '../../core';
import { createPollingClock, type PositionReading, type TimerHandle } from './clock';

/** Pemutar Spotify dengan saluran galat tambahan, karena SongPlayer tidak punya event galat. */
export interface SpotifySongPlayer extends SongPlayer {
  readonly kind: 'spotify-sdk' | 'spotify-connect';
  /** Galat saat lagu berjalan (misalnya pemutaran ditolak atau koneksi SDK putus). */
  onError(cb: (error: AppError) => void): () => void;
  /** Browser menahan putar otomatis (event SDK autoplay_failed). UI menampilkan Ketuk untuk memutar. */
  onAutoplayBlocked(cb: () => void): () => void;
  /** Dipanggil di dalam gesture pengguna setelah autoplay ditahan. Tanpa efek di Connect. */
  activate(): Promise<void>;
  /** Ringkasan polling untuk dicatat di STATUS.md saat uji perangkat. */
  pollStats(): { samples: number; rejected: number; polls: number };
}

export interface PlayerTimers {
  perfNow: () => number;
  setTimer: (cb: () => void, ms: number) => TimerHandle;
  clearTimer: (handle: TimerHandle) => void;
}

export interface EstimatedPlayerSpec {
  kind: 'spotify-sdk' | 'spotify-connect';
  durationSec: number;
  audioOffsetMs: number;
  timers: PlayerTimers;
  readPosition(): Promise<PositionReading | null>;
  startPlayback(fromSec: number): Promise<void>;
  pausePlayback(): Promise<void>;
  /** Melepas sumber daya pemutar (listener SDK, koneksi). Dipanggil sekali dari dispose(). */
  release(): void;
  activate?(): Promise<void>;
}

const END_CHECK_MS = 250;

export function createEstimatedPlayer(spec: EstimatedPlayerSpec): {
  player: SpotifySongPlayer;
  emitError: (error: AppError) => void;
  emitAutoplayBlocked: () => void;
} {
  const clock = createPollingClock({
    perfNow: spec.timers.perfNow,
    setTimer: spec.timers.setTimer,
    clearTimer: spec.timers.clearTimer,
    readPosition: () => spec.readPosition(),
    audioOffsetMs: spec.audioOffsetMs,
  });
  const endedListeners = new Set<() => void>();
  const errorListeners = new Set<(e: AppError) => void>();
  const autoplayListeners = new Set<() => void>();
  let endTimer: TimerHandle | null = null;
  let disposed = false;

  function stopEndWatch(): void {
    if (endTimer !== null) spec.timers.clearTimer(endTimer);
    endTimer = null;
  }

  // Akhir lagu dihitung dari jam perkiraan, karena state pemutar hanya dibaca tiap 2 detik.
  function watchEnd(): void {
    endTimer = spec.timers.setTimer(() => {
      endTimer = null;
      if (!clock.playing) return;
      if (clock.now() >= spec.durationSec) {
        clock.freeze();
        for (const cb of [...endedListeners]) cb();
        return;
      }
      watchEnd();
    }, END_CHECK_MS);
  }

  const player: SpotifySongPlayer = {
    kind: spec.kind,
    syncQuality: 'perkiraan',
    durationSec: spec.durationSec,
    get playing() {
      return clock.playing;
    },
    now: () => clock.now(),
    toSongTime: (perfMs) => clock.toSongTime(perfMs),
    async play(fromSec) {
      if (disposed) return;
      // Spotify tidak bisa mulai dari waktu negatif; chart Spotify sudah menyisakan 3 detik awal.
      const from = Math.max(0, fromSec);
      stopEndWatch();
      await spec.startPlayback(from);
      if (disposed) return;
      clock.start(from);
      watchEnd();
    },
    async pause() {
      clock.freeze();
      stopEndWatch();
      if (!disposed) await spec.pausePlayback();
    },
    async stop() {
      clock.freeze();
      stopEndWatch();
      if (disposed) return;
      // Keluar dari lagu tidak boleh tertahan oleh galat jaringan atau perangkat yang hilang.
      await spec.pausePlayback().catch(() => undefined);
    },
    setRate() {
      // Kecepatan latihan hanya untuk pemutar buffer (kontrak SongPlayer).
    },
    nudge: (ms) => clock.nudge(ms),
    onEnded(cb) {
      endedListeners.add(cb);
      return () => endedListeners.delete(cb);
    },
    onError(cb) {
      errorListeners.add(cb);
      return () => errorListeners.delete(cb);
    },
    onAutoplayBlocked(cb) {
      autoplayListeners.add(cb);
      return () => autoplayListeners.delete(cb);
    },
    async activate() {
      if (!disposed && spec.activate) await spec.activate();
    },
    pollStats: () => clock.stats(),
    dispose() {
      if (disposed) return;
      disposed = true;
      clock.dispose();
      stopEndWatch();
      endedListeners.clear();
      errorListeners.clear();
      autoplayListeners.clear();
      spec.release();
    },
  };

  return {
    player,
    emitError(error) {
      for (const cb of [...errorListeners]) cb(error);
    },
    emitAutoplayBlocked() {
      for (const cb of [...autoplayListeners]) cb();
    },
  };
}
