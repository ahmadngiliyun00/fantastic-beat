import type { TempoPoint } from './types';

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Indeks elemen terakhir yang nilainya <= t pada array urut naik; -1 bila t sebelum elemen pertama. */
export function lowerIndex(sorted: readonly number[], t: number): number {
  let lo = 0;
  let hi = sorted.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if ((sorted[mid] as number) <= t) {
      found = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return found;
}

/** BPM yang berlaku pada waktu t. */
export function bpmAt(tempo: readonly TempoPoint[], t: number): number {
  if (tempo.length === 0) return 120;
  let bpm = (tempo[0] as TempoPoint).bpm;
  for (const point of tempo) {
    if (point.t <= t) bpm = point.bpm;
    else break;
  }
  return bpm;
}

/** Ketukan terakhir yang sudah lewat dan fase 0 sampai 1 menuju ketukan berikutnya. */
export function beatPosition(
  beats: readonly number[],
  t: number,
): { index: number; phase: number } {
  if (beats.length < 2) return { index: -1, phase: 0 };
  const index = lowerIndex(beats, t);
  if (index < 0) return { index: -1, phase: 0 };
  const start = beats[index] as number;
  const end =
    index + 1 < beats.length
      ? (beats[index + 1] as number)
      : start + (start - (beats[index - 1] as number));
  return { index, phase: clamp((t - start) / (end - start), 0, 1) };
}
