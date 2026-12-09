import { describe, expect, it } from 'vitest';
import { onsetFMeasure } from './metrics';

describe('F-measure onset', () => {
  it('cocok sempurna', () => {
    expect(onsetFMeasure([1, 2, 3], [1.01, 2.02, 2.97])).toEqual({
      precision: 1,
      recall: 1,
      f: 1,
    });
  });

  it('setiap estimasi hanya dipasangkan sekali', () => {
    const result = onsetFMeasure([1, 1.04], [1.02]);
    expect(result.precision).toBe(1);
    expect(result.recall).toBe(0.5);
    expect(result.f).toBeCloseTo(2 / 3, 10);
  });

  it('di luar jendela 50 ms tidak dihitung', () => {
    expect(onsetFMeasure([1], [1.06]).f).toBe(0);
    expect(onsetFMeasure([1], [1.06], 0.07).f).toBe(1);
  });

  it('daftar kosong', () => {
    expect(onsetFMeasure([], [])).toEqual({ precision: 0, recall: 0, f: 0 });
    expect(onsetFMeasure([1], []).f).toBe(0);
  });
});
