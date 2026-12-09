import { describe, expect, it } from 'vitest';
import type { Tolerance } from '../core/types';
import {
  TOLERANCE_WINDOWS,
  classifyDelta,
  deltaMsBetween,
  effectiveWindows,
  isLateMiss,
} from './judge';

describe('TOLERANCE_WINDOWS', () => {
  it('memuat angka desain untuk tiga toleransi', () => {
    expect(TOLERANCE_WINDOWS.ketat).toEqual({ sempurna: 35, bagus: 70, oke: 105, meleset: 140 });
    expect(TOLERANCE_WINDOWS.normal).toEqual({ sempurna: 50, bagus: 90, oke: 130, meleset: 170 });
    expect(TOLERANCE_WINDOWS.santai).toEqual({ sempurna: 70, bagus: 120, oke: 170, meleset: 210 });
  });
});

describe('effectiveWindows', () => {
  it('menambah bonus lebih dulu lalu mengalikan skala', () => {
    expect(effectiveWindows('normal', 10, 1)).toEqual({
      sempurna: 60,
      bagus: 100,
      oke: 140,
      meleset: 180,
    });
    const w = effectiveWindows('normal', 10, 1.4);
    expect(w.sempurna).toBeCloseTo(84);
    expect(w.bagus).toBeCloseTo(140);
    expect(w.oke).toBeCloseTo(196);
    expect(w.meleset).toBeCloseTo(252);
  });

  it('memakai skala 1 bila tidak diberikan', () => {
    expect(effectiveWindows('ketat', 0)).toEqual(TOLERANCE_WINDOWS.ketat);
  });
});

describe('classifyDelta', () => {
  const tolerances: Tolerance[] = ['ketat', 'normal', 'santai'];

  for (const tolerance of tolerances) {
    const w = TOLERANCE_WINDOWS[tolerance];
    it(`menilai setiap batas jendela pada toleransi ${tolerance}`, () => {
      expect(classifyDelta(0, w)).toBe('sempurna');
      expect(classifyDelta(w.sempurna, w)).toBe('sempurna');
      expect(classifyDelta(-w.sempurna, w)).toBe('sempurna');
      expect(classifyDelta(w.sempurna + 1, w)).toBe('bagus');
      expect(classifyDelta(-(w.sempurna + 1), w)).toBe('bagus');
      expect(classifyDelta(w.bagus, w)).toBe('bagus');
      expect(classifyDelta(w.bagus + 1, w)).toBe('oke');
      expect(classifyDelta(-w.oke, w)).toBe('oke');
      expect(classifyDelta(w.oke, w)).toBe('oke');
      expect(classifyDelta(-(w.oke + 1), w)).toBe('meleset');
      expect(classifyDelta(-w.meleset, w)).toBe('meleset');
      expect(classifyDelta(-(w.meleset + 1), w)).toBeNull();
      expect(classifyDelta(w.oke + 1, w)).toBeNull();
    });
  }
});

describe('isLateMiss dan deltaMsBetween', () => {
  it('nada dianggap terlewat hanya bila lewat lebih dari jendela oke', () => {
    const w = TOLERANCE_WINDOWS.normal;
    expect(isLateMiss(130, w)).toBe(false);
    expect(isLateMiss(130.5, w)).toBe(true);
  });

  it('membulatkan selisih agar batas jendela stabil terhadap galat pecahan', () => {
    expect(deltaMsBetween(1.05, 1)).toBe(50);
    expect(deltaMsBetween(0.95, 1)).toBe(-50);
    expect(deltaMsBetween(2, 2)).toBe(0);
  });
});
