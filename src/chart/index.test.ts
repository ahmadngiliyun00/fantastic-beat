import { describe, expect, it } from 'vitest';
import { AppError } from '../core/errors';
import { seedFrom } from '../core/rng';
import {
  DIFFICULTIES,
  type Chart,
  type Difficulty,
  type LaneCount,
  type MusicEvent,
  type SongAnalysis,
} from '../core/types';
import { createChartService } from './index';
import { makeBassOnlyAnalysis, makeCompositionAnalysis } from './fixtures';
import { PROFILES } from './profiles';
import { scaleForTempo } from './generate';
import { measureDensity } from './validate';

const service = createChartService();
const analysis = makeCompositionAnalysis();
const LANE_COUNTS: LaneCount[] = [4, 5];

function meta(difficulty: Difficulty, laneCount: LaneCount, songId = 'bawaan:uji') {
  return {
    songId,
    title: 'Uji',
    artist: 'Fantastic Beat',
    durationSec: analysis.durationSec,
    difficulty,
    laneCount,
  };
}

/** Peristiwa waktu tekan: nada dengan t sama (selisih di bawah 1 ms) dihitung satu. */
function pressGroups(chart: Chart): number[][] {
  const groups: number[][] = [];
  let lastT = Number.NEGATIVE_INFINITY;
  for (const n of chart.notes) {
    if (n.t - lastT < 0.001) groups[groups.length - 1]!.push(n.lane);
    else groups.push([n.lane]);
    lastT = n.t;
  }
  return groups;
}

