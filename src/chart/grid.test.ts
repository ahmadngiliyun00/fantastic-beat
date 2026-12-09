import { describe, expect, it } from 'vitest';
import { isAppError } from '../core/errors';
import { analysisFromGrid } from './grid';

const base = { durationSec: 120, bpm: 120, firstBeatSec: 5.2, beatsPerBar: 4, seed: 7 };

describe('analysisFromGrid', () => {
  it('ketukan mundur sampai dekat 0 dan maju sampai durasi', () => {
    const a = analysisFromGrid(base);
    expect(a.beats[0]).toBeCloseTo(0.2, 9);
    expect(a.beats.every((t) => t >= 0 && t < base.durationSec)).toBe(true);
    expect(a.beats[a.beats.length - 1]).toBeCloseTo(119.7, 9);
    for (let i = 1; i < a.beats.length; i++) {
      expect((a.beats[i] as number) - (a.beats[i - 1] as number)).toBeCloseTo(0.5, 9);
    }
  });

  it('ketukan pertama yang diketuk adalah hitungan satu', () => {
    const a = analysisFromGrid(base);
    expect(a.downbeats.some((t) => Math.abs(t - 5.2) < 1e-9)).toBe(true);
    expect(a.downbeats[0]).toBeCloseTo(1.2, 9);
    for (let i = 1; i < a.downbeats.length; i++) {
      expect((a.downbeats[i] as number) - (a.downbeats[i - 1] as number)).toBeCloseTo(2, 9);
    }
    const beatSet = new Set(a.beats.map((t) => t.toFixed(6)));
    expect(a.downbeats.every((t) => beatSet.has(t.toFixed(6)))).toBe(true);
  });

  it('bagian dimulai di 0 lalu tiap 8 birama sejak downbeat pertama', () => {
    const a = analysisFromGrid(base);
    expect(a.sections[0]).toEqual({ t: 0, label: 'Bagian 1' });
    expect(a.sections[1]?.t).toBeCloseTo(1.2 + 16, 9);
    expect(a.sections[2]?.t).toBeCloseTo(1.2 + 32, 9);
    expect(a.sections[1]?.label).toBe('Bagian 2');
  });

  it('bentuk data memenuhi kontrak SongAnalysis', () => {
    const a = analysisFromGrid(base);
    expect(a.version).toBe(1);
    expect(a.origin).toBe('grid-ketuk');
    expect(a.generator).toBe('grid-ketuk@1');
    expect(a.tempo).toEqual([{ t: 0, bpm: 120 }]);
    expect(a.beatsPerBar).toBe(4);
    expect(a.durationSec).toBe(120);
    expect(a.energy).toHaveLength(a.beats.length);
    expect(a.energy.every((e) => e >= 0 && e <= 1)).toBe(true);
    for (let i = 1; i < a.events.length; i++) {
      expect((a.events[i] as { t: number }).t).toBeGreaterThanOrEqual(
        (a.events[i - 1] as { t: number }).t,
      );
    }
    expect(a.events.every((e) => e.t >= 0 && e.t < 120 && e.strength >= 0 && e.strength <= 1)).toBe(
      true,
    );
  });

  it('pola 4/4 memakai kick, snare, dan hat dengan pita yang sesuai', () => {
    const a = analysisFromGrid(base);
    const at = (t: number) => a.events.filter((e) => Math.abs(e.t - t) < 1e-6);
    expect(at(5.2).some((e) => e.layer === 'kick' && e.band === 0)).toBe(true);
    expect(at(5.7).some((e) => e.layer === 'snare' && e.band === 2)).toBe(true);
    expect(at(6.2).some((e) => e.layer === 'kick' && e.band === 0)).toBe(true);
    expect(at(5.45).some((e) => e.layer === 'hat' && e.band === 3)).toBe(true);
    expect(at(5.325).some((e) => e.layer === 'hat' && e.band === 3)).toBe(true);
    const downbeatKick = at(5.2).find((e) => e.layer === 'kick');
    expect(downbeatKick?.strength).toBeGreaterThan(0.85);
  });

  it('energi tetap di dalam satu bagian', () => {
    const a = analysisFromGrid(base);
    const sectionOf = (t: number) => a.sections.filter((s) => s.t <= t).length - 1;
    const bySection = new Map<number, Set<number>>();
    a.beats.forEach((t, i) => {
      const s = sectionOf(t);
      const set = bySection.get(s) ?? new Set<number>();
      set.add(a.energy[i] as number);
      bySection.set(s, set);
    });
    for (const set of bySection.values()) expect(set.size).toBe(1);
  });

  it('pola berulang di dalam bagian dan berubah antarbagian', () => {
    const a = analysisFromGrid(base);
    const strengthsFromBar = (bar: number) =>
      a.events
        .filter((e) => e.layer !== 'onset')
        .filter((e) => e.t >= 1.2 + bar * 2 - 1e-6 && e.t < 1.2 + (bar + 2) * 2 - 1e-6)
        .map((e) => e.strength);
    expect(strengthsFromBar(2)).toEqual(strengthsFromBar(4));
    expect(strengthsFromBar(8)).not.toEqual(strengthsFromBar(2));
  });

  it('birama terakhir tiap bagian punya calon hold pita 1', () => {
    const a = analysisFromGrid(base);
    const lastBar = 1.2 + 7 * 2;
    const hold = a.events.find((e) => Math.abs(e.t - lastBar) < 1e-6 && e.band === 1);
    expect(hold?.dur).toBeCloseTo(1, 9);
  });

  it('deterministik untuk benih sama dan berbeda untuk benih lain', () => {
    expect(analysisFromGrid(base)).toEqual(analysisFromGrid(base));
    expect(analysisFromGrid({ ...base, seed: 8 }).events).not.toEqual(
      analysisFromGrid(base).events,
    );
  });

  it('birama selain 4/4 memakai downbeat pita 0 dan ketukan lain pita 2', () => {
    const a = analysisFromGrid({ ...base, beatsPerBar: 3, firstBeatSec: 1 });
    expect(a.downbeats[0]).toBeCloseTo(1, 9);
    const at = (t: number) => a.events.filter((e) => Math.abs(e.t - t) < 1e-6);
    expect(at(1).some((e) => e.band === 0)).toBe(true);
    expect(at(1.5).some((e) => e.band === 2)).toBe(true);
    expect(at(2).some((e) => e.band === 2)).toBe(true);
    expect(at(2.5).some((e) => e.band === 0 && e.layer === 'kick')).toBe(true);
  });

  it('menolak masukan tidak sah dengan AppError', () => {
    for (const bad of [
      { ...base, bpm: 0 },
      { ...base, bpm: Number.NaN },
      { ...base, durationSec: -1 },
      { ...base, beatsPerBar: 0 },
      { ...base, firstBeatSec: Number.POSITIVE_INFINITY },
    ]) {
      expect(() => analysisFromGrid(bad)).toThrowError();
      try {
        analysisFromGrid(bad);
      } catch (e) {
        expect(isAppError(e)).toBe(true);
      }
    }
  });
});
