// Rumus jam pemutar buffer dari docs/04-ARSITEKTUR.md bagian 4, dipisah sebagai fungsi murni
// agar bisa diuji dengan jam palsu tanpa AudioContext sungguhan.

/** Margin penjadwalan agar source.start() tidak tertinggal dari jam render. */
export const SCHEDULE_MARGIN_SEC = 0.12;

// Cap waktu keluaran yang tertinggal lebih dari ini dari currentTime dianggap basi
// (misalnya setelah konteks sempat ditangguhkan).
const STALE_STAMP_SEC = 1;

export interface OutputStamp {
  /** Waktu konteks yang sedang terdengar di speaker. */
  contextTime: number;
  /** Timestamp domain performance.now() pada saat yang sama, ms. */
  performanceTime: number;
}

export interface PlaybackAnchor {
  fromSec: number;
  ctxStart: number;
  rate: number;
}

export interface StampSource {
  readonly currentTime: number;
  readonly outputLatency?: number;
  readonly baseLatency?: number;
  getOutputTimestamp?: () => { contextTime?: number; performanceTime?: number };
}

export interface StartPlan {
  anchor: PlaybackAnchor;
  /** Argumen pertama source.start(). */
  when: number;
  /** Argumen kedua source.start(): posisi di dalam buffer. */
  offset: number;
}

/** Argumen source.start() untuk jangkar tertentu. */
export function startArgs(anchor: PlaybackAnchor): StartPlan {
  const { fromSec, ctxStart, rate } = anchor;
  if (fromSec >= 0) return { anchor, when: ctxStart, offset: fromSec };
  // Lead-in dibagi rate supaya waktu-lagu 0 jatuh tepat saat buffer mulai, juga di latihan 0,75.
  return { anchor, when: ctxStart - fromSec / rate, offset: 0 };
}

export function planStart(ctxNow: number, fromSec: number, rate: number): StartPlan {
  return startArgs({ fromSec, ctxStart: ctxNow + SCHEDULE_MARGIN_SEC, rate });
}

export function songTimeAt(anchor: PlaybackAnchor, ctxT: number): number {
  return anchor.fromSec + (ctxT - anchor.ctxStart) * anchor.rate;
}

/** Jangkar baru di ctxT dengan rate baru; waktu-lagu di ctxT tidak berubah. */
export function rebaseAnchor(anchor: PlaybackAnchor, ctxT: number, rate: number): PlaybackAnchor {
  return { fromSec: songTimeAt(anchor, ctxT), ctxStart: ctxT, rate };
}

export function correctSongTime(rawSec: number, audioOffsetMs: number, nudgeMs: number): number {
  return rawSec - audioOffsetMs / 1000 - nudgeMs / 1000;
}

export function audibleContextTime(stamp: OutputStamp, perfMs: number): number {
  return stamp.contextTime + (perfMs - stamp.performanceTime) / 1000;
}

export function contextToPerfMs(stamp: OutputStamp, ctxT: number): number {
  return stamp.performanceTime + (ctxT - stamp.contextTime) * 1000;
}

function positive(value: number | undefined): number | null {
  return value !== undefined && Number.isFinite(value) && value > 0 ? value : null;
}

/** Latensi keluaran perkiraan: outputLatency, lalu baseLatency, lalu 0. */
export function latencyOf(ctx: StampSource): number {
  return positive(ctx.outputLatency) ?? positive(ctx.baseLatency) ?? 0;
}

export function readOutputStamp(ctx: StampSource, perfNow: number): OutputStamp {
  const raw = ctx.getOutputTimestamp?.();
  if (raw) {
    const contextTime = raw.contextTime;
    const performanceTime = raw.performanceTime;
    // Sebelum audio mengalir, browser mengembalikan nol; nilai itu tidak bisa dipakai sebagai jangkar.
    if (
      contextTime !== undefined &&
      performanceTime !== undefined &&
      Number.isFinite(contextTime) &&
      Number.isFinite(performanceTime) &&
      performanceTime > 0 &&
      ctx.currentTime - contextTime <= STALE_STAMP_SEC
    ) {
      return { contextTime, performanceTime };
    }
  }
  return { contextTime: ctx.currentTime - latencyOf(ctx), performanceTime: perfNow };
}
