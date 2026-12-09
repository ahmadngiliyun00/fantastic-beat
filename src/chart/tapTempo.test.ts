import { describe, expect, it } from 'vitest';
import { createRng } from '../core/rng';
import { isAppError } from '../core/errors';
import { estimateTempoFromTaps } from './tapTempo';

/** Derau Gaussian berbenih (Box-Muller) agar tes selalu sama. */
function gaussian(seed: number): () => number {
  const rng = createRng(seed);
  return () => {
    const u = Math.max(rng.next(), 1e-12);
    const v = rng.next();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
}

function taps(count: number, bpm: number, first: number, jitterSec = 0, seed = 1): number[] {
  const noise = gaussian(seed);
  const period = 60 / bpm;
  return Array.from({ length: count }, (_, i) => first + i * period + jitterSec * noise());
}

describe('estimateTempoFromTaps', () => {
  it('ketukan tepat menghasilkan BPM dan fase persis', () => {
    const r = estimateTempoFromTaps(taps(8, 120, 2));
    expect(r.bpm).toBeCloseTo(120, 6);
    expect(r.firstBeatSec).toBeCloseTo(2, 6);
    expect(r.stabilityMs).toBeCloseTo(0, 6);
    expect(r.count).toBe(8);
  });

  it('16 ketukan bergetar 20 ms meleset kurang dari 1 BPM untuk banyak benih', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const r = estimateTempoFromTaps(taps(16, 120, 1.3, 0.02, seed));
      expect(Math.abs(r.bpm - 120)).toBeLessThan(1);
      expect(Math.abs(r.firstBeatSec - 1.3)).toBeLessThan(0.05);
      expect(r.stabilityMs).toBeGreaterThan(5);
      expect(r.stabilityMs).toBeLessThan(40);
    }
  });

  it('tahan ketukan yang terlewat', () => {
    const all = taps(16, 100, 0.8);
    const missing = all.filter((_, i) => i !== 5 && i !== 11);
    const r = estimateTempoFromTaps(missing);
    expect(r.bpm).toBeCloseTo(100, 6);
    expect(r.firstBeatSec).toBeCloseTo(0.8, 6);
    expect(r.count).toBe(14);
  });

  it('membuang ketukan ganda', () => {
    const t = taps(12, 120, 1);
    const withDouble = [...t.slice(0, 4), (t[3] as number) + 0.05, ...t.slice(4)];
    const r = estimateTempoFromTaps(withDouble);
    expect(r.bpm).toBeCloseTo(120, 6);
    expect(r.count).toBe(12);
  });

  it('membuang pencilan lalu mencocokkan ulang', () => {
    const t = taps(16, 120, 1);
    t[8] = (t[8] as number) + 0.15;
    const r = estimateTempoFromTaps(t);
    expect(r.bpm).toBeCloseTo(120, 6);
    expect(r.count).toBe(15);
    expect(r.stabilityMs).toBeLessThan(1);
  });

  it('mengurutkan masukan tanpa mengubah array asal', () => {
    const t = taps(8, 90, 3);
    const shuffled = [t[3], t[0], t[7], t[1], t[2], t[6], t[4], t[5]] as number[];
    const copy = [...shuffled];
    const r = estimateTempoFromTaps(shuffled);
    expect(r.bpm).toBeCloseTo(90, 6);
    expect(shuffled).toEqual(copy);
  });

  it('menolak ketukan yang terlalu sedikit atau tidak berhingga dengan AppError', () => {
    for (const bad of [[], [1], [1, Number.NaN, 2]]) {
      try {
        estimateTempoFromTaps(bad);
        expect.unreachable();
      } catch (e) {
        expect(isAppError(e)).toBe(true);
        expect((e as Error).message).toMatch(/ketuk/i);
      }
    }
  });
});
