import { describe, expect, it } from 'vitest';
import { createRng } from '../core/rng';
import { mapLanes, type LaneContext, type LanePoint } from './laneMapper';

// Contoh bertahap 06-PIPELINE-BEATMAP bagian 6.3: garis bass dua birama pada 104 BPM.
const BEAT = 60 / 104;
const beats = Array.from({ length: 12 }, (_, i) => i * BEAT);
const EXAMPLE: ReadonlyArray<[number, number]> = [
  [1, 40],
  [1.5, 40],
  [2, 43],
  [3, 45],
  [3.5, 47],
  [4, 45],
  [4.5, 43],
  [5, 40],
  [6, 52],
  [6.5, 50],
  [7, 47],
  [8, 43],
  [8.5, 45],
];

function bassPoint(beatNumber: number, pitch: number): LanePoint {
  return {
    t: (beatNumber - 1) * BEAT,
    contour: { key: 'bass', pitch },
    band: 0,
    chordSize: 1,
  };
}

function ctx(lanes: number, jackGapSec: number, seed = 1): LaneContext {
  return {
    lanes,
    jackGapSec,
    beats,
    sectionStarts: [0],
    pitchRange: { bass: { low: 36, high: 52 } },
    rng: createRng(seed),
  };
}

describe('mapLanes: contoh 6.3', () => {
  it('Sedang 4 lajur menghasilkan lajur persis seperti dokumen', () => {
    const points = EXAMPLE.map(([b, p]) => bassPoint(b, p));
    const lanes = mapLanes(points, ctx(4, 0.25));
    expect(lanes.map((l) => l[0])).toEqual([0, 0, 1, 2, 3, 2, 1, 0, 3, 2, 1, 0, 1]);
  });

  it('Mudah 3 lajur hanya dengan nada di ketukan', () => {
    const onBeat = EXAMPLE.filter(([b]) => Number.isInteger(b));
    const lanes = mapLanes(
      onBeat.map(([b, p]) => bassPoint(b, p)),
      ctx(3, 0.4375),
    );
    expect(lanes.map((l) => l[0])).toEqual([0, 1, 2, 2, 0, 2, 1, 0]);
  });

  it('isian Sulit yang terlalu rapat dipindah berlawanan arah nada berikutnya', () => {
    const withFill = [...EXAMPLE.slice(0, 4), [3.25, 45] as [number, number], ...EXAMPLE.slice(4)];
    const lanes = mapLanes(
      withFill.map(([b, p]) => bassPoint(b, p)),
      ctx(4, 0.15),
    );
    // Nada 4 di lajur 2, isian dipindah ke lajur 1, B2 tetap dari lajur asal ke lajur 3.
    expect(lanes.slice(3, 6).map((l) => l[0])).toEqual([2, 1, 3]);
  });
});

