import { describe, expect, it } from 'vitest';
import { mean, median, movingMedian, parabolicOffset, percentile, std } from './stats';

describe('statistik dasar', () => {
  it('percentile memakai interpolasi linear dan tidak mengubah masukan', () => {
    const values = [5, 1, 4, 2, 3];
    expect(percentile(values, 0)).toBe(1);
    expect(percentile(values, 50)).toBe(3);
    expect(percentile(values, 100)).toBe(5);
    expect(percentile(values, 25)).toBe(2);
    expect(percentile([1, 2], 50)).toBe(1.5);
    expect(values).toEqual([5, 1, 4, 2, 3]);
  });

  it('percentile dan median dari daftar kosong bernilai 0', () => {
    expect(percentile([], 50)).toBe(0);
    expect(median([])).toBe(0);
  });

  it('mean dan std', () => {
    expect(mean([1, 2, 3, 4])).toBe(2.5);
    expect(std([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(2, 10);
    expect(std([])).toBe(0);
  });

  it('movingMedian sama dengan median jendela di tiap titik', () => {
    const values = Float32Array.from([0, 10, 0, 0, 5, 0, 0, 0, 9, 1]);
    const result = movingMedian(values, 1);
    expect(Array.from(result)).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 1, 1]);
  });

  it('parabolicOffset menemukan puncak parabola di antara sampel', () => {
    // y = -(x - 0,3)^2 dievaluasi di -1, 0, 1
    const f = (x: number): number => -((x - 0.3) ** 2);
    expect(parabolicOffset(f(-1), f(0), f(1))).toBeCloseTo(0.3, 10);
    expect(parabolicOffset(1, 1, 1)).toBe(0);
  });
});
