import { describe, expect, it } from 'vitest';
import { DEFAULT_PEAK_OPTIONS, pickPeaks } from './peaks';

describe('pemilihan puncak adaptif', () => {
  it('memakai parameter 06 bagian 4.3', () => {
    expect(DEFAULT_PEAK_OPTIONS).toEqual({
      maxRadius: 3,
      medianRadius: 13,
      delta: 0.05,
      lambda: 1,
      minGap: 3,
    });
  });

  it('menemukan puncak terpisah dan mengabaikan nilai di bawah ambang', () => {
    const o = new Float32Array(100);
    o[10] = 1;
    o[30] = 0.8;
    o[31] = 0.5;
    o[60] = 0.04; // di bawah delta
    expect(pickPeaks(o)).toEqual([10, 30]);
  });

  it('puncak yang terlalu rapat (3 bingkai atau kurang) hanya diambil yang pertama', () => {
    const o = new Float32Array(50);
    o[10] = 1;
    o[13] = 0.9;
    o[20] = 0.9;
    expect(pickPeaks(o, { maxRadius: 1 })).toEqual([10, 20]);
  });

  it('ambang median membuang riak di dataran tinggi', () => {
    const o = new Float32Array(100).fill(0.6);
    o[50] = 0.62; // tidak melewati 0,05 di atas median 0,6
    o[80] = 1.2;
    expect(pickPeaks(o)).toEqual([80]);
  });

  it('sinyal kosong tidak menghasilkan puncak', () => {
    expect(pickPeaks(new Float32Array(0))).toEqual([]);
    expect(pickPeaks(new Float32Array(20))).toEqual([]);
  });
});
