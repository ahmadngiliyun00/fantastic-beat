import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import { tempoCurve, trackBeats, trimWeakBeats } from './beats';

describe('pelacakan ketukan pemrograman dinamis', () => {
  it('mengikuti denyut bergetar dan melompati denyut palsu di antaranya', () => {
    const frames = 2000;
    const env = new Float32Array(frames);
    const rng = createRng(3);
    const truth: number[] = [];
    for (let f = 30; f < frames - 10; f += 40) {
      const jittered = f + rng.int(-2, 2);
      truth.push(jittered);
      env[jittered] = 1;
    }
    // Denyut palsu di posisi acak, lebih lemah.
    for (let i = 0; i < 20; i++) env[rng.int(0, frames - 1)] = 0.3;
    const beats = trackBeats(env, 40);
    let matched = 0;
    for (const t of truth) if (beats.some((b) => Math.abs(b - t) <= 1)) matched++;
    expect(matched / truth.length).toBeGreaterThan(0.95);
    for (let i = 1; i < beats.length; i++) {
      const gap = (beats[i] as number) - (beats[i - 1] as number);
      expect(gap).toBeGreaterThan(20);
      expect(gap).toBeLessThan(80);
    }
  });

  it('ketukan urut naik dan kosong untuk amplop kosong', () => {
    expect(trackBeats(new Float32Array(0), 40)).toEqual([]);
    const beats = trackBeats(new Float32Array(500), 40);
    for (let i = 1; i < beats.length; i++) expect(beats[i]).toBeGreaterThan(beats[i - 1] as number);
  });

  it('trimWeakBeats membuang ketukan lemah di awal dan akhir saja', () => {
    // Median 0,575 sehingga ambang 30 persennya 0,1725.
    const beats = [0, 1, 2, 3, 4, 5, 6, 7];
    const strength = [0.1, 0.15, 1, 0.1, 1, 1, 1, 0.05];
    expect(trimWeakBeats(beats, strength)).toEqual([2, 3, 4, 5, 6]);
    expect(trimWeakBeats([], [])).toEqual([]);
  });

  it('tempoCurve memberi satu titik untuk tempo tetap', () => {
    const beats = Array.from({ length: 100 }, (_, i) => 1 + i * (60 / 128));
    const curve = tempoCurve(beats, 4);
    expect(curve).toHaveLength(1);
    expect(curve[0]?.t).toBe(0);
    expect(curve[0]?.bpm).toBeCloseTo(128, 3);
  });

  it('tempoCurve menambah titik saat tempo berubah lebih dari 2 persen', () => {
    const beats: number[] = [];
    let t = 0.5;
    for (let i = 0; i < 64; i++, t += 0.5) beats.push(t);
    for (let i = 0; i < 64; i++, t += 0.4) beats.push(t);
    const curve = tempoCurve(beats, 4);
    expect(curve.length).toBe(2);
    expect(curve[0]?.bpm).toBeCloseTo(120, 3);
    expect(curve[1]?.bpm).toBeCloseTo(150, 3);
    expect(curve[1]?.t).toBeCloseTo(beats[64] as number, 6);
  });

  it('tempoCurve dengan ketukan terlalu sedikit memakai cadangan', () => {
    expect(tempoCurve([1], 4, 100)).toEqual([{ t: 0, bpm: 100 }]);
  });
});
