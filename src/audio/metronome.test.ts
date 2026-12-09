import { describe, expect, it } from 'vitest';
import { createMetronomeCore, type MetronomeDeps } from './metronome';

function fakeDeps(latency = 0.05) {
  const clock = { ctx: 2, perf: 10_000 };
  const scheduled: Array<{ when: number; accent: boolean }> = [];
  let timer: (() => void) | null = null;
  let cleared = 0;
  const deps: MetronomeDeps = {
    currentTime: () => clock.ctx,
    perfNow: () => clock.perf,
    // Cap keluaran palsu: yang terdengar tertinggal sebesar latensi.
    stamp: () => ({ contextTime: clock.ctx - latency, performanceTime: clock.perf }),
    click: (when, accent) => scheduled.push({ when, accent }),
    setTimer: (cb) => {
      timer = cb;
      return 1;
    },
    clearTimer: () => {
      timer = null;
      cleared++;
    },
  };
  const advance = (sec: number, stepSec = 0.025) => {
    for (let s = 0; s < sec - 1e-9; s += stepSec) {
      clock.ctx += stepSec;
      clock.perf += stepSec * 1000;
      timer?.();
    }
  };
  return { deps, clock, scheduled, advance, cleared: () => cleared, hasTimer: () => timer };
}

describe('metronom kalibrasi', () => {
  it('menjadwalkan klik tiap 60/bpm detik dengan aksen tiap 4 ketukan', () => {
    const f = fakeDeps();
    const m = createMetronomeCore(f.deps);
    m.start(120);
    f.advance(3);
    const times = f.scheduled.map((c) => c.when);
    expect(times.length).toBeGreaterThanOrEqual(6);
    for (let i = 1; i < times.length; i++) {
      expect(times[i]! - times[i - 1]!).toBeCloseTo(0.5, 9);
    }
    expect(f.scheduled.map((c) => c.accent).slice(0, 5)).toEqual([true, false, false, false, true]);
  });

  it('waktu klik dalam domain performance.now() sudah termasuk latensi keluaran', () => {
    const f = fakeDeps(0.05);
    const m = createMetronomeCore(f.deps);
    const ctxAtStart = f.clock.ctx;
    const perfAtStart = f.clock.perf;
    m.start(120);
    f.advance(2);
    const first = f.scheduled[0]!.when;
    const clicks = m.clickTimesPerfMs();
    expect(clicks.length).toBeGreaterThan(2);
    // Klik dijadwalkan di ctx `first`, terdengar 50 ms kemudian.
    expect(clicks[0]).toBeCloseTo(perfAtStart + (first - ctxAtStart + 0.05) * 1000, 6);
    expect(clicks[1]! - clicks[0]!).toBeCloseTo(500, 6);
  });

  it('klik yang belum terdengar tidak dilaporkan', () => {
    const f = fakeDeps();
    const m = createMetronomeCore(f.deps);
    m.start(60);
    expect(m.clickTimesPerfMs()).toEqual([]);
    f.advance(0.3);
    for (const t of m.clickTimesPerfMs()) expect(t).toBeLessThanOrEqual(f.clock.perf);
  });

  it('stop menghentikan penjadwalan, start ulang mengosongkan riwayat', () => {
    const f = fakeDeps();
    const m = createMetronomeCore(f.deps);
    m.start(100);
    f.advance(2);
    m.stop();
    expect(f.cleared()).toBe(1);
    expect(f.hasTimer()).toBeNull();
    const count = f.scheduled.length;
    f.advance(2);
    expect(f.scheduled.length).toBe(count);
    expect(m.clickTimesPerfMs().length).toBeGreaterThan(0);
    m.start(100);
    expect(m.clickTimesPerfMs()).toEqual([]);
  });

  it('bpm tidak wajar dipotong ke 30 sampai 300', () => {
    const f = fakeDeps();
    const m = createMetronomeCore(f.deps);
    m.start(1000);
    f.advance(1);
    const times = f.scheduled.map((c) => c.when);
    expect(times[1]! - times[0]!).toBeCloseTo(0.2, 9);
  });
});
