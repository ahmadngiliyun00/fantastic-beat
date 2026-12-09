import { describe, expect, it } from 'vitest';
import { beatPosition, bpmAt, lowerIndex } from './time';

describe('lowerIndex', () => {
  it('mencari indeks terakhir yang <= t', () => {
    const xs = [0, 1, 2, 3];
    expect(lowerIndex(xs, -0.5)).toBe(-1);
    expect(lowerIndex(xs, 0)).toBe(0);
    expect(lowerIndex(xs, 2.5)).toBe(2);
    expect(lowerIndex(xs, 9)).toBe(3);
  });
});

describe('bpmAt dan beatPosition', () => {
  it('membaca tempo yang berlaku', () => {
    const tempo = [
      { t: 0, bpm: 120 },
      { t: 10, bpm: 90 },
    ];
    expect(bpmAt(tempo, 5)).toBe(120);
    expect(bpmAt(tempo, 12)).toBe(90);
  });

  it('menghitung fase di dalam ketukan', () => {
    const beats = [0, 0.5, 1, 1.5];
    expect(beatPosition(beats, 0.25)).toEqual({ index: 0, phase: 0.5 });
    expect(beatPosition(beats, 1.75).index).toBe(3);
    expect(beatPosition(beats, -1).index).toBe(-1);
  });
});