describe('createChartService().generate', () => {
  it('deterministik: masukan dan seed sama menghasilkan JSON identik', () => {
    for (const d of DIFFICULTIES) {
      const a = service.generate(analysis, meta(d, 5));
      const b = service.generate(analysis, meta(d, 5));
      expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    }
  });

  it('seed default diambil dari songId, tingkat, dan jumlah lajur', () => {
    const chart = service.generate(analysis, meta('sulit', 4));
    expect(chart.meta.seed).toBe(seedFrom('bawaan:uji', 'sulit', 4));
    expect(chart.meta.origin).toBe('komposisi');
    const explicit = service.generate(analysis, { ...meta('sulit', 4), seed: 99 });
    expect(explicit.meta.seed).toBe(99);
  });

  it('chart tiap tingkat dan jumlah lajur lolos validasi', () => {
    for (const d of DIFFICULTIES) {
      for (const lanes of LANE_COUNTS) {
        const chart = service.generate(analysis, meta(d, lanes));
        expect(service.validate(chart)).toEqual([]);
      }
    }
  });

  it('kepadatan tiap tingkat berada di rentang target untuk analisis uji 120 BPM', () => {
    for (const d of DIFFICULTIES) {
      for (const lanes of LANE_COUNTS) {
        const density = measureDensity(service.generate(analysis, meta(d, lanes)));
        expect(density).toBeGreaterThanOrEqual(PROFILES[d].density.min);
        expect(density).toBeLessThanOrEqual(PROFILES[d].density.max);
      }
    }
  });

  it('tidak ada nada bertumpuk di lajur sama dan tidak ada nada di dalam hold', () => {
    for (const d of DIFFICULTIES) {
      const chart = service.generate(analysis, meta(d, 5));
      const seen = new Set<string>();
      for (const n of chart.notes) {
        const key = `${n.lane}@${n.t.toFixed(4)}`;
        expect(seen.has(key)).toBe(false);
        seen.add(key);
      }
      for (const hold of chart.notes.filter((n) => n.dur > 0)) {
        const inside = chart.notes.filter(
          (n) => n.lane === hold.lane && n.t > hold.t && n.t <= hold.t + hold.dur,
        );
        expect(inside).toEqual([]);
      }
    }
  });

  it('Mudah hanya memakai 3 lajur pertama dan tanpa akor', () => {
    for (const lanes of LANE_COUNTS) {
      const chart = service.generate(analysis, meta('mudah', lanes));
      expect(chart.notes.length).toBeGreaterThan(0);
      expect(chart.notes.every((n) => n.lane <= 2)).toBe(true);
      expect(pressGroups(chart).every((g) => g.length === 1)).toBe(true);
    }
  });

  it('Sedang hanya memakai 4 lajur pertama walau mode 5 lajur', () => {
    const chart = service.generate(analysis, meta('sedang', 5));
    expect(chart.notes.every((n) => n.lane <= 3)).toBe(true);
  });

  it('Sulit dan Ahli memakai semua lajur dan punya akor', () => {
    for (const d of ['sulit', 'ahli'] as const) {
      const chart = service.generate(analysis, meta(d, 5));
      expect(new Set(chart.notes.map((n) => n.lane)).size).toBe(5);
      expect(pressGroups(chart).some((g) => g.length >= 2)).toBe(true);
    }
    const ahli = service.generate(analysis, meta('ahli', 5));
    expect(pressGroups(ahli).every((g) => g.length <= 3)).toBe(true);
  });

  it('akor di Sedang jarang: paling banyak satu per 2 birama', () => {
    const chart = service.generate(analysis, meta('sedang', 4));
    const chords = pressGroups(chart).filter((g) => g.length > 1).length;
    expect(chords).toBeLessThanOrEqual(Math.ceil(analysis.downbeats.length / 2));
  });

  it('garis bass naik menghasilkan pergerakan lajur ke kanan', () => {
    const bar = [40, 43, 46, 49];
    const pitches: number[] = [];
    for (let i = 0; i < 24; i++) pitches.push(...bar);
    const a = makeBassOnlyAnalysisOnBeats(pitches);
    const chart = service.generate(a, { ...meta('sedang', 4), durationSec: a.durationSec });
    expect(service.validate(chart)).toEqual([]);
    const byTime = new Map(a.events.map((e) => [e.t.toFixed(4), e.pitch as number]));
    // Nada akor tambahan tidak mengikuti kontur, jadi hanya waktu tekan bernada tunggal dibandingkan.
    const single = chart.notes.filter(
      (n) => chart.notes.filter((m) => Math.abs(m.t - n.t) < 0.001).length === 1,
    );
    let rising = 0;
    for (let i = 1; i < single.length; i++) {
      const prev = single[i - 1]!;
      const cur = single[i]!;
      if (cur.t - prev.t > 0.501) continue;
      const p0 = byTime.get(prev.t.toFixed(4));
      const p1 = byTime.get(cur.t.toFixed(4));
      if (p0 === undefined || p1 === undefined || p1 <= p0) continue;
      expect(cur.lane).toBeGreaterThan(prev.lane);
      rising++;
    }
    expect(rising).toBeGreaterThan(30);
  });

  it('nada sama berurutan tetap di lajurnya bila tidak terlalu rapat', () => {
    const a = makeBassOnlyAnalysis(Array.from({ length: 60 }, () => 45));
    const chart = service.generate(a, { ...meta('mudah', 4), durationSec: a.durationSec });
    expect(new Set(chart.notes.map((n) => n.lane)).size).toBe(1);
  });

  it('nada pertama paling cepat detik ke-1, dan detik ke-3 untuk grid-ketuk dan Spotify', () => {
    const early = makeCompositionAnalysis({ offsetSec: 0 });
    for (const d of DIFFICULTIES) {
      const chart = service.generate(early, { ...meta(d, 4), durationSec: early.durationSec });
      expect(chart.notes[0]!.t).toBeGreaterThanOrEqual(1);
      const spotify = service.generate(early, {
        ...meta(d, 4, 'spotify:abc'),
        durationSec: early.durationSec,
      });
      expect(spotify.notes[0]!.t).toBeGreaterThanOrEqual(3);
      expect(service.validate(spotify)).toEqual([]);
    }
    const grid = service.analysisFromGrid({
      durationSec: 90,
      bpm: 128,
      firstBeatSec: 0.4,
      beatsPerBar: 4,
      seed: 1,
    });
    const gridChart = service.generate(grid, {
      ...meta('ahli', 5, 'bawaan:grid'),
      durationSec: 90,
    });
    expect(gridChart.notes[0]!.t).toBeGreaterThanOrEqual(3);
  });

  it('chart dari grid ketukan sah untuk semua tingkat dan berbeda antar-seed', () => {
    const grid = service.analysisFromGrid({
      durationSec: 150,
      bpm: 96,
      firstBeatSec: 2.1,
      beatsPerBar: 4,
      seed: 4,
    });
    for (const d of DIFFICULTIES) {
      for (const lanes of LANE_COUNTS) {
        const m = { ...meta(d, lanes, 'spotify:xyz'), durationSec: 150 };
        const chart = service.generate(grid, m);
        expect(service.validate(chart)).toEqual([]);
        expect(chart.meta.origin).toBe('grid-ketuk');
      }
    }
    const m = { ...meta('sulit', 5, 'spotify:xyz'), durationSec: 150 };
    const a = service.generate(grid, { ...m, seed: 1 });
    const b = service.generate(grid, { ...m, seed: 2 });
    expect(a.notes.map((n) => n.lane)).not.toEqual(b.notes.map((n) => n.lane));
  });

  it('analisis lagu lokal (onset dan bass) menghasilkan chart sah', () => {
    const local = makeLocalAnalysis();
    for (const d of DIFFICULTIES) {
      for (const lanes of LANE_COUNTS) {
        const chart = service.generate(local, {
          ...meta(d, lanes, 'lokal:abc'),
          durationSec: local.durationSec,
        });
        expect(service.validate(chart)).toEqual([]);
      }
    }
  });

  it('paket impor menghasilkan chart yang sama dengan analisis asalnya', () => {
    const local = makeLocalAnalysis();
    const songId = `lokal:${'ab'.repeat(20)}`;
    const pack = service.importPack(
      service.exportPack({
        format: 'fantastic-beat-pack',
        version: 1,
        songId,
        title: 'Uji',
        artist: 'Uji',
        analysis: local,
      }),
    );
    const m = { ...meta('sulit', 4, songId), durationSec: local.durationSec };
    const original = service.generate(local, m);
    const imported = service.generate(pack.analysis, m);
    expect(imported.notes).toEqual(original.notes);
    expect(imported.meta.origin).toBe('impor');
  });

  it('menolak tingkat atau jumlah lajur tak dikenal dengan AppError', () => {
    const bad = { ...meta('mudah', 4), difficulty: 'super' as Difficulty };
    expect(() => service.generate(analysis, bad)).toThrowError(AppError);
    const badLanes = { ...meta('mudah', 4), laneCount: 6 as LaneCount };
    expect(() => service.generate(analysis, badLanes)).toThrowError(AppError);
  });

  it('analisis tanpa peristiwa tidak menghasilkan chart dan melempar AppError', () => {
    const empty = { ...analysis, events: [] };
    expect(() => service.generate(empty, meta('sedang', 4))).toThrowError(AppError);
  });

  it('tempo lambat: grid dihaluskan agar Mudah tetap mencapai target kepadatan', () => {
    const slow = makeCompositionAnalysis({ bpm: 50, bars: 16 });
    const chart = service.generate(slow, { ...meta('mudah', 4), durationSec: slow.durationSec });
    expect(service.validate(chart)).toEqual([]);
    expect(measureDensity(chart)).toBeGreaterThanOrEqual(PROFILES.mudah.density.min);
    expect(scaleForTempo(PROFILES.mudah, slow.beats).subdivision).toBe(2);
    expect(scaleForTempo(PROFILES.mudah, analysis.beats)).toBe(PROFILES.mudah);
  });

  it('chart yang tetap tidak sah ditolak dengan pesan Indonesia, bukan dikembalikan', () => {
    const slow = makeCompositionAnalysis({ bpm: 55, bars: 16 });
    try {
      service.generate(slow, { ...meta('ahli', 5), durationSec: slow.durationSec });
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(AppError);
      expect((e as AppError).code).toBe('analisis-gagal');
      expect((e as AppError).message).toMatch(/Chart Ahli tidak bisa dibuat/);
    }
  });

  it('menyediakan estimasi tempo dan validasi lewat layanan', () => {
    const taps = Array.from({ length: 8 }, (_, i) => 1 + i * 0.5);
    expect(service.estimateTempoFromTaps(taps).bpm).toBeCloseTo(120, 6);
  });
});

