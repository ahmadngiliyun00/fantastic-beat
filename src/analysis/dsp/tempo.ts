import { parabolicOffset } from './stats';

/** Pusat bobot persepsi Ellis (2007): 0,5 detik (120 BPM) dengan lebar 1,4 oktaf. */
export const TEMPO_CENTER_SEC = 0.5;
export const TEMPO_WIDTH_OCTAVES = 1.4;
export const MIN_BPM = 60;
export const MAX_BPM = 200;
export const DEFAULT_BPM = 120;

// Simpangan baku Gaussian penghalus amplop, sekitar 20 ms lebar setengah puncak.
const SMOOTH_SIGMA_SEC = 0.01;
// Panjang rata-rata setempat yang dikurangkan, setara filter lolos-tinggi sekitar 0,4 Hz.
const LOCAL_MEAN_SEC = 1.1;
// Tempo dua kali lipat dipilih bila autokorelasinya hampir sama kuat (lihat estimateTempo).
const DOUBLE_TEMPO_RATIO = 0.9;

export function tempoWeight(periodSec: number): number {
  const octaves = Math.log2(periodSec / TEMPO_CENTER_SEC) / TEMPO_WIDTH_OCTAVES;
  return Math.exp(-0.5 * octaves * octaves);
}

/** Jumlah pita, dihaluskan Gaussian, lalu dikurangi rata-rata setempat (amplop onset Ellis). */
export function onsetEnvelope(bands: readonly Float32Array[], fps: number): Float32Array {
  const n = bands[0]?.length ?? 0;
  const sum = new Float64Array(n);
  for (const band of bands)
    for (let i = 0; i < n; i++) sum[i] = (sum[i] as number) + (band[i] ?? 0);

  const sigma = SMOOTH_SIGMA_SEC * fps;
  const radius = Math.max(1, Math.ceil(3 * sigma));
  const kernel = new Float64Array(2 * radius + 1);
  let kernelSum = 0;
  for (let k = -radius; k <= radius; k++) {
    const v = Math.exp(-0.5 * (k / sigma) ** 2);
    kernel[k + radius] = v;
    kernelSum += v;
  }
  const smooth = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let acc = 0;
    for (let k = -radius; k <= radius; k++) {
      const j = i + k;
      if (j >= 0 && j < n) acc += (sum[j] as number) * (kernel[k + radius] as number);
    }
    smooth[i] = acc / kernelSum;
  }

  const half = Math.max(1, Math.round((LOCAL_MEAN_SEC * fps) / 2));
  const prefix = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) prefix[i + 1] = (prefix[i] as number) + (smooth[i] as number);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const from = Math.max(0, i - half);
    const to = Math.min(n, i + half + 1);
    const localMean = ((prefix[to] as number) - (prefix[from] as number)) / (to - from);
    out[i] = (smooth[i] as number) - localMean;
  }
  return out;
}

export interface TempoEstimate {
  bpm: number;
  /** Periode ketukan dalam bingkai (pecahan, hasil interpolasi parabola). */
  periodFrames: number;
}

function autocorrelation(env: Float32Array, lag: number): number {
  let acc = 0;
  for (let i = lag; i < env.length; i++) acc += (env[i] as number) * (env[i - lag] as number);
  return acc;
}

/**
 * Autokorelasi berbobot persepsi pada 60 sampai 200 BPM (Ellis, 2007). Deret denyut murni
 * memberi autokorelasi sama besar di periode dan dua kali periodenya, dan bobot persepsi
 * lalu memilih tempo separuh. Karena itu periode separuh dipilih bila autokorelasi mentahnya
 * minimal 90 persen dari periode terpilih: bukti ritmenya sama kuat di tingkat yang lebih rapat.
 */
export function estimateTempo(env: Float32Array, fps: number): TempoEstimate {
  const fallback = { bpm: DEFAULT_BPM, periodFrames: (60 / DEFAULT_BPM) * fps };
  const minLag = Math.max(1, Math.floor((60 / MAX_BPM) * fps));
  const maxLag = Math.ceil((60 / MIN_BPM) * fps);
  if (env.length <= maxLag + 1) return fallback;

  const raw = new Float64Array(maxLag + 3);
  for (let lag = Math.max(1, minLag - 2); lag <= maxLag + 2; lag++)
    raw[lag] = autocorrelation(env, lag);
  // Periode denyut jarang tepat bilangan bulat bingkai, jadi energinya terbagi ke dua lag
  // bertetangga. Jumlah tiga lag membuat periode pecahan tidak kalah dari kelipatannya.
  const spread = new Float64Array(maxLag + 2);
  const weighted = new Float64Array(maxLag + 2);
  for (let lag = Math.max(1, minLag - 1); lag <= maxLag + 1; lag++) {
    spread[lag] = (raw[lag - 1] as number) + (raw[lag] as number) + (raw[lag + 1] as number);
    weighted[lag] = tempoWeight(lag / fps) * (spread[lag] as number);
  }

  let best = -1;
  for (let lag = minLag; lag <= maxLag; lag++) {
    if (best < 0 || (weighted[lag] as number) > (weighted[best] as number)) best = lag;
  }
  if (best < 0 || (weighted[best] as number) <= 0) return fallback;

  const halfLag = localMaxNear(spread, best / 2, minLag);
  if (
    halfLag !== null &&
    (spread[halfLag] as number) >= DOUBLE_TEMPO_RATIO * (spread[best] as number)
  ) {
    best = halfLag;
  }

  const offset = parabolicOffset(
    raw[best - 1] as number,
    raw[best] as number,
    raw[best + 1] as number,
  );
  const periodFrames = best + offset;
  const bpm = (60 * fps) / periodFrames;
  if (bpm < MIN_BPM || bpm > MAX_BPM) return fallback;
  return { bpm, periodFrames };
}

/** Lag dengan autokorelasi terbesar dalam 1 bingkai dari target, atau null bila di luar rentang. */
function localMaxNear(raw: Float64Array, target: number, minLag: number): number | null {
  const from = Math.max(minLag, Math.floor(target) - 1);
  const to = Math.ceil(target) + 1;
  if (to < minLag) return null;
  let best: number | null = null;
  for (let lag = from; lag <= to; lag++) {
    if (best === null || (raw[lag] as number) > (raw[best] as number)) best = lag;
  }
  return best;
}
