import { describe, expect, it } from 'vitest';
import { holdDurations, trimHoldsBeforeSameLane, type HoldContext } from './holds';

// 120 BPM: satu ketukan 0,5 s, grid 1/8 tiap 0,25 s.
const beats = Array.from({ length: 40 }, (_, i) => i * 0.5);
const gridTimes = Array.from({ length: 80 }, (_, i) => i * 0.25);

function ctx(overrides: Partial<HoldContext> = {}): HoldContext {
  return {
    beats,
    gridTimes,
    sectionStarts: [0],
    endLimit: 20,
    holdMinBeats: 1,
    blockOtherLanes: false,
    ...overrides,
  };
}

describe('holdDurations', () => {
  it('peristiwa pendek tetap tap', () => {
    expect(holdDurations([{ t: 1, dur: 0.3 }], ctx())).toEqual([0]);
  });

  it('ujung hold dibulatkan turun ke titik grid', () => {
    expect(holdDurations([{ t: 1, dur: 1.1 }], ctx())).toEqual([1]);
  });

  it('hold tidak melewati awal bagian', () => {
    const d = holdDurations([{ t: 1, dur: 2 }], ctx({ sectionStarts: [0, 2] }));
    expect(d).toEqual([1]);
  });

  it('hold yang terpotong di bawah minimal menjadi tap', () => {
    const d = holdDurations([{ t: 1, dur: 2 }], ctx({ sectionStarts: [0, 1.25] }));
    expect(d).toEqual([0]);
  });

  it('di Mudah dan Sedang hold berhenti 1/4 ketukan sebelum nada berikutnya', () => {
    const d = holdDurations(
      [
        { t: 1, dur: 3 },
        { t: 3, dur: 0 },
      ],
      ctx({ blockOtherLanes: true }),
    );
    expect(d[0]).toBeCloseTo(1.875);
    expect(d[1]).toBe(0);
  });

  it('hold tidak melewati akhir lagu', () => {
    const d = holdDurations([{ t: 18, dur: 5 }], ctx({ endLimit: 19.6 }));
    expect(d[0]).toBeCloseTo(1.5);
  });
});

describe('trimHoldsBeforeSameLane', () => {
  it('memotong hold sebelum nada berikutnya di lajur yang sama', () => {
    const d = trimHoldsBeforeSameLane(
      [
        { t: 1, lane: 0, dur: 2 },
        { t: 1.5, lane: 1, dur: 0 },
        { t: 2.5, lane: 0, dur: 0 },
      ],
      beats,
      1,
    );
    expect(d[0]).toBeCloseTo(1.375);
    expect(d[1]).toBe(0);
  });

  it('mengubah hold menjadi tap bila sisa lebih pendek dari minimal', () => {
    const d = trimHoldsBeforeSameLane(
      [
        { t: 1, lane: 2, dur: 2 },
        { t: 1.5, lane: 2, dur: 0 },
      ],
      beats,
      1,
    );
    expect(d[0]).toBe(0);
  });
});