/** Bass hanya di ketukan, supaya kontur tidak terpotong penipisan. */
function makeBassOnlyAnalysisOnBeats(pitches: readonly number[]): SongAnalysis {
  const beat = 0.5;
  const offset = 1;
  const totalBeats = pitches.length + 4;
  const beats = Array.from({ length: totalBeats }, (_, k) => offset + k * beat);
  const events: MusicEvent[] = pitches.map((pitch, i) => ({
    t: offset + i * beat,
    dur: 0,
    layer: 'bass',
    strength: 0.9,
    pitch,
    band: 0,
  }));
  return {
    version: 1,
    durationSec: offset + totalBeats * beat + 1,
    tempo: [{ t: 0, bpm: 120 }],
    beats,
    downbeats: beats.filter((_, k) => k % 4 === 0),
    beatsPerBar: 4,
    sections: [{ t: 0, label: 'Bagian 1' }],
    events,
    energy: beats.map(() => 0.3),
    origin: 'komposisi',
    generator: 'komposisi@1',
  };
}

/** Analisis mirip keluaran T07: onset per pita dan nada bass, tanpa lapisan kick atau lead. */
function makeLocalAnalysis(): SongAnalysis {
  const source = makeCompositionAnalysis({ bpm: 110, bars: 40 });
  const bandOf: Record<string, 0 | 1 | 2 | 3> = { kick: 0, snare: 2, hat: 3, lead: 2 };
  const events: MusicEvent[] = source.events.map((e) =>
    e.layer === 'bass'
      ? e
      : { t: e.t, dur: 0, layer: 'onset', strength: e.strength, band: bandOf[e.layer] ?? 1 },
  );
  return { ...source, events, origin: 'analisis', generator: 'analisis@1' };
}
