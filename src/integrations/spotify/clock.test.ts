import { describe, expect, it } from 'vitest';
import { createRng } from '../../core';
import { createClockEstimator, createPollingClock, pollIntervalMs } from './clock';
import { fakeTimers } from './testing';

describe('jadwal polling', () => {
  it('250 ms selama 3 detik pertama lalu tiap 2 detik', () => {
    expect(pollIntervalMs(0)).toBe(250);
    expect(pollIntervalMs(2999)).toBe(250);
    expect(pollIntervalMs(3000)).toBe(2000);
    expect(pollIntervalMs(60_000)).toBe(2000);
  });
});

describe('estimator jam', () => {
  it('satu sampel: jangkar = posisi dikurangi titik tengah kirim dan terima', () => {
    const c = createClockEstimator();
    expect(c.anchorSec()).toBeNull();
    expect(c.addSample({ sendPerfMs: 1000, recvPerfMs: 1200, positionMs: 5000 })).toBe('diterima');
    expect(c.anchorSec()).toBeCloseTo(5 - 1.1, 9);
  });

  it('membuang sampel dengan waktu bolak-balik di atas 600 ms', () => {
    const c = createClockEstimator();
    expect(c.addSample({ sendPerfMs: 0, recvPerfMs: 601, positionMs: 1000 })).toBe('rtt');
    expect(c.anchorSec()).toBeNull();
    expect(c.addSample({ sendPerfMs: 0, recvPerfMs: 600, positionMs: 1000 })).toBe('diterima');
  });

  it('membuang lompatan di atas 500 ms dari jangkar', () => {
    const c = createClockEstimator();
    c.addSample({ sendPerfMs: 0, recvPerfMs: 100, positionMs: 1050 });
    expect(c.addSample({ sendPerfMs: 1000, recvPerfMs: 1100, positionMs: 2551 })).toBe('lompatan');
    expect(c.addSample({ sendPerfMs: 1000, recvPerfMs: 1100, positionMs: 2500 })).toBe('diterima');
  });

  it('jangkar adalah median 7 sampel terakhir', () => {
    const c = createClockEstimator();
    const offsetsMs = [0, 100, -100, 50, -50, 400, 20, 10, -10];
    for (const [i, off] of offsetsMs.entries()) {
      const mid = i * 1000;
      c.addSample({ sendPerfMs: mid - 50, recvPerfMs: mid + 50, positionMs: mid + off });
    }
    // Tujuh terakhir: -100, 50, -50, 400, 20, 10, -10, mediannya 10 ms.
    expect(c.sampleCount()).toBe(7);
    expect(c.anchorSec()).toBeCloseTo(0.01, 9);
  });

  it('tiga lompatan yang saling sepakat dianggap seek dan menjadi jangkar baru', () => {
    const c = createClockEstimator();
    c.addSample({ sendPerfMs: 0, recvPerfMs: 100, positionMs: 50 });
    for (let i = 1; i <= 2; i += 1) {
      expect(
        c.addSample({
          sendPerfMs: i * 250,
          recvPerfMs: i * 250 + 100,
          positionMs: i * 250 + 50 + 10_000,
        }),
      ).toBe('lompatan');
    }
    expect(c.addSample({ sendPerfMs: 750, recvPerfMs: 850, positionMs: 800 + 10_000 })).toBe(
      'diterima',
    );
    expect(c.anchorSec()).toBeCloseTo(10, 6);
  });

  it('latensi acak: galat jangkar kecil dan sampel lambat terbuang', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const rng = createRng(seed);
      const trueOffsetSec = 42.123;
      const c = createClockEstimator();
      let perf = 10_000;
      let rejected = 0;
      for (let i = 0; i < 40; i += 1) {
        perf += 250;
        // Latensi naik dan turun acak 20 sampai 260 ms, sesekali macet 700 ms.
        const up = 20 + rng.next() * 240 + (rng.chance(0.1) ? 700 : 0);
        const down = 20 + rng.next() * 240;
        const serverRead = perf + up;
        const positionMs = (serverRead / 1000 + trueOffsetSec) * 1000;
        const result = c.addSample({ sendPerfMs: perf, recvPerfMs: perf + up + down, positionMs });
        if (result !== 'diterima') rejected += 1;
      }
      const errMs = Math.abs(((c.anchorSec() ?? 0) - trueOffsetSec) * 1000);
      expect(errMs).toBeLessThan(80);
      expect(rejected).toBeGreaterThan(0);
    }
  });

  it('reset mengosongkan sampel', () => {
    const c = createClockEstimator();
    c.addSample({ sendPerfMs: 0, recvPerfMs: 10, positionMs: 10 });
    c.reset();
    expect(c.anchorSec()).toBeNull();
    expect(c.sampleCount()).toBe(0);
  });
});

