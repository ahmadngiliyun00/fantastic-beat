import { describe, expect, it } from 'vitest';
import {
  BAND_COUNT,
  bandBinRanges,
  bandFlux,
  computeSpectralFeatures,
  normalizeFlux,
} from './flux';
import { addClicks, addSnare, addSineNote } from './synthetic';

const SR = 22050;

describe('spectral flux per pita', () => {
  it('rentang bin empat pita sama dengan tabel 06 bagian 4.2', () => {
    expect(BAND_COUNT).toBe(4);
    expect(bandBinRanges(SR, 1024)).toEqual([
      [2, 6],
      [7, 23],
      [24, 185],
      [186, 512],
    ]);
  });

  it('flux hanya menghitung kenaikan dan memakai filter maksimum 3 bin pada bingkai sebelumnya', () => {
    const ranges: Array<[number, number]> = [
      [1, 2],
      [3, 4],
      [5, 6],
      [7, 8],
    ];
    const prev = Float32Array.from([0, 0, 0, 1, 0, 0, 0, 0, 0, 0]);
    const cur = Float32Array.from([0, 0, 2, 1, 0, 0, 0.5, 0, 0, 0]);
    const out = new Float64Array(4);
    bandFlux(prev, cur, ranges, out);
    // bin 2: 2 dikurangi max(0, 0, 1) = 1; bin 4: 0 dikurangi 1 tidak dihitung
    expect(Array.from(out)).toEqual([1, 0, 0.5, 0]);
  });

  it('normalizeFlux membagi dengan persentil 99 dan tidak membesarkan pita yang hampir hening', () => {
    const sf = new Float32Array(1000);
    for (let i = 0; i < 1000; i += 50) sf[i] = 10;
    const normalized = normalizeFlux(sf, 5);
    expect(Math.max(...normalized)).toBeCloseTo(1, 5);
    const tiny = new Float32Array(1000).map((_, i) => (i % 7 === 0 ? 1e-5 : 0));
    expect(Math.max(...normalizeFlux(tiny, 300))).toBeLessThan(0.01);
  });

  it('klik pita penuh muncul di keempat pita, sinus 82 Hz hanya di pita 0', () => {
    const clicks = new Float32Array(SR * 2);
    addClicks(clicks, SR, [0.5, 1.0, 1.5]);
    const fc = computeSpectralFeatures(clicks, SR);
    expect(fc.fps).toBeCloseTo(86.13, 2);
    for (let b = 0; b < 4; b++) {
      const band = fc.flux[b] as Float32Array;
      const atClick = Math.max(...band.slice(40, 46));
      const quiet = Math.max(...band.slice(55, 80));
      expect(atClick).toBeGreaterThan(10 * Math.max(quiet, 1e-6));
    }

    const bass = new Float32Array(SR * 2);
    addSineNote(bass, SR, { t: 0.5, dur: 1, midi: 40 });
    const fb = computeSpectralFeatures(bass, SR);
    const peak = (b: number): number => Math.max(...(fb.flux[b] as Float32Array).slice(40, 50));
    expect(peak(0)).toBeGreaterThan(5 * peak(2));
    expect(peak(0)).toBeGreaterThan(5 * peak(3));
  });

  it('kerataan spektrum tinggi untuk derau snare dan rendah untuk sinus', () => {
    const snare = new Float32Array(SR);
    addSnare(snare, SR, 0.3, 4);
    const tone = new Float32Array(SR);
    addSineNote(tone, SR, { t: 0.3, dur: 0.5, midi: 64 });
    const fs = computeSpectralFeatures(snare, SR);
    const ft = computeSpectralFeatures(tone, SR);
    expect(fs.flatness[28] as number).toBeGreaterThan(0.5);
    expect(ft.flatness[35] as number).toBeLessThan(0.3);
  });
});
