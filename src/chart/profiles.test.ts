import { describe, expect, it } from 'vitest';
import { PROFILES, lanesAvailable, maxChordNotes } from './profiles';

describe('profil tingkat kesulitan', () => {
  it('mengikuti tabel 06 bagian 5.1', () => {
    expect(PROFILES.mudah.density).toEqual({ min: 1.0, max: 1.8 });
    expect(PROFILES.sedang.density).toEqual({ min: 1.8, max: 3.2 });
    expect(PROFILES.sulit.density).toEqual({ min: 3.2, max: 5.0 });
    expect(PROFILES.ahli.density).toEqual({ min: 5.0, max: 8.0 });
    expect(PROFILES.mudah.subdivision).toBe(1);
    expect(PROFILES.sedang.subdivision).toBe(2);
    expect(PROFILES.sulit.subdivision).toBe(2);
    expect(PROFILES.sulit.fillSubdivision).toBe(4);
    expect(PROFILES.ahli.subdivision).toBe(4);
    expect(PROFILES.mudah.holdMinBeats).toBe(1.5);
    expect(PROFILES.ahli.holdMinBeats).toBe(0.5);
    expect(PROFILES.mudah.minGapSec).toBe(0.35);
    expect(PROFILES.ahli.minGapSec).toBe(0.08);
  });

  it('batas jack 1,25 kali jarak minimal', () => {
    for (const p of Object.values(PROFILES)) {
      expect(p.jackGapSec).toBeCloseTo(p.minGapSec * 1.25, 9);
    }
  });

  it('lajur dipakai: mudah 3, sedang 4, sulit dan ahli semua', () => {
    expect(lanesAvailable(PROFILES.mudah, 4)).toBe(3);
    expect(lanesAvailable(PROFILES.mudah, 5)).toBe(3);
    expect(lanesAvailable(PROFILES.sedang, 4)).toBe(4);
    expect(lanesAvailable(PROFILES.sedang, 5)).toBe(4);
    expect(lanesAvailable(PROFILES.sulit, 5)).toBe(5);
    expect(lanesAvailable(PROFILES.ahli, 4)).toBe(4);
  });

  it('nada per akor: mudah 1, sedang dan sulit 2, ahli 2 atau 3', () => {
    expect(maxChordNotes(PROFILES.mudah, 5)).toBe(1);
    expect(maxChordNotes(PROFILES.sedang, 5)).toBe(2);
    expect(maxChordNotes(PROFILES.sulit, 5)).toBe(2);
    expect(maxChordNotes(PROFILES.ahli, 4)).toBe(2);
    expect(maxChordNotes(PROFILES.ahli, 5)).toBe(3);
  });
});