describe('jam polling untuk pemutar Spotify', () => {
  it('memakai jangkar sementara dari fromSec lalu dikoreksi sampel', async () => {
    const t = fakeTimers();
    const trueOffsetSec = 12; // posisi lagu = perf/1000 + 12 setelah pemutaran berjalan
    let reads = 0;
    const clock = createPollingClock({
      ...t,
      audioOffsetMs: 0,
      readPosition: () => {
        reads += 1;
        return Promise.resolve({
          positionMs: (t.perfNow() / 1000 + trueOffsetSec) * 1000,
          playing: true,
        });
      },
    });
    clock.start(10);
    expect(clock.playing).toBe(true);
    expect(clock.now()).toBeCloseTo(10, 6);
    await t.advance(250);
    expect(clock.now()).toBeCloseTo(t.perfNow() / 1000 + trueOffsetSec, 3);
    await t.advance(2750);
    expect(reads).toBe(12);
    await t.advance(4000);
    expect(reads).toBe(14);
    clock.dispose();
    expect(t.pending()).toBe(0);
  });

  it('offset audio dan nudge memundurkan waktu-lagu', async () => {
    const t = fakeTimers();
    const clock = createPollingClock({
      ...t,
      audioOffsetMs: 30,
      readPosition: () => Promise.resolve({ positionMs: t.perfNow() + 5000, playing: true }),
    });
    clock.start(5);
    await t.advance(250);
    const base = t.perfNow() / 1000 + 5;
    expect(clock.toSongTime(t.perfNow())).toBeCloseTo(base - 0.03, 6);
    clock.nudge(20);
    clock.nudge(-5);
    expect(clock.toSongTime(t.perfNow())).toBeCloseTo(base - 0.03 - 0.015, 6);
    clock.dispose();
  });

  it('freeze menghentikan polling dan membekukan waktu', async () => {
    const t = fakeTimers();
    let reads = 0;
    const clock = createPollingClock({
      ...t,
      audioOffsetMs: 0,
      readPosition: () => {
        reads += 1;
        return Promise.resolve({ positionMs: t.perfNow() + 1000, playing: true });
      },
    });
    clock.start(1);
    await t.advance(500);
    clock.freeze();
    const frozen = clock.now();
    await t.advance(5000);
    expect(clock.playing).toBe(false);
    expect(clock.now()).toBe(frozen);
    expect(reads).toBe(2);
  });

  it('sampel saat pemutar jeda atau gagal dibaca diabaikan, jam tetap jalan', async () => {
    const t = fakeTimers();
    let mode: 'jeda' | 'gagal' = 'jeda';
    const clock = createPollingClock({
      ...t,
      audioOffsetMs: 0,
      readPosition: () =>
        mode === 'jeda'
          ? Promise.resolve({ positionMs: 0, playing: false })
          : Promise.reject(new Error('jaringan')),
    });
    clock.start(3);
    await t.advance(250);
    mode = 'gagal';
    await t.advance(250);
    expect(clock.now()).toBeCloseTo(3.5, 6);
    expect(clock.stats().samples).toBe(0);
    clock.dispose();
  });

  it('tidak memulai polling baru saat pembacaan sebelumnya belum selesai', async () => {
    const t = fakeTimers();
    let reads = 0;
    let release: (() => void) | null = null;
    const clock = createPollingClock({
      ...t,
      audioOffsetMs: 0,
      readPosition: () => {
        reads += 1;
        return new Promise((resolve) => {
          release = () => resolve({ positionMs: t.perfNow(), playing: true });
        });
      },
    });
    clock.start(0);
    await t.advance(1000);
    expect(reads).toBe(1);
    (release as (() => void) | null)?.();
    for (let k = 0; k < 5; k += 1) await Promise.resolve();
    await t.advance(250);
    expect(reads).toBe(2);
    clock.dispose();
  });
});
