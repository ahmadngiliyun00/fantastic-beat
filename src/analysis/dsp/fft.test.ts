import { describe, expect, it } from 'vitest';
import { createFft, createRealFft } from './fft';

function naiveDft(input: readonly number[]): { re: number[]; im: number[] } {
  const n = input.length;
  const re: number[] = [];
  const im: number[] = [];
  for (let k = 0; k < n; k++) {
    let sr = 0;
    let si = 0;
    for (let j = 0; j < n; j++) {
      const angle = (-2 * Math.PI * k * j) / n;
      sr += (input[j] as number) * Math.cos(angle);
      si += (input[j] as number) * Math.sin(angle);
    }
    re.push(sr);
    im.push(si);
  }
  return { re, im };
}

describe('fft', () => {
  it('menolak ukuran yang bukan pangkat dua', () => {
    expect(() => createFft(12)).toThrow();
    expect(() => createRealFft(6)).toThrow();
  });

  it('FFT kompleks sama dengan DFT naif', () => {
    const n = 16;
    const input = Array.from({ length: n }, (_, i) => Math.sin(i * 0.7) + 0.3 * Math.cos(i * 2.1));
    const re = Float64Array.from(input);
    const im = new Float64Array(n);
    createFft(n).transform(re, im);
    const expected = naiveDft(input);
    for (let k = 0; k < n; k++) {
      expect(re[k]).toBeCloseTo(expected.re[k] as number, 9);
      expect(im[k]).toBeCloseTo(expected.im[k] as number, 9);
    }
  });

  it('FFT real memberi magnitudo bin 0 sampai N/2 yang sama dengan DFT naif', () => {
    const n = 64;
    const input = Array.from({ length: n }, (_, i) => Math.sin(i * 0.31) * (i % 7) - 0.2);
    const magnitudes = new Float64Array(n / 2 + 1);
    createRealFft(n).magnitudes(Float64Array.from(input), magnitudes);
    const expected = naiveDft(input);
    for (let k = 0; k <= n / 2; k++) {
      const mag = Math.hypot(expected.re[k] as number, expected.im[k] as number);
      expect(magnitudes[k]).toBeCloseTo(mag, 8);
    }
  });
});
