import { AppError } from '../core/errors';
import type { TapTempoResult } from '../core/types';

// Ambang pencilan dari 06-PIPELINE-BEATMAP bagian 8.2 langkah 4.
const OUTLIER_MAD_FACTOR = 3;
const OUTLIER_MAX_SEC = 0.06;
const DOUBLE_TAP_RATIO = 0.5;
// Batas bawah ambang MAD: di bawah 5 ms selisihnya hanya galat pembulatan, bukan pencilan.
const OUTLIER_FLOOR_SEC = 0.005;

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 === 1
    ? (sorted[mid] as number)
    : ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2;
}

interface Fit {
  a: number;
  period: number;
}

function fitLine(ks: readonly number[], ts: readonly number[]): Fit {
  const n = ks.length;
  const meanK = ks.reduce((s, k) => s + k, 0) / n;
  const meanT = ts.reduce((s, t) => s + t, 0) / n;
  let sKK = 0;
  let sKT = 0;
  for (let i = 0; i < n; i++) {
    const dk = (ks[i] as number) - meanK;
    sKK += dk * dk;
    sKT += dk * ((ts[i] as number) - meanT);
  }
  const period = sKT / sKK;
  return { a: meanT - period * meanK, period };
}

function residuals(fit: Fit, ks: readonly number[], ts: readonly number[]): number[] {
  return ks.map((k, i) => (ts[i] as number) - (fit.a + fit.period * k));
}

function tooFewTaps(): AppError {
  return new AppError(
    'tidak-dikenal',
    'Ketukan belum cukup untuk menghitung tempo. Ketuk minimal 2 kali mengikuti ketukan lagu.',
  );
}

/**
 * Tempo dan fase dari ketukan pemain (06-PIPELINE-BEATMAP bagian 8.2): penomoran ketukan yang
 * tahan ketukan terlewat dan ganda, regresi kuadrat terkecil, lalu satu putaran buang pencilan.
 */
export function estimateTempoFromTaps(tapTimesSec: readonly number[]): TapTempoResult {
  if (!tapTimesSec.every(Number.isFinite)) {
    throw new AppError('tidak-dikenal', 'Waktu ketukan tidak sah. Coba ketuk ulang.');
  }
  const taps = [...tapTimesSec].sort((a, b) => a - b);
  const intervals = taps.slice(1).map((t, i) => t - (taps[i] as number));
  const positive = intervals.filter((d) => d > 0);
  if (positive.length === 0) throw tooFewTaps();
  const t0 = median(positive);

  const ks: number[] = [0];
  const ts: number[] = [taps[0] as number];
  for (let i = 1; i < taps.length; i++) {
    const t = taps[i] as number;
    const gap = t - (ts[ts.length - 1] as number);
    if (gap < DOUBLE_TAP_RATIO * t0) continue;
    ks.push((ks[ks.length - 1] as number) + Math.max(1, Math.round(gap / t0)));
    ts.push(t);
  }
  if (ks.length < 2) throw tooFewTaps();

  let fit = fitLine(ks, ts);
  let usedK = ks;
  let usedT = ts;
  const res = residuals(fit, ks, ts);
  const center = median(res);
  const mad = median(res.map((r) => Math.abs(r - center)));
  const limit = Math.min(OUTLIER_MAX_SEC, Math.max(OUTLIER_MAD_FACTOR * mad, OUTLIER_FLOOR_SEC));
  const keep = res.map((r) => Math.abs(r - center) <= limit);
  const keptCount = keep.filter(Boolean).length;
  if (keptCount >= 2 && keptCount < ks.length) {
    usedK = ks.filter((_, i) => keep[i]);
    usedT = ts.filter((_, i) => keep[i]);
    // Dua ketukan dengan nomor sama tidak bisa menentukan kemiringan.
    if (new Set(usedK).size >= 2) fit = fitLine(usedK, usedT);
    else {
      usedK = ks;
      usedT = ts;
    }
  }

  const finalRes = residuals(fit, usedK, usedT);
  const dof = Math.max(1, finalRes.length - 2);
  const variance = finalRes.reduce((s, r) => s + r * r, 0) / dof;
  return {
    bpm: 60 / fit.period,
    firstBeatSec: fit.a,
    stabilityMs: Math.sqrt(variance) * 1000,
    count: usedK.length,
  };
}
