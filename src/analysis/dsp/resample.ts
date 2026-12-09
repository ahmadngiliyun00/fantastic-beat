/** Laju sampel analisis, sama dengan Basic Pitch dan Beat This! (06 bagian 4). */
export const ANALYSIS_RATE = 22050;

/** Rata-rata semua kanal. Selalu mengembalikan larik baru. */
export function downmix(channels: readonly Float32Array[]): Float32Array {
  const first = channels[0];
  if (!first) return new Float32Array(0);
  const out = new Float32Array(first.length);
  for (const channel of channels) {
    for (let i = 0; i < out.length; i++) out[i] = (out[i] as number) + (channel[i] ?? 0);
  }
  const scale = 1 / channels.length;
  for (let i = 0; i < out.length; i++) out[i] = (out[i] as number) * scale;
  return out;
}

// Lebar kernel sinc dalam jumlah titik nol di tiap sisi, dan resolusi tabelnya.
const ZERO_CROSSINGS = 12;
const TABLE_STEPS = 512;

/** Sinc berjendela Blackman, ditabelkan supaya tidak menghitung sin per ketukan filter. */
function buildKernelTable(): Float64Array {
  const length = ZERO_CROSSINGS * TABLE_STEPS + 2;
  const table = new Float64Array(length);
  for (let i = 0; i < length; i++) {
    const x = i / TABLE_STEPS;
    if (x >= ZERO_CROSSINGS) continue;
    const sinc = x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x);
    const r = 0.5 + (0.5 * x) / ZERO_CROSSINGS;
    const blackman = 0.42 - 0.5 * Math.cos(2 * Math.PI * r) + 0.08 * Math.cos(4 * Math.PI * r);
    table[i] = sinc * blackman;
  }
  return table;
}

let kernelTable: Float64Array | null = null;

/**
 * Resampler murni: filter lolos-rendah sinc berjendela lalu interpolasi. Dipakai bila
 * OfflineAudioContext 22.050 Hz ditolak browser, dan selalu di uji Node (06 bagian 4.1).
 */
export function resample(input: Float32Array, fromRate: number, toRate: number): Float32Array {
  if (fromRate === toRate) return input.slice();
  const table = (kernelTable ??= buildKernelTable());
  const outLength = Math.round((input.length * toRate) / fromRate);
  const out = new Float32Array(outLength);
  const ratio = fromRate / toRate;
  // Batas potong 0,9 kali Nyquist laju terendah memberi pita transisi agar tidak ada aliasing.
  const cutoff = 0.9 * Math.min(1, toRate / fromRate);
  const halfWidth = ZERO_CROSSINGS / cutoff;
  for (let i = 0; i < outLength; i++) {
    const center = i * ratio;
    const from = Math.max(0, Math.ceil(center - halfWidth));
    const to = Math.min(input.length - 1, Math.floor(center + halfWidth));
    let sum = 0;
    for (let j = from; j <= to; j++) {
      const pos = Math.abs(j - center) * cutoff * TABLE_STEPS;
      const idx = Math.floor(pos);
      const frac = pos - idx;
      const a = table[idx] ?? 0;
      const b = table[idx + 1] ?? 0;
      sum += (input[j] as number) * (a + (b - a) * frac);
    }
    out[i] = sum * cutoff;
  }
  return out;
}
