type Numbers = ArrayLike<number>;

/** Persentil dengan interpolasi linear (0 sampai 100). Daftar kosong memberi 0. */
export function percentile(values: Numbers, p: number): number {
  const n = values.length;
  if (n === 0) return 0;
  const sorted = Float64Array.from(values).sort();
  const pos = (Math.min(100, Math.max(0, p)) / 100) * (n - 1);
  const lo = Math.floor(pos);
  const hi = Math.min(n - 1, lo + 1);
  const frac = pos - lo;
  return (sorted[lo] as number) * (1 - frac) + (sorted[hi] as number) * frac;
}

export function median(values: Numbers): number {
  return percentile(values, 50);
}

export function mean(values: Numbers): number {
  const n = values.length;
  if (n === 0) return 0;
  let sum = 0;
  for (let i = 0; i < n; i++) sum += values[i] as number;
  return sum / n;
}

/** Simpangan baku populasi. */
export function std(values: Numbers): number {
  const n = values.length;
  if (n === 0) return 0;
  const m = mean(values);
  let sum = 0;
  for (let i = 0; i < n; i++) sum += ((values[i] as number) - m) ** 2;
  return Math.sqrt(sum / n);
}

/**
 * Median bergerak selebar 2 * radius + 1. Ujung sinyal diisi nilai tepinya
 * supaya jendela selalu berukuran sama dan median tidak bergeser di awal lagu.
 */
export function movingMedian(values: Numbers, radius: number): Float32Array {
  const n = values.length;
  const out = new Float32Array(n);
  const size = 2 * radius + 1;
  const window = new Float64Array(size);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < size; k++) {
      const j = Math.min(n - 1, Math.max(0, i - radius + k));
      window[k] = values[j] as number;
    }
    window.sort();
    out[i] = window[radius] as number;
  }
  return out;
}

/** Geseran puncak parabola yang melewati tiga titik berjarak 1, dalam rentang -1 sampai 1. */
export function parabolicOffset(left: number, center: number, right: number): number {
  const denom = left - 2 * center + right;
  if (denom === 0) return 0;
  const offset = (0.5 * (left - right)) / denom;
  return Math.max(-1, Math.min(1, offset));
}
