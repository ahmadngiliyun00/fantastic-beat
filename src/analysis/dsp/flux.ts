import { percentile } from './stats';
import { LOG_COMPRESSION, STFT_FRAME, STFT_HOP, forEachMagnitudeFrame } from './stft';

export const BAND_COUNT = 4;
/** Batas pita dalam Hz: rendah, rendah-tengah, tengah, tinggi (06 bagian 4.2). */
export const BAND_EDGES_HZ = [30, 150, 500, 4000] as const;

export type BinRange = [number, number];

/** Rentang bin inklusif untuk keempat pita. Pita tinggi berakhir di bin Nyquist. */
export function bandBinRanges(sampleRate: number, fftSize: number): BinRange[] {
  const binHz = sampleRate / fftSize;
  const nyquistBin = fftSize / 2;
  const ranges: BinRange[] = [];
  let lo = Math.ceil(BAND_EDGES_HZ[0] / binHz);
  for (let b = 0; b < BAND_COUNT; b++) {
    const upperHz = BAND_EDGES_HZ[b + 1];
    const hi = upperHz === undefined ? nyquistBin : Math.floor(upperHz / binHz);
    ranges.push([lo, Math.min(hi, nyquistBin)]);
    lo = hi + 1;
  }
  return ranges;
}

/**
 * Spectral flux disearahkan per pita. Bingkai pembanding difilter maksimum selebar 3 bin
 * (SuperFlux) agar vibrato tidak terbaca sebagai onset.
 */
export function bandFlux(
  prev: ArrayLike<number>,
  cur: ArrayLike<number>,
  ranges: readonly BinRange[],
  out: Float64Array,
): void {
  const last = prev.length - 1;
  for (let b = 0; b < ranges.length; b++) {
    const [lo, hi] = ranges[b] as BinRange;
    let sum = 0;
    for (let k = lo; k <= hi; k++) {
      const ref = Math.max(
        prev[Math.max(0, k - 1)] as number,
        prev[k] as number,
        prev[Math.min(last, k + 1)] as number,
      );
      const rise = (cur[k] as number) - ref;
      if (rise > 0) sum += rise;
    }
    out[b] = sum;
  }
}

/**
 * O_b = SF_b / persentil99(SF_b). Penyebut tidak boleh di bawah minDenominator supaya pita
 * yang hampir hening tidak dibesarkan menjadi onset palsu.
 */
export function normalizeFlux(sf: Float32Array, minDenominator: number): Float32Array {
  const denom = Math.max(percentile(sf, 99), minDenominator, 1e-12);
  const out = new Float32Array(sf.length);
  for (let i = 0; i < sf.length; i++) out[i] = (sf[i] as number) / denom;
  return out;
}

export interface SpectralFeatures {
  fps: number;
  frames: number;
  binRanges: BinRange[];
  /** Spectral flux mentah per pita (belum dinormalisasi). */
  flux: Float32Array[];
  /** Amplitudo per pita per bingkai: akar jumlah kuadrat magnitudo. */
  energy: Float32Array[];
  /** Kerataan spektrum pita rendah-tengah dan tengah, 0 bernada sampai 1 derau. */
  flatness: Float32Array;
}

/** Satu lintasan STFT untuk flux, energi pita, dan kerataan, tanpa menyimpan spektrogram penuh. */
export function computeSpectralFeatures(
  signal: Float32Array,
  sampleRate: number,
  onProgress?: (p: number) => void,
): SpectralFeatures {
  const frames = Math.ceil(signal.length / STFT_HOP);
  const bins = STFT_FRAME / 2 + 1;
  const ranges = bandBinRanges(sampleRate, STFT_FRAME);
  const flux = ranges.map(() => new Float32Array(frames));
  const energy = ranges.map(() => new Float32Array(frames));
  const flatness = new Float32Array(frames);
  let prev = new Float64Array(bins);
  let cur = new Float64Array(bins);
  const out = new Float64Array(BAND_COUNT);
  const flatLo = (ranges[1] as BinRange)[0];
  const flatHi = (ranges[2] as BinRange)[1];
  const progressEvery = Math.max(1, Math.floor(frames / 20));

  forEachMagnitudeFrame(signal, {}, (n, mag) => {
    for (let k = 0; k < bins; k++) cur[k] = Math.log1p(LOG_COMPRESSION * (mag[k] as number));
    if (n > 0) {
      bandFlux(prev, cur, ranges, out);
      for (let b = 0; b < BAND_COUNT; b++) (flux[b] as Float32Array)[n] = out[b] as number;
    }
    for (let b = 0; b < BAND_COUNT; b++) {
      const [lo, hi] = ranges[b] as BinRange;
      let sum = 0;
      for (let k = lo; k <= hi; k++) sum += (mag[k] as number) ** 2;
      (energy[b] as Float32Array)[n] = Math.sqrt(sum);
    }
    flatness[n] = spectralFlatness(mag, flatLo, flatHi);
    const swap = prev;
    prev = cur;
    cur = swap;
    if (onProgress && n % progressEvery === 0) onProgress(n / frames);
  });

  return { fps: sampleRate / STFT_HOP, frames, binRanges: ranges, flux, energy, flatness };
}

// Di bawah amplitudo ini bingkai dianggap hening, kerataannya ditulis 0.
const FLATNESS_SILENCE = 1e-6;

/** Rata-rata geometrik dibagi rata-rata aritmetik magnitudo pada rentang bin. */
function spectralFlatness(mag: Float64Array, lo: number, hi: number): number {
  let logSum = 0;
  let sum = 0;
  const count = hi - lo + 1;
  for (let k = lo; k <= hi; k++) {
    const m = mag[k] as number;
    sum += m;
    logSum += Math.log(m + 1e-12);
  }
  const arithmetic = sum / count;
  if (arithmetic < FLATNESS_SILENCE) return 0;
  return Math.min(1, Math.exp(logSum / count) / arithmetic);
}
