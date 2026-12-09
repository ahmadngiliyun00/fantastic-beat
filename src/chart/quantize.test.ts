import { describe, expect, it } from 'vitest';
import { beatIntervalAt, buildGrid, snapToGrid } from './quantize';

const beats = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5];
const downbeats = [1, 3];

describe('beatIntervalAt', () => {
  it('memakai selang ketukan setempat', () => {
    expect(beatIntervalAt([0, 0.5, 1.5], 0.2)).toBeCloseTo(0.5);
    expect(beatIntervalAt([0, 0.5, 1.5], 0.7)).toBeCloseTo(1);
  });

  it('memakai selang terdekat di luar rentang ketukan', () => {
    expect(beatIntervalAt(beats, 0)).toBeCloseTo(0.5);
    expect(beatIntervalAt(beats, 10)).toBeCloseTo(0.5);
  });

  it('jatuh ke 120 BPM bila ketukan kurang dari dua', () => {
    expect(beatIntervalAt([], 1)).toBe(0.5);
    expect(beatIntervalAt([2], 1)).toBe(0.5);
  });
});

describe('buildGrid', () => {
  it('grid 1 ketukan menandai downbeat dan ketukan', () => {
    const grid = buildGrid(beats, downbeats, 1, 5);
    expect(grid.map((g) => g.t)).toEqual(beats);
    expect(grid[0]?.level).toBe('downbeat');
    expect(grid[1]?.level).toBe('beat');
    expect(grid[4]?.level).toBe('downbeat');
  });

  it('grid 1/16 memberi level setengah dan seperempat', () => {
    const grid = buildGrid(beats, downbeats, 4, 5);
    expect(grid.slice(0, 5).map((g) => g.level)).toEqual([
      'downbeat',
      'quarter',
      'half',
      'quarter',
      'beat',
    ]);
    expect(grid[1]?.t).toBeCloseTo(1.125);
    expect(grid[1]?.step).toBeCloseTo(0.125);
  });

  it('ketukan terakhir dibagi memakai selang sebelumnya dan berhenti sebelum akhir lagu', () => {
    const grid = buildGrid(beats, downbeats, 2, 4.8);
    const last = grid[grid.length - 1];
    expect(last?.t).toBeCloseTo(4.75);
    expect(grid.every((g) => g.t < 4.8)).toBe(true);
  });

  it('grid melentur mengikuti perubahan tempo', () => {
    const grid = buildGrid([0, 0.5, 1.5, 2.5], [0], 2, 3);
    expect(grid.map((g) => g.t)).toEqual([0, 0.25, 0.5, 1, 1.5, 2, 2.5]);
  });
});

describe('snapToGrid', () => {
  const grid = buildGrid(beats, downbeats, 2, 5);
  const times = grid.map((g) => g.t);

  it('menempel ke titik terdekat bila jaraknya paling jauh 1/4 langkah', () => {
    expect(snapToGrid(grid, times, 1.3)).toBe(times.indexOf(1.25));
    expect(snapToGrid(grid, times, 1.04)).toBe(0);
  });

  it('menolak peristiwa yang terlalu jauh dari grid', () => {
    expect(snapToGrid(grid, times, 1.125)).toBe(-1);
    expect(snapToGrid(grid, times, 0.5)).toBe(-1);
  });
});
