export interface Fft {
  readonly size: number;
  /** FFT kompleks radix-2 di tempat (in place). */
  transform(re: Float64Array, im: Float64Array): void;
}

export interface RealFft {
  readonly size: number;
  /** Magnitudo bin 0 sampai N/2 dari sinyal real sepanjang N. Masukan tidak diubah. */
  magnitudes(input: Float64Array, out: Float64Array): void;
}

function assertPowerOfTwo(n: number): void {
  if (!Number.isInteger(n) || n < 2 || (n & (n - 1)) !== 0) {
    throw new RangeError(`Ukuran FFT harus pangkat dua, bukan ${n}`);
  }
}

export function createFft(size: number): Fft {
  assertPowerOfTwo(size);
  const bits = Math.log2(size);
  const reverse = new Uint32Array(size);
  for (let i = 0; i < size; i++) {
    let r = 0;
    for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b);
    reverse[i] = r;
  }
  // Tabel sinus dan kosinus dihitung sekali karena FFT dipanggil puluhan ribu kali per lagu.
  const cos = new Float64Array(size / 2);
  const sin = new Float64Array(size / 2);
  for (let i = 0; i < size / 2; i++) {
    cos[i] = Math.cos((-2 * Math.PI * i) / size);
    sin[i] = Math.sin((-2 * Math.PI * i) / size);
  }

  return {
    size,
    transform(re, im) {
      for (let i = 0; i < size; i++) {
        const j = reverse[i] as number;
        if (j > i) {
          const tr = re[i] as number;
          re[i] = re[j] as number;
          re[j] = tr;
          const ti = im[i] as number;
          im[i] = im[j] as number;
          im[j] = ti;
        }
      }
      for (let len = 2; len <= size; len <<= 1) {
        const half = len >> 1;
        const step = size / len;
        for (let start = 0; start < size; start += len) {
          for (let k = 0; k < half; k++) {
            const wr = cos[k * step] as number;
            const wi = sin[k * step] as number;
            const a = start + k;
            const b = a + half;
            const br = re[b] as number;
            const bi = im[b] as number;
            const xr = br * wr - bi * wi;
            const xi = br * wi + bi * wr;
            const ar = re[a] as number;
            const ai = im[a] as number;
            re[b] = ar - xr;
            im[b] = ai - xi;
            re[a] = ar + xr;
            im[a] = ai + xi;
          }
        }
      }
    },
  };
}

/**
 * FFT real lewat FFT kompleks setengah ukuran: sampel genap dan ganjil dikemas
 * menjadi satu sinyal kompleks, sehingga kerja per bingkai kira-kira separuhnya.
 */
export function createRealFft(size: number): RealFft {
  assertPowerOfTwo(size);
  if (size < 4) throw new RangeError(`Ukuran FFT real minimal 4, bukan ${size}`);
  const half = size / 2;
  const inner = createFft(half);
  const re = new Float64Array(half);
  const im = new Float64Array(half);
  const cos = new Float64Array(half);
  const sin = new Float64Array(half);
  for (let k = 0; k < half; k++) {
    cos[k] = Math.cos((-2 * Math.PI * k) / size);
    sin[k] = Math.sin((-2 * Math.PI * k) / size);
  }

  return {
    size,
    magnitudes(input, out) {
      for (let i = 0; i < half; i++) {
        re[i] = input[2 * i] as number;
        im[i] = input[2 * i + 1] as number;
      }
      inner.transform(re, im);
      for (let k = 0; k <= half; k++) {
        const k1 = k % half;
        const k2 = (half - k) % half;
        const zr = re[k1] as number;
        const zi = im[k1] as number;
        const cr = re[k2] as number;
        const ci = -(im[k2] as number);
        // Even = (Z[k] + conj(Z[N/2-k])) / 2, Odd = (Z[k] - conj(Z[N/2-k])) / 2i
        const er = 0.5 * (zr + cr);
        const ei = 0.5 * (zi + ci);
        const or = 0.5 * (zi - ci);
        const oi = -0.5 * (zr - cr);
        const wr = k === half ? -1 : (cos[k] as number);
        const wi = k === half ? 0 : (sin[k] as number);
        const xr = er + or * wr - oi * wi;
        const xi = ei + or * wi + oi * wr;
        out[k] = Math.hypot(xr, xi);
      }
    },
  };
}
