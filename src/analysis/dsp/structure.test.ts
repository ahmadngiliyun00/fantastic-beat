import { describe, expect, it } from 'vitest';
import { chooseDownbeatPhase, downbeatsFromPhase } from './downbeat';
import { beatEnergy } from './energy';
import { sectionsFromDownbeats } from './sections';

describe('downbeat', () => {
  const beats = Array.from({ length: 32 }, (_, i) => 1 + i * 0.5);

  it('memilih fase dengan kick terkuat', () => {
    const low = beats.map((_, i) => (i % 4 === 2 ? 1 : 0.2));
    expect(chooseDownbeatPhase(beats, low, [], 4)).toBe(2);
  });

  it('pergantian nada bass ikut menentukan fase', () => {
    const low = beats.map(() => 0.5);
    const bassChanges = beats.filter((_, i) => i % 4 === 1).map((t) => t + 0.03);
    expect(chooseDownbeatPhase(beats, low, bassChanges, 4)).toBe(1);
  });

  it('downbeatsFromPhase mengambil setiap ketukan ke-4 sejak fase', () => {
    expect(downbeatsFromPhase([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 1, 4)).toEqual([1, 5, 9]);
    expect(chooseDownbeatPhase([], [], [], 4)).toBe(0);
  });
});

describe('bagian', () => {
  it('bagian 1 di t = 0 lalu tiap 8 birama sejak downbeat pertama', () => {
    const downbeats = Array.from({ length: 20 }, (_, i) => 0.7 + i * 2);
    expect(sectionsFromDownbeats(downbeats, 8)).toEqual([
      { t: 0, label: 'Bagian 1' },
      { t: downbeats[8], label: 'Bagian 2' },
      { t: downbeats[16], label: 'Bagian 3' },
    ]);
    expect(sectionsFromDownbeats([], 8)).toEqual([{ t: 0, label: 'Bagian 1' }]);
  });
});

describe('energi per ketukan', () => {
  it('ketukan keras mendekati 1, ketukan pelan mendekati 0, panjang sama dengan beats', () => {
    const sr = 1000;
    const signal = new Float32Array(sr * 10);
    for (let i = 0; i < signal.length; i++) {
      const loud = Math.floor(i / sr) % 2 === 0;
      signal[i] = (loud ? 0.8 : 0.05) * Math.sin(i * 0.3);
    }
    const beats = Array.from({ length: 10 }, (_, i) => i);
    const energy = beatEnergy(signal, sr, beats);
    expect(energy).toHaveLength(10);
    expect(energy[0]).toBeCloseTo(1, 5);
    expect(energy[1]).toBeCloseTo(0, 5);
    for (const e of energy) {
      expect(e).toBeGreaterThanOrEqual(0);
      expect(e).toBeLessThanOrEqual(1);
    }
  });

  it('kenyaringan rata memberi energi 0,5 dan daftar kosong untuk tanpa ketukan', () => {
    const sr = 1000;
    const signal = Float32Array.from({ length: sr * 4 }, (_, i) => 0.5 * Math.sin(i * 0.3));
    expect(beatEnergy(signal, sr, [0, 1, 2, 3])).toEqual([0.5, 0.5, 0.5, 0.5]);
    expect(beatEnergy(signal, sr, [])).toEqual([]);
  });
});
