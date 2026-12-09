import { describe, expect, it } from 'vitest';
import { DIFFICULTIES, type Difficulty, type LaneCount } from '../core/types';
import { createChartService } from '../chart';
import { measureDensity } from '../chart/validate';
import { SONGS } from './catalog';
import { buildSongAnalysis, songDurationSec } from './sequencer';

const EXPECTED: Record<string, { bpm: number; durationSec: number }> = {
  'langkah-pertama': { bpm: 92, durationSec: 60 },
  'orbit-neon': { bpm: 118, durationSec: 110 },
  'planet-xylo': { bpm: 104, durationSec: 110 },
  'badai-listrik': { bpm: 128, durationSec: 115 },
  'hujan-meteor': { bpm: 150, durationSec: 110 },
};

const LABELS = /^(Pembuka|Bait|Reff|Jembatan|Penutup)( \d+)?$/;

describe('lima lagu bawaan', () => {
  it('id, BPM, dan durasi sesuai 02-DESAIN-GAME bagian 12', () => {
    expect(SONGS.map((s) => s.id)).toEqual(Object.keys(EXPECTED));
    for (const song of SONGS) {
      const c = song.compose();
      const want = EXPECTED[song.id]!;
      expect(c.bpm).toBe(want.bpm);
      expect(Math.abs(songDurationSec(c) - want.durationSec)).toBeLessThan(5);
    }
  });

  it('angka kesulitan 1 sampai 10 dan naik dari Mudah ke Ahli', () => {
    for (const song of SONGS) {
      const values = DIFFICULTIES.map((d) => song.levels[d]);
      for (const v of values) {
        expect(Number.isInteger(v)).toBe(true);
        expect(v).toBeGreaterThanOrEqual(1);
        expect(v).toBeLessThanOrEqual(10);
      }
      for (let i = 1; i < values.length; i++) expect(values[i]!).toBeGreaterThan(values[i - 1]!);
    }
    expect(SONGS.filter((s) => s.tutorial).map((s) => s.id)).toEqual(['langkah-pertama']);
  });

  for (const song of SONGS) {
    describe(song.id, () => {
      const composition = song.compose();
      const analysis = buildSongAnalysis(composition);
      const spb = 60 / composition.bpm;

      it('struktur bagian lagu bernama dan paling panjang 8 birama', () => {
        for (const p of composition.parts) {
          expect(p.label).toMatch(LABELS);
          expect(p.bars).toBeLessThanOrEqual(8);
        }
        const labels = composition.parts.map((p) => p.label.split(' ')[0]);
        expect(labels[0]).toBe('Pembuka');
        expect(labels[labels.length - 1]).toBe('Penutup');
        expect(labels).toContain('Bait');
        expect(labels).toContain('Reff');
      });

      it('analisis valid: beats, downbeats, sections, events urut, energi', () => {
        expect(analysis.beatsPerBar).toBe(4);
        expect(analysis.beats.length).toBe(composition.totalBars * 4);
        for (let i = 1; i < analysis.beats.length; i++) {
          expect(analysis.beats[i]! - analysis.beats[i - 1]!).toBeCloseTo(spb, 5);
        }
        const beatSet = new Set(analysis.beats);
        for (const d of analysis.downbeats) expect(beatSet.has(d)).toBe(true);
        expect(analysis.downbeats.length).toBe(composition.totalBars);
        for (const s of analysis.sections) expect(analysis.downbeats).toContain(s.t);
        for (let i = 1; i < analysis.events.length; i++) {
          expect(analysis.events[i]!.t).toBeGreaterThanOrEqual(analysis.events[i - 1]!.t);
        }
        expect(analysis.energy.length).toBe(analysis.beats.length);
        expect(analysis.origin).toBe('komposisi');
        expect(analysis.generator).toBe('komposisi@1');
        const last = analysis.events[analysis.events.length - 1]!;
        expect(last.t + last.dur).toBeLessThanOrEqual(analysis.durationSec);
      });

      it('waktu setiap peristiwa jatuh tepat di grid 1/16 sesuai BPM', () => {
        for (const e of analysis.events) {
          const steps = e.t / (spb / 4);
          expect(Math.abs(steps - Math.round(steps))).toBeLessThan(1e-4);
        }
      });

      it('lapisan bass, lead, dan chord membawa pitch MIDI', () => {
        const pitched = analysis.events.filter((e) => ['bass', 'lead', 'chord'].includes(e.layer));
        expect(pitched.length).toBeGreaterThan(100);
        for (const e of pitched) {
          expect(Number.isInteger(e.pitch)).toBe(true);
          expect(e.pitch!).toBeGreaterThanOrEqual(24);
          expect(e.pitch!).toBeLessThanOrEqual(100);
        }
      });

      it('energi berbeda antarbagian (ada dinamika)', () => {
        const perSection = analysis.sections.map((s, i) => {
          const end = analysis.sections[i + 1]?.t ?? analysis.durationSec;
          const values = analysis.energy.filter((_, b) => {
            const t = analysis.beats[b]!;
            return t >= s.t && t < end;
          });
          return values.reduce((a, b) => a + b, 0) / values.length;
        });
        expect(Math.max(...perSection) - Math.min(...perSection)).toBeGreaterThan(0.15);
      });
    });
  }
});

describe('chart dari lima lagu bawaan (06 bagian 10.1)', () => {
  const charts = createChartService();
  const lanes: LaneCount[] = [4, 5];
  for (const song of SONGS) {
    const analysis = buildSongAnalysis(song.compose());
    for (const difficulty of DIFFICULTIES) {
      for (const laneCount of lanes) {
        it(`${song.id} ${difficulty} ${laneCount} lajur valid`, () => {
          const chart = charts.generate(analysis, {
            songId: `bawaan:${song.id}`,
            title: song.title,
            artist: 'Fantastic Beat',
            durationSec: analysis.durationSec,
            difficulty: difficulty as Difficulty,
            laneCount,
          });
          expect(charts.validate(chart)).toEqual([]);
          expect(chart.notes.length).toBeGreaterThan(40);
          expect(measureDensity(chart)).toBeGreaterThan(0);
        });
      }
    }
  }
});
