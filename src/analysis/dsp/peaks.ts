import { movingMedian } from './stats';

export interface PeakOptions {
  /** Radius maksimum setempat dalam bingkai (3 bingkai, sekitar 35 ms). */
  maxRadius: number;
  /** Radius median setempat dalam bingkai (13 bingkai, sekitar 150 ms). */
  medianRadius: number;
  delta: number;
  lambda: number;
  /** Jarak dari onset sebelumnya harus lebih dari ini (bingkai). */
  minGap: number;
}

/** Nilai awal dari 06-PIPELINE-BEATMAP bagian 4.3. */
export const DEFAULT_PEAK_OPTIONS: PeakOptions = {
  maxRadius: 3,
  medianRadius: 13,
  delta: 0.05,
  lambda: 1,
  minGap: 3,
};

/** Pemilihan puncak adaptif: maksimum setempat, di atas median setempat, dan berjarak cukup. */
export function pickPeaks(o: ArrayLike<number>, options: Partial<PeakOptions> = {}): number[] {
  const opts = { ...DEFAULT_PEAK_OPTIONS, ...options };
  const n = o.length;
  if (n === 0) return [];
  const med = movingMedian(o, opts.medianRadius);
  const peaks: number[] = [];
  let last = -Infinity;
  for (let i = 0; i < n; i++) {
    const value = o[i] as number;
    if (value <= opts.delta + opts.lambda * (med[i] as number)) continue;
    if (i - last <= opts.minGap) continue;
    let isMax = true;
    const from = Math.max(0, i - opts.maxRadius);
    const to = Math.min(n - 1, i + opts.maxRadius);
    for (let j = from; j <= to; j++) {
      if ((o[j] as number) > value) {
        isMax = false;
        break;
      }
    }
    if (!isMax) continue;
    peaks.push(i);
    last = i;
  }
  return peaks;
}
