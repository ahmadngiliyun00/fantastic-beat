import { describe, expect, it } from 'vitest';
import { createRng } from '../core/rng';
import type { MusicEvent, SongAnalysis } from '../core/types';
import { makeCompositionAnalysis } from './fixtures';
import { PROFILES } from './profiles';
import { buildGrid } from './quantize';
import { collectCandidates, selectNotes, sourceKindOf, type SelectOptions } from './select';

const analysis = makeCompositionAnalysis();

function opts(overrides: Partial<SelectOptions> = {}): SelectOptions {
  return {
    startLimit: 1,
    endLimit: analysis.durationSec,
    sourceKind: 'komposisi',
    rng: createRng(5),
    ...overrides,
  };
}

function gridFor(a: SongAnalysis, sub: number) {
  return buildGrid(a.beats, a.downbeats, sub, a.durationSec);
}

describe('sourceKindOf', () => {
  it('memakai origin, atau jejak generator untuk paket impor', () => {
    expect(sourceKindOf(analysis)).toBe('komposisi');
    expect(sourceKindOf({ ...analysis, origin: 'impor', generator: 'grid-ketuk@1' })).toBe(
      'grid-ketuk',
    );
    expect(sourceKindOf({ ...analysis, origin: 'impor', generator: 'analisis@3' })).toBe(
      'analisis',
    );
    const onsets: MusicEvent[] = [{ t: 1, dur: 0, layer: 'onset', strength: 1, band: 0 }];
    expect(sourceKindOf({ ...analysis, origin: 'impor', generator: 'x', events: onsets })).toBe(
      'analisis',
    );
  });
});

describe('collectCandidates', () => {
  it('Mudah hanya memakai kick dan bass di ketukan', () => {
    const c = collectCandidates(analysis, PROFILES.mudah, gridFor(analysis, 1), opts());
    const layers = new Set(c.flatMap((x) => x.layers));
    expect([...layers].sort()).toEqual(['bass', 'kick']);
    expect(c.every((x) => x.level === 'beat' || x.level === 'downbeat')).toBe(true);
  });

  it('Sedang memakai bass dan snare, Ahli memakai lead', () => {
    const sedang = collectCandidates(analysis, PROFILES.sedang, gridFor(analysis, 2), opts());
    expect([...new Set(sedang.flatMap((x) => x.layers))].sort()).toEqual(['bass', 'snare']);
    const ahli = collectCandidates(analysis, PROFILES.ahli, gridFor(analysis, 4), opts());
    expect(new Set(ahli.flatMap((x) => x.layers)).has('lead')).toBe(true);
  });

  it('calon digabung per titik grid dan tidak ada sebelum batas awal', () => {
    const c = collectCandidates(analysis, PROFILES.sedang, gridFor(analysis, 2), opts());
    const times = c.map((x) => x.t);
    expect(new Set(times).size).toBe(times.length);
    expect(Math.min(...times)).toBeGreaterThanOrEqual(1);
  });

  it('bobot metrik membuat downbeat berskor lebih tinggi dari setengah ketukan', () => {
    const events: MusicEvent[] = [
      { t: 2.5, dur: 0, layer: 'bass', strength: 0.8, pitch: 40 },
      { t: 2.75, dur: 0, layer: 'bass', strength: 0.8, pitch: 40 },
    ];
    const a = { ...analysis, events };
    const c = collectCandidates(a, PROFILES.sedang, gridFor(a, 2), opts());
    const down = c.find((x) => Math.abs(x.t - 2.5) < 1e-9);
    const half = c.find((x) => Math.abs(x.t - 2.75) < 1e-9);
    expect(down?.level).toBe('downbeat');
    expect(half?.level).toBe('half');
    expect(down!.score).toBeGreaterThan(half!.score);
  });

  it('bonus bass diberikan saat pitch berubah', () => {
    const events: MusicEvent[] = [
      { t: 1, dur: 0, layer: 'bass', strength: 0.8, pitch: 40 },
      { t: 1.5, dur: 0, layer: 'bass', strength: 0.8, pitch: 40 },
      { t: 2, dur: 0, layer: 'bass', strength: 0.8, pitch: 43 },
    ];
    const a = { ...analysis, events };
    const c = collectCandidates(a, PROFILES.sedang, gridFor(a, 2), opts());
    expect(c[2]!.score - c[1]!.score).toBeCloseTo(0.15, 9);
  });
});

describe('selectNotes', () => {
  it('menjaga jarak minimal dan target kepadatan tiap tingkat', () => {
    for (const p of Object.values(PROFILES)) {
      const grid = gridFor(analysis, p.fillSubdivision ?? p.subdivision);
      const chosen = selectNotes(analysis, p, grid, opts());
      for (let i = 1; i < chosen.length; i++) {
        expect(chosen[i]!.t - chosen[i - 1]!.t).toBeGreaterThanOrEqual(p.minGapSec - 1e-9);
      }
      const span = chosen[chosen.length - 1]!.t - chosen[0]!.t;
      const density = chosen.length / span;
      expect(density).toBeGreaterThanOrEqual(p.density.min);
      expect(density).toBeLessThanOrEqual(p.density.max);
    }
  });

  it('isian seperempat ketukan di Sulit paling banyak dua berturut-turut', () => {
    const grid = gridFor(analysis, 4);
    const chosen = selectNotes(analysis, PROFILES.sulit, grid, opts());
    let run = 0;
    for (const c of chosen) {
      run = c.level === 'quarter' ? run + 1 : 0;
      expect(run).toBeLessThanOrEqual(2);
    }
  });

  it('sumber analisis yang jarang diisi sampai target minimal, komposisi tidak', () => {
    const sparseEvents = analysis.events.filter((e) => e.layer === 'kick' && e.strength === 1);
    const sparse: SongAnalysis = { ...analysis, events: sparseEvents, origin: 'analisis' };
    const grid = gridFor(sparse, 2);
    const filled = selectNotes(sparse, PROFILES.sedang, grid, opts({ sourceKind: 'analisis' }));
    const span = filled[filled.length - 1]!.t - filled[0]!.t;
    expect(filled.length / span).toBeGreaterThanOrEqual(PROFILES.sedang.density.min);
    const notFilled = selectNotes(sparse, PROFILES.sedang, grid, opts());
    expect(notFilled.length).toBeLessThan(filled.length);
  });

  it('jendela sunyi (energi di bawah 0,1) tidak diisi', () => {
    const quiet: SongAnalysis = {
      ...analysis,
      origin: 'analisis',
      events: [],
      energy: analysis.energy.map(() => 0.05),
    };
    const chosen = selectNotes(
      quiet,
      PROFILES.sedang,
      gridFor(quiet, 2),
      opts({ sourceKind: 'analisis' }),
    );
    expect(chosen).toEqual([]);
  });

  it('deterministik untuk RNG berbenih sama', () => {
    const grid = gridFor(analysis, 4);
    const a = selectNotes(analysis, PROFILES.ahli, grid, opts({ rng: createRng(3) }));
    const b = selectNotes(analysis, PROFILES.ahli, grid, opts({ rng: createRng(3) }));
    expect(a).toEqual(b);
  });
});
