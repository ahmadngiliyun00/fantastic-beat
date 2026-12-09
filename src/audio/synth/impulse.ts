import { createRng } from '../../core/rng';

const PRE_DELAY_SEC = 0.012;
// -60 dB di ujung ekor: e^-6,9 kira-kira 0,001.
const DECAY_AT_END = 6.9;

/** Isi impuls reverb buatan: noise berbenih dengan peluruhan eksponensial yang makin gelap. */
export function impulseSamples(
  sampleRate: number,
  seconds: number,
  seed: number,
  channel: number,
): Float32Array {
  const length = Math.max(1, Math.round(sampleRate * seconds));
  const data = new Float32Array(length);
  const rng = createRng(seed * 31 + channel);
  const preDelay = Math.round(PRE_DELAY_SEC * sampleRate);
  let low = 0;
  for (let i = preDelay; i < length; i++) {
    const progress = i / length;
    const noise = rng.next() * 2 - 1;
    // Koefisien filter satu kutub turun seiring waktu: ekor kehilangan frekuensi tinggi
    // seperti ruangan sungguhan.
    const coefficient = 0.85 - 0.7 * progress;
    low += coefficient * (noise - low);
    data[i] = low * Math.exp(-DECAY_AT_END * progress);
  }
  return data;
}

export function createImpulse(ctx: BaseAudioContext, seconds: number, seed: number): AudioBuffer {
  const length = Math.max(1, Math.round(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    buffer.getChannelData(ch).set(impulseSamples(ctx.sampleRate, seconds, seed, ch));
  }
  return buffer;
}

export function createNoise(ctx: BaseAudioContext, seconds: number, seed: number): AudioBuffer {
  const length = Math.max(1, Math.round(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  const rng = createRng(seed);
  for (let i = 0; i < length; i++) data[i] = rng.next() * 2 - 1;
  return buffer;
}
