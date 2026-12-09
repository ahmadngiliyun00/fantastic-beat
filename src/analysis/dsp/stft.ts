import { createRealFft } from './fft';

/** 1.024 sampel (46,4 ms pada 22.050 Hz), 06-PIPELINE-BEATMAP bagian 4.2. */
export const STFT_FRAME = 1024;
/** 256 sampel (11,6 ms), sekitar 86,13 bingkai per detik. */
export const STFT_HOP = 256;
/** Faktor kompresi log awal Y = log(1 + 100 |X|). */
export const LOG_COMPRESSION = 100;

export interface StftOptions {
  frameSize?: number;
  hop?: number;
}

/** Bingkai berpusat di n * hop, jadi bingkai terakhir masih memuat sampel terakhir. */
export function frameCount(length: number, hop: number): number {
  return Math.ceil(length / hop);
}

export function hannWindow(size: number): Float64Array {
  const w = new Float64Array(size);
  for (let i = 0; i < size; i++) w[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size);
  return w;
}

/**
 * Memanggil cb untuk setiap bingkai dengan magnitudo bin 0 sampai N/2. Magnitudo diskalakan
 * supaya sinus beramplitudo A memberi puncak sekitar A, sehingga faktor kompresi log
 * tidak bergantung pada ukuran FFT. Larik mag dipakai ulang antarbingkai.
 */
export function forEachMagnitudeFrame(
  signal: Float32Array,
  opts: StftOptions,
  cb: (frame: number, mag: Float64Array) => void,
): void {
  const size = opts.frameSize ?? STFT_FRAME;
  const hop = opts.hop ?? STFT_HOP;
  const fft = createRealFft(size);
  const window = hannWindow(size);
  let windowSum = 0;
  for (let i = 0; i < size; i++) windowSum += window[i] as number;
  const scale = 2 / windowSum;
  const buffer = new Float64Array(size);
  const mag = new Float64Array(size / 2 + 1);
  const frames = frameCount(signal.length, hop);
  const halfSize = size / 2;
  for (let n = 0; n < frames; n++) {
    const start = n * hop - halfSize;
    for (let i = 0; i < size; i++) {
      const j = start + i;
      const x = j >= 0 && j < signal.length ? (signal[j] as number) : 0;
      buffer[i] = x * (window[i] as number);
    }
    fft.magnitudes(buffer, mag);
    for (let k = 0; k < mag.length; k++) mag[k] = (mag[k] as number) * scale;
    cb(n, mag);
  }
}

export interface Spectrogram {
  frames: number;
  bins: number;
  /** Baris per bingkai: data[n * bins + k]. */
  data: Float32Array;
}

export function logMagnitudeSpectrogram(signal: Float32Array, opts: StftOptions = {}): Spectrogram {
  const size = opts.frameSize ?? STFT_FRAME;
  const bins = size / 2 + 1;
  const frames = frameCount(signal.length, opts.hop ?? STFT_HOP);
  const data = new Float32Array(frames * bins);
  forEachMagnitudeFrame(signal, opts, (n, mag) => {
    const row = n * bins;
    for (let k = 0; k < bins; k++) data[row + k] = Math.log1p(LOG_COMPRESSION * (mag[k] as number));
  });
  return { frames, bins, data };
}
