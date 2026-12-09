import { lowerIndex } from '../core/time';
import { beatIntervalAt } from './quantize';

export interface HoldContext {
  beats: readonly number[];
  /** Titik grid tingkat itu, urut naik. Ujung hold dibulatkan turun ke salah satunya. */
  gridTimes: readonly number[];
  sectionStarts: readonly number[];
  /** Batas akhir lagu, detik. */
  endLimit: number;
  holdMinBeats: number;
  /** Mudah dan Sedang: hold berhenti sebelum waktu tekan berikutnya di lajur mana pun. */
  blockOtherLanes: boolean;
}

/** Celah 1/16 not antara ujung hold dan nada berikutnya (06 bagian 5.4). */
export function holdGapAt(beats: readonly number[], t: number): number {
  return beatIntervalAt(beats, t) / 4;
}

export function holdMinSecAt(beats: readonly number[], t: number, holdMinBeats: number): number {
  return holdMinBeats * beatIntervalAt(beats, t);
}

function nextSectionStart(sectionStarts: readonly number[], t: number): number {
  const i = lowerIndex(sectionStarts, t + 1e-9);
  const next = sectionStarts[i + 1];
  return next === undefined ? Number.POSITIVE_INFINITY : next;
}

function snapDown(gridTimes: readonly number[], t: number): number {
  const i = lowerIndex(gridTimes, t + 1e-9);
  return i < 0 ? t : (gridTimes[i] as number);
}

/**
 * Durasi hold untuk tiap waktu tekan (urut menurut t). Durasi 0 berarti tap.
 * Urutannya: batasi ke awal bagian dan akhir lagu, bulatkan turun ke grid, lalu sisakan celah
 * sebelum waktu tekan berikutnya bila blockOtherLanes.
 */
export function holdDurations(
  events: ReadonlyArray<{ t: number; dur: number }>,
  ctx: HoldContext,
): number[] {
  return events.map((e, i) => {
    const minSec = holdMinSecAt(ctx.beats, e.t, ctx.holdMinBeats);
    if (e.dur < minSec - 1e-9) return 0;
    const limit = Math.min(e.t + e.dur, nextSectionStart(ctx.sectionStarts, e.t), ctx.endLimit);
    let end = snapDown(ctx.gridTimes, limit);
    const next = events[i + 1];
    if (ctx.blockOtherLanes && next !== undefined) {
      end = Math.min(end, next.t - holdGapAt(ctx.beats, next.t));
    }
    const dur = end - e.t;
    return dur >= minSec - 1e-9 ? dur : 0;
  });
}

/**
 * Memotong hold agar nada berikutnya di lajur yang sama datang paling cepat 1/4 ketukan
 * setelah ujungnya. Hold yang menjadi lebih pendek dari minimal diubah menjadi tap.
 * notes harus urut menurut t.
 */
export function trimHoldsBeforeSameLane(
  notes: ReadonlyArray<{ t: number; lane: number; dur: number }>,
  beats: readonly number[],
  holdMinBeats: number,
): number[] {
  const nextInLane = new Map<number, number>();
  const result = notes.map((n) => n.dur);
  for (let i = notes.length - 1; i >= 0; i--) {
    const n = notes[i] as { t: number; lane: number; dur: number };
    const next = nextInLane.get(n.lane);
    if (n.dur > 0 && next !== undefined) {
      const end = Math.min(n.t + n.dur, next - holdGapAt(beats, next));
      const dur = end - n.t;
      result[i] = dur >= holdMinSecAt(beats, n.t, holdMinBeats) - 1e-9 ? dur : 0;
    }
    nextInLane.set(n.lane, n.t);
  }
  return result;
}
