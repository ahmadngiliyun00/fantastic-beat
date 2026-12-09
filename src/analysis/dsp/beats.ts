import type { TempoPoint } from '../../core/types';
import { mean, median, std } from './stats';
import { DEFAULT_BPM } from './tempo';

/** Bobot konsistensi tempo awal Ellis (2007). */
export const BEAT_ALPHA = 400;
/** Ketukan di awal dan akhir yang lebih lemah dari 30 persen median kekuatan ketukan dibuang. */
export const TRIM_RATIO = 0.3;
/** Titik tempo baru hanya bila tempo berubah lebih dari 2 persen. */
export const TEMPO_CHANGE_RATIO = 0.02;
const BARS_PER_TEMPO_WINDOW = 8;

/**
 * Pelacakan ketukan pemrograman dinamis (Ellis, 2007). Mengembalikan indeks bingkai ketukan,
 * urut naik. Amplop dinormalisasi ke simpangan baku 1 supaya alpha tidak bergantung volume.
 */
export function trackBeats(env: Float32Array, periodFrames: number, alpha = BEAT_ALPHA): number[] {
  const n = env.length;
  if (n === 0 || !(periodFrames > 0)) return [];
  const sd = std(env) || 1;
  const o = new Float64Array(n);
  for (let i = 0; i < n; i++) o[i] = (env[i] as number) / sd;

  const minBack = Math.max(1, Math.round(periodFrames / 2));
  const maxBack = Math.max(minBack, Math.round(2 * periodFrames));
  // Penalti F(dt) = -(log(dt / tp))^2 per jarak, dihitung sekali.
  const penalty = new Float64Array(maxBack + 1);
  for (let d = minBack; d <= maxBack; d++) penalty[d] = -alpha * Math.log(d / periodFrames) ** 2;

  const score = new Float64Array(n);
  const backlink = new Int32Array(n).fill(-1);
  for (let t = 0; t < n; t++) {
    let bestScore = -Infinity;
    let bestPrev = -1;
    const from = Math.max(0, t - maxBack);
    const to = t - minBack;
    for (let u = from; u <= to; u++) {
      const s = (score[u] as number) + (penalty[t - u] as number);
      if (s > bestScore) {
        bestScore = s;
        bestPrev = u;
      }
    }
    // Hanya bingkai awal tanpa pendahulu yang memulai deret baru, supaya bagian hening di
    // tengah lagu tidak memutus deret ketukan.
    if (bestPrev < 0) {
      score[t] = o[t] as number;
    } else {
      score[t] = (o[t] as number) + bestScore;
      backlink[t] = bestPrev;
    }
  }

  // Ketukan terakhir: skor terbesar dalam satu periode terakhir.
  let last = n - 1;
  const tailFrom = Math.max(0, n - Math.round(periodFrames));
  for (let t = tailFrom; t < n; t++) if ((score[t] as number) > (score[last] as number)) last = t;

  const beats: number[] = [];
  for (let t = last; t >= 0; t = backlink[t] as number) beats.push(t);
  return beats.reverse();
}

/** Membuang ketukan lemah di awal dan akhir saja (mirip opsi trim librosa). */
export function trimWeakBeats<T>(
  beats: readonly T[],
  strength: readonly number[],
  ratio = TRIM_RATIO,
): T[] {
  if (beats.length === 0) return [];
  const threshold = ratio * median(strength);
  let from = 0;
  let to = beats.length - 1;
  while (from <= to && (strength[from] as number) < threshold) from++;
  while (to >= from && (strength[to] as number) < threshold) to--;
  return beats.slice(from, to + 1);
}

/**
 * Tempo setempat tiap 8 birama. Tempo jendela adalah rata-rata selang yang berada dalam
 * 10 persen dari mediannya: median saja terkunci ke kelipatan bingkai, rata-rata selang
 * bersih membatalkan galat pembulatan itu.
 */
export function tempoCurve(
  beats: readonly number[],
  beatsPerBar: number,
  fallbackBpm = DEFAULT_BPM,
): TempoPoint[] {
  if (beats.length < 2) return [{ t: 0, bpm: fallbackBpm }];
  const windowBeats = beatsPerBar * BARS_PER_TEMPO_WINDOW;
  const points: TempoPoint[] = [];
  for (let start = 0; start < beats.length - 1; start += windowBeats) {
    const end = Math.min(beats.length - 1, start + windowBeats);
    const intervals: number[] = [];
    for (let i = start; i < end; i++)
      intervals.push((beats[i + 1] as number) - (beats[i] as number));
    const med = median(intervals);
    const clean = intervals.filter((d) => Math.abs(d - med) <= 0.1 * med);
    const bpm = 60 / mean(clean.length > 0 ? clean : [med]);
    const previous = points[points.length - 1];
    if (!previous) {
      points.push({ t: 0, bpm });
    } else if (Math.abs(bpm - previous.bpm) > TEMPO_CHANGE_RATIO * previous.bpm) {
      points.push({ t: beats[start] as number, bpm });
    }
  }
  return points;
}
