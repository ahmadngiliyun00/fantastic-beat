import { describe, expect, it } from 'vitest';
import { createRng, hashString, seedFrom } from './rng';

describe('createRng', () => {
  it('deterministik untuk benih yang sama', () => {
    const a = createRng(42);
    const b = createRng(42);
    const seqA = Array.from({ length: 20 }, () => a.next());
    const seqB = Array.from({ length: 20 }, () => b.next());
    expect(seqA).toEqual(seqB);
  });

  it('menghasilkan angka di [0, 1) dan bilangan bulat di rentang yang diminta', () => {
    const r = createRng(7);
    for (let i = 0; i < 1000; i++) {
      const x = r.next();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
      const n = r.int(2, 5);
      expect(n).toBeGreaterThanOrEqual(2);
      expect(n).toBeLessThanOrEqual(5);
    }
  });

  it('pick menolak daftar kosong', () => {
    expect(() => createRng(1).pick([])).toThrow();
  });
});

describe('hashString dan seedFrom', () => {
  it('stabil dan membedakan masukan', () => {
    expect(hashString('bawaan:orbit-neon')).toBe(hashString('bawaan:orbit-neon'));
    expect(hashString('a')).not.toBe(hashString('b'));
    expect(seedFrom('bawaan:orbit-neon', 'mudah', 4)).toBe(hashString('bawaan:orbit-neon|mudah|4'));
  });
});
