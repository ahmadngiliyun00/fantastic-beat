import { describe, expect, it } from 'vitest';
import {
  SCHEDULE_MARGIN_SEC,
  audibleContextTime,
  contextToPerfMs,
  correctSongTime,
  latencyOf,
  planStart,
  readOutputStamp,
  rebaseAnchor,
  songTimeAt,
} from './clock';

describe('rencana mulai pemutar buffer (04 bagian 4)', () => {
  it('fromSec positif: mulai di ctx sekarang + margin dengan offset buffer fromSec', () => {
    const plan = planStart(10, 5, 1);
    expect(plan.when).toBeCloseTo(10 + SCHEDULE_MARGIN_SEC, 9);
    expect(plan.offset).toBe(5);
    expect(plan.anchor).toEqual({ fromSec: 5, ctxStart: 10 + SCHEDULE_MARGIN_SEC, rate: 1 });
  });

  it('fromSec negatif: buffer mulai setelah lead-in hening dari offset 0', () => {
    const plan = planStart(2, -3, 1);
    expect(plan.when).toBeCloseTo(2 + SCHEDULE_MARGIN_SEC + 3, 9);
    expect(plan.offset).toBe(0);
  });

  it('lead-in pada kecepatan 0,75 memanjang agar waktu-lagu 0 tepat saat buffer mulai', () => {
    const plan = planStart(0, -3, 0.75);
    expect(songTimeAt(plan.anchor, plan.when)).toBeCloseTo(0, 9);
    expect(plan.when).toBeCloseTo(SCHEDULE_MARGIN_SEC + 4, 9);
  });
});

describe('waktu-lagu dari waktu konteks', () => {
  it('waktuLagu(ctxT) = fromSec + (ctxT - ctxMulai) * rate', () => {
    const anchor = { fromSec: -3, ctxStart: 1.12, rate: 1 };
    expect(songTimeAt(anchor, 1.12)).toBeCloseTo(-3, 9);
    expect(songTimeAt(anchor, 4.12)).toBeCloseTo(0, 9);
    expect(songTimeAt({ ...anchor, rate: 0.75 }, 5.12)).toBeCloseTo(0, 9);
  });

  it('rebase saat mengganti kecepatan menjaga waktu-lagu tetap kontinu', () => {
    const anchor = { fromSec: 10, ctxStart: 2, rate: 1 };
    const rebased = rebaseAnchor(anchor, 6, 0.75);
    expect(songTimeAt(rebased, 6)).toBeCloseTo(14, 9);
    expect(songTimeAt(rebased, 10)).toBeCloseTo(17, 9);
  });

  it('offset audio dan nudge positif memundurkan waktu-lagu', () => {
    expect(correctSongTime(10, 40, 0)).toBeCloseTo(9.96, 9);
    expect(correctSongTime(10, 0, 20)).toBeCloseTo(9.98, 9);
    expect(correctSongTime(10, -30, 10)).toBeCloseTo(10.02, 9);
  });
});

describe('cap waktu keluaran dengan jam palsu', () => {
  it('ctxTerdengar(perfMs) = contextTime + (perfMs - performanceTime) / 1000', () => {
    const stamp = { contextTime: 5, performanceTime: 20_000 };
    expect(audibleContextTime(stamp, 20_500)).toBeCloseTo(5.5, 9);
    expect(contextToPerfMs(stamp, 5.5)).toBeCloseTo(20_500, 6);
  });

  it('memakai getOutputTimestamp bila tersedia dan masuk akal', () => {
    const ctx = {
      currentTime: 3.2,
      outputLatency: 0.05,
      baseLatency: 0.01,
      getOutputTimestamp: () => ({ contextTime: 3.15, performanceTime: 9_000 }),
    };
    expect(readOutputStamp(ctx, 9_010)).toEqual({ contextTime: 3.15, performanceTime: 9_000 });
  });

  it('fallback ke currentTime - outputLatency yang dipasangkan dengan perfNow', () => {
    const ctx = { currentTime: 3.2, outputLatency: 0.05, baseLatency: 0.01 };
    const stamp = readOutputStamp(ctx, 9_010);
    expect(stamp.contextTime).toBeCloseTo(3.15, 9);
    expect(stamp.performanceTime).toBe(9_010);
  });

  it('fallback ke baseLatency bila outputLatency tidak ada atau 0', () => {
    expect(latencyOf({ currentTime: 0, outputLatency: 0, baseLatency: 0.02 })).toBe(0.02);
    expect(latencyOf({ currentTime: 0, baseLatency: 0.03 })).toBe(0.03);
    expect(latencyOf({ currentTime: 0 })).toBe(0);
    expect(latencyOf({ currentTime: 0, outputLatency: Number.NaN })).toBe(0);
  });

  it('cap kosong (performanceTime 0) atau basi memakai fallback', () => {
    const empty = {
      currentTime: 1,
      baseLatency: 0.01,
      getOutputTimestamp: () => ({ contextTime: 0, performanceTime: 0 }),
    };
    expect(readOutputStamp(empty, 500)).toEqual({ contextTime: 0.99, performanceTime: 500 });
    const stale = {
      currentTime: 10,
      baseLatency: 0,
      getOutputTimestamp: () => ({ contextTime: 2, performanceTime: 100 }),
    };
    expect(readOutputStamp(stale, 900).contextTime).toBe(10);
  });

  it('timestamp input lama tetap dipetakan ke waktu terdengar yang benar', () => {
    // Pemain menekan 30 ms sebelum frame membaca jam: hasilnya harus 30 ms lebih awal.
    const stamp = { contextTime: 4, performanceTime: 1_000 };
    const anchor = { fromSec: 0, ctxStart: 1, rate: 1 };
    const pressed = songTimeAt(anchor, audibleContextTime(stamp, 970));
    const frame = songTimeAt(anchor, audibleContextTime(stamp, 1_000));
    expect(frame - pressed).toBeCloseTo(0.03, 9);
    expect(frame).toBeCloseTo(3, 9);
  });
});
