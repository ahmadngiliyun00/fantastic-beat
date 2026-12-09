import { describe, expect, it } from 'vitest';
import { ANALYSIS_RATE, downmix, resample } from './resample';

function rms(values: Float32Array, from = 0, to = values.length): number {
  let sum = 0;
  for (let i = from; i < to; i++) sum += (values[i] as number) ** 2;
  return Math.sqrt(sum / Math.max(1, to - from));
}

describe('downmix dan resample', () => {
  it('laju analisis 22.050 Hz', () => {
    expect(ANALYSIS_RATE).toBe(22050);
  });

  it('downmix merata-ratakan kanal', () => {
    const left = Float32Array.from([1, 0.5, 0]);
    const right = Float32Array.from([0, 0.5, 1]);
    expect(Array.from(downmix([left, right]))).toEqual([0.5, 0.5, 0.5]);
    expect(downmix([left])).not.toBe(left);
    expect(downmix([]).length).toBe(0);
  });

  it('laju yang sama mengembalikan salinan', () => {
    const input = Float32Array.from([1, 2, 3]);
    const out = resample(input, 22050, 22050);
    expect(Array.from(out)).toEqual([1, 2, 3]);
    expect(out).not.toBe(input);
  });

  it('44,1 kHz ke 22,05 kHz menjaga sinus 1 kHz dan membuang sinus 15 kHz', () => {
    const from = 44100;
    const low = Float32Array.from({ length: from }, (_, i) =>
      Math.sin((2 * Math.PI * 1000 * i) / from),
    );
    const high = Float32Array.from({ length: from }, (_, i) =>
      Math.sin((2 * Math.PI * 15000 * i) / from),
    );
    const outLow = resample(low, from, 22050);
    const outHigh = resample(high, from, 22050);
    expect(outLow.length).toBe(22050);
    expect(rms(outLow, 1000, 21000)).toBeCloseTo(Math.SQRT1_2, 1);
    expect(rms(outHigh, 1000, 21000)).toBeLessThan(0.05);
  });

  it('48 kHz ke 22,05 kHz menghasilkan panjang yang sesuai', () => {
    expect(resample(new Float32Array(48000), 48000, 22050).length).toBe(22050);
  });
});
