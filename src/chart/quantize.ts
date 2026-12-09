import { lowerIndex } from '../core/time';

export type GridLevel = 'downbeat' | 'beat' | 'half' | 'quarter';

export interface GridPoint {
  t: number;
  level: GridLevel;
  /** Jarak ke titik grid berikutnya di selang ketukan ini, detik. */
  step: number;
  /** Indeks ketukan asal di beats. */
  beatIndex: number;
}

/** Dua waktu dianggap sama bila selisihnya di bawah 1 ms (06 bagian 7). */
export const TIME_EPS = 0.001;

const FALLBACK_BEAT_SEC = 0.5;

/** Selang ketukan setempat di waktu t. Di luar rentang memakai selang terdekat. */
export function beatIntervalAt(beats: readonly number[], t: number): number {
  if (beats.length < 2) return FALLBACK_BEAT_SEC;
  const i = lowerIndex(beats, t);
  const at = Math.min(Math.max(i, 0), beats.length - 2);
  const interval = (beats[at + 1] as number) - (beats[at] as number);
  return interval > 0 ? interval : FALLBACK_BEAT_SEC;
}

/** true bila sorted berisi nilai yang selisihnya ke t di bawah TIME_EPS. */
export function containsTime(sorted: readonly number[], t: number): boolean {
  const i = lowerIndex(sorted, t + TIME_EPS);
  return i >= 0 && Math.abs((sorted[i] as number) - t) < TIME_EPS;
}

function levelOf(j: number, subdivision: number): GridLevel {
  if (j === 0) return 'beat';
  if (subdivision === 2 || j * 2 === subdivision) return 'half';
  return 'quarter';
}

/**
 * Grid dari beats: setiap selang ketukan dibagi subdivision, sehingga grid ikut melentur
 * saat tempo berubah. Titik di atau setelah durationSec tidak dipakai.
 */
export function buildGrid(
  beats: readonly number[],
  downbeats: readonly number[],
  subdivision: number,
  durationSec: number,
): GridPoint[] {
  const grid: GridPoint[] = [];
  for (let i = 0; i < beats.length; i++) {
    const start = beats[i] as number;
    const interval = beatIntervalAt(beats, start);
    const step = interval / subdivision;
    for (let j = 0; j < subdivision; j++) {
      const t = start + j * step;
      if (t >= durationSec) break;
      const level =
        j === 0 && containsTime(downbeats, start) ? 'downbeat' : levelOf(j, subdivision);
      grid.push({ t, level, step, beatIndex: i });
    }
  }
  return grid;
}

/** Indeks titik grid terdekat bila jaraknya paling jauh 1/4 langkah, atau -1. */
export function snapToGrid(
  grid: readonly GridPoint[],
  times: readonly number[],
  t: number,
): number {
  if (grid.length === 0) return -1;
  const i = lowerIndex(times, t);
  let best = -1;
  let bestDist = Number.POSITIVE_INFINITY;
  for (const k of [i, i + 1]) {
    if (k < 0 || k >= grid.length) continue;
    const dist = Math.abs((times[k] as number) - t);
    if (dist < bestDist) {
      best = k;
      bestDist = dist;
    }
  }
  if (best < 0) return -1;
  const tolerance = (grid[best] as GridPoint).step / 4;
  return bestDist <= tolerance + 1e-9 ? best : -1;
}
