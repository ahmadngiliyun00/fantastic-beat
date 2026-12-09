import type { SongPlayer } from '../core/services';
import {
  SCHEDULE_MARGIN_SEC,
  audibleContextTime,
  correctSongTime,
  planStart,
  readOutputStamp,
  startArgs,
  rebaseAnchor,
  songTimeAt,
  type PlaybackAnchor,
  type StampSource,
} from './clock';

/** Bagian AudioContext yang dipakai pemutar, supaya bisa diuji dengan konteks palsu. */
export type PlayerContext = StampSource &
  Pick<BaseAudioContext, 'createBufferSource'> & {
    readonly state?: AudioContextState;
    resume?: () => Promise<void>;
  };

export interface PlayerDeps {
  ctx: PlayerContext;
  destination: AudioNode;
  perfNow: () => number;
}

// Latihan memakai 0,75; batas bawah 0,5 menjaga lead-in tetap wajar bila nilai aneh masuk.
const MIN_RATE = 0.5;
const MAX_RATE = 1;

export function createBufferPlayer(
  buffer: AudioBuffer,
  opts: { audioOffsetMs: number },
  deps: PlayerDeps,
): SongPlayer {
  const { ctx, destination, perfNow } = deps;
  const listeners = new Set<() => void>();
  let source: AudioBufferSourceNode | null = null;
  let anchor: PlaybackAnchor | null = null;
  // Jangkar sebelum setRate terakhir: audio yang sedang terdengar masih memakai kecepatan lama
  // sampai latensi keluaran lewat, jadi waktu sebelum ctxStart jangkar baru dihitung dengan ini.
  let previous: PlaybackAnchor | null = null;
  let rate = 1;
  let nudgeMs = 0;
  let pausedRaw = 0;
  let disposed = false;
  // Tiap source mendapat nomor; onended dari source lama (karena stop) diabaikan.
  let generation = 0;

  const rawAt = (perfMs: number): number => {
    if (!anchor) return pausedRaw;
    const stamp = readOutputStamp(ctx, perfNow());
    const ctxT = audibleContextTime(stamp, perfMs);
    const active = previous && ctxT < anchor.ctxStart ? previous : anchor;
    return songTimeAt(active, ctxT);
  };

  const silence = (): void => {
    generation++;
    if (!source) return;
    const old = source;
    source = null;
    old.onended = null;
    try {
      old.stop();
    } catch {
      // Source yang belum pernah start atau sudah berhenti boleh diabaikan.
    }
    old.disconnect();
  };

  const startSource = (next: PlaybackAnchor): void => {
    silence();
    const node = ctx.createBufferSource();
    node.buffer = buffer;
    node.playbackRate.value = next.rate;
    node.connect(destination);
    const id = generation;
    node.onended = () => {
      if (id !== generation) return;
      source = null;
      anchor = null;
      pausedRaw = buffer.duration;
      for (const cb of [...listeners]) cb();
    };
    const { when, offset } = startArgs(next);
    node.start(when, offset);
    source = node;
    anchor = next;
    previous = null;
  };

  return {
    kind: 'buffer',
    syncQuality: 'tepat',
    durationSec: buffer.duration,
    get playing() {
      return anchor !== null;
    },
    now() {
      return correctSongTime(rawAt(perfNow()), opts.audioOffsetMs, nudgeMs);
    },
    toSongTime(perfMs) {
      return correctSongTime(rawAt(perfMs), opts.audioOffsetMs, nudgeMs);
    },
    async play(fromSec) {
      if (disposed) return;
      if (ctx.state === 'suspended' && ctx.resume) await ctx.resume();
      startSource(planStart(ctx.currentTime, fromSec, rate).anchor);
    },
    async pause() {
      if (!anchor) return;
      pausedRaw = rawAt(perfNow());
      anchor = null;
      silence();
    },
    async stop() {
      anchor = null;
      pausedRaw = 0;
      nudgeMs = 0;
      silence();
    },
    setRate(value) {
      const next = Math.min(MAX_RATE, Math.max(MIN_RATE, value));
      if (!anchor || !source || next === rate) {
        rate = next;
        return;
      }
      rate = next;
      const ctxNow = ctx.currentTime;
      if (songTimeAt(anchor, ctxNow) < 0) {
        // Masih lead-in: buffer belum berbunyi, jadi jadwal ulang dengan panjang lead-in baru.
        startSource(rebaseAnchor(anchor, ctxNow + SCHEDULE_MARGIN_SEC, next));
        return;
      }
      previous = anchor;
      anchor = rebaseAnchor(anchor, ctxNow, next);
      source.playbackRate.setValueAtTime(next, ctxNow);
    },
    nudge(ms) {
      nudgeMs += ms;
    },
    onEnded(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    dispose() {
      disposed = true;
      anchor = null;
      silence();
      listeners.clear();
    },
  };
}