describe('mapLanes: aturan umum', () => {
  it('garis naik bergerak ke kanan dan garis turun ke kiri', () => {
    const up = [40, 42, 44, 46].map((p, i) => bassPoint(1 + i, p));
    const down = [46, 44, 42, 40].map((p, i) => bassPoint(1 + i, p));
    const laneUp = mapLanes(up, ctx(4, 0.25)).map((l) => l[0] as number);
    const laneDown = mapLanes(down, ctx(4, 0.25)).map((l) => l[0] as number);
    for (let i = 1; i < 4; i++) {
      expect(laneUp[i]).toBeGreaterThan(laneUp[i - 1] as number);
      expect(laneDown[i]).toBeLessThan(laneDown[i - 1] as number);
    }
  });

  it('nada sama tetap di lajurnya bila tidak terlalu rapat', () => {
    const same = [45, 45, 45].map((p, i) => bassPoint(1 + i, p));
    const lanes = mapLanes(same, ctx(4, 0.25)).map((l) => l[0]);
    expect(new Set(lanes).size).toBe(1);
  });

  it('awal frasa mengikuti register: rendah di kiri, tinggi di kanan', () => {
    expect(mapLanes([bassPoint(1, 36)], ctx(4, 0.25))[0]).toEqual([0]);
    expect(mapLanes([bassPoint(1, 52)], ctx(4, 0.25))[0]).toEqual([3]);
  });

  it('nada tanpa pitch memakai pita dan tetap di lajur tersedia', () => {
    const points: LanePoint[] = Array.from({ length: 64 }, (_, i) => ({
      t: i * 0.25,
      band: (i % 4) as 0 | 1 | 2 | 3,
      chordSize: 1,
    }));
    const lanes = mapLanes(points, ctx(3, 0.1));
    for (const l of lanes) {
      expect(l.length).toBe(1);
      expect(l[0]).toBeGreaterThanOrEqual(0);
      expect(l[0]).toBeLessThanOrEqual(2);
    }
    const bandZero = lanes.filter((_, i) => i % 4 === 0).map((l) => l[0] as number);
    const bandThree = lanes.filter((_, i) => i % 4 === 3).map((l) => l[0] as number);
    const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    expect(mean(bandZero)).toBeLessThan(mean(bandThree));
  });

  it('nada tanpa pitch deterministik untuk benih yang sama', () => {
    const points: LanePoint[] = Array.from({ length: 40 }, (_, i) => ({
      t: i * 0.3,
      band: 1,
      chordSize: 1,
    }));
    expect(mapLanes(points, ctx(5, 0.1, 9))).toEqual(mapLanes(points, ctx(5, 0.1, 9)));
  });

  it('tiga nada tanpa pitch beruntun di lajur sama memaksa pindah lajur', () => {
    const points: LanePoint[] = Array.from({ length: 30 }, (_, i) => ({
      t: i * 0.5,
      band: 0,
      chordSize: 1,
    }));
    const lanes = mapLanes(points, ctx(4, 0.1, 3)).map((l) => l[0]);
    for (let i = 3; i < lanes.length; i++) {
      const run = lanes.slice(i - 3, i + 1);
      expect(new Set(run).size).toBeGreaterThan(1);
    }
  });

  it('nada di lajur sama tidak pernah lebih rapat dari batas jack', () => {
    const points: LanePoint[] = Array.from({ length: 50 }, (_, i) => ({
      t: i * 0.1,
      contour: { key: 'bass', pitch: 40 },
      band: 0,
      chordSize: 1,
    }));
    const lanes = mapLanes(points, ctx(4, 0.25));
    const last = new Map<number, number>();
    lanes.forEach((l, i) => {
      for (const lane of l) {
        const t = points[i]?.t as number;
        const prev = last.get(lane);
        if (prev !== undefined) expect(t - prev).toBeGreaterThanOrEqual(0.25 - 1e-9);
        last.set(lane, t);
      }
    });
    expect(lanes.some((l) => l.length === 0)).toBe(true);
  });

  it('akor menempati lajur bersebelahan tanpa duplikat', () => {
    const points: LanePoint[] = [
      { t: 0, contour: { key: 'bass', pitch: 36 }, band: 0, chordSize: 2 },
      { t: 1, contour: { key: 'bass', pitch: 52 }, band: 0, chordSize: 3 },
      { t: 2, band: 2, chordSize: 3 },
    ];
    const lanes = mapLanes(points, ctx(5, 0.1));
    expect(lanes[0]).toEqual([0, 1]);
    expect(lanes[1]).toHaveLength(3);
    for (const l of lanes) {
      expect(new Set(l).size).toBe(l.length);
      const sorted = [...l].sort((a, b) => a - b);
      expect((sorted[sorted.length - 1] as number) - (sorted[0] as number)).toBe(l.length - 1);
    }
  });

  it('akor dengan nada dasar sama di satu bagian memakai lajur yang sama', () => {
    const chord = (t: number, pitch: number): LanePoint => ({
      t,
      contour: { key: 'chord', pitch },
      band: 1,
      chordSize: 1,
    });
    const points = [chord(0, 48), chord(1, 53), chord(2, 55), chord(3, 48), chord(4, 53)];
    const lanes = mapLanes(points, {
      ...ctx(5, 0.1),
      pitchRange: { chord: { low: 45, high: 60 } },
    }).map((l) => l[0]);
    expect(lanes[3]).toBe(lanes[0]);
    expect(lanes[4]).toBe(lanes[1]);
  });
});
