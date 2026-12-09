import { describe, expect, it } from 'vitest';
import { AppError } from '../core/errors';
import type { ChartNote, NoteStatus, SessionSnapshot, SessionState } from '../core/types';
import { copySnapshot, createSnapshot, validateSnapshot } from './checkpoint';

function makeState(): SessionState {
  return {
    score: 1234,
    combo: 12,
    maxCombo: 20,
    multiplier: 2,
    multiplierProgress: 0.2,
    energy: 33.5,
    life: 70,
    counts: { sempurna: 10, bagus: 5, oke: 2, meleset: 1 },
    accuracy: 0.9,
    skillActive: null,
    skillActiveUntil: null,
    shieldCharges: 0,
    failed: false,
    finished: false,
    judgedCount: 18,
    totalNotes: 4,
    lanesHeld: [true, false, false, false],
    t: 9.9,
  };
}

const notes: ChartNote[] = [
  { id: 0, t: 1, lane: 0, dur: 0 },
  { id: 1, t: 9, lane: 1, dur: 2 },
  { id: 2, t: 9.95, lane: 2, dur: 0 },
  { id: 3, t: 10, lane: 3, dur: 0 },
];

describe('createSnapshot', () => {
  it('menyalin keadaan tanpa lanesHeld dan memakai waktu snapshot', () => {
    const state = makeState();
    const statuses: NoteStatus[] = ['kena', 'meleset', 'kena', 'menunggu'];
    const s = createSnapshot({ t: 10, state, notes, statuses, assisted: false });
    expect(s.version).toBe(1);
    expect(s.t).toBe(10);
    expect(s.assisted).toBe(false);
    expect('lanesHeld' in s.state).toBe(false);
    expect(s.state.t).toBe(10);
    expect(s.state.score).toBe(1234);
    expect(s.noteStatuses).toEqual(statuses);
  });

  it('menyalin dalam sehingga perubahan sesi tidak bocor ke snapshot', () => {
    const state = makeState();
    const statuses: NoteStatus[] = ['kena', 'kena', 'kena', 'menunggu'];
    const s = createSnapshot({ t: 10, state, notes, statuses, assisted: true });
    state.counts.sempurna = 99;
    statuses[3] = 'kena';
    expect(s.state.counts.sempurna).toBe(10);
    expect(s.noteStatuses[3]).toBe('menunggu');
    expect(s.assisted).toBe(true);
  });

  it('menganggap hold yang ditahan dan nada menunggu sebelum t sudah selesai', () => {
    const statuses: NoteStatus[] = ['menunggu', 'ditahan', 'menunggu', 'menunggu'];
    const s = createSnapshot({ t: 10, state: makeState(), notes, statuses, assisted: false });
    expect(s.noteStatuses).toEqual(['selesai', 'selesai', 'selesai', 'menunggu']);
  });
});

describe('copySnapshot', () => {
  it('menghasilkan salinan yang terpisah', () => {
    const s = createSnapshot({
      t: 10,
      state: makeState(),
      notes,
      statuses: ['kena', 'kena', 'kena', 'menunggu'],
      assisted: false,
    });
    const c = copySnapshot(s);
    expect(c).toEqual(s);
    c.state.counts.bagus = 0;
    c.noteStatuses[0] = 'meleset';
    expect(s.state.counts.bagus).toBe(5);
    expect(s.noteStatuses[0]).toBe('kena');
  });
});

describe('validateSnapshot', () => {
  const good = (): SessionSnapshot =>
    createSnapshot({
      t: 10,
      state: makeState(),
      notes,
      statuses: ['kena', 'kena', 'kena', 'menunggu'],
      assisted: false,
    });

  it('menerima snapshot yang cocok', () => {
    expect(() => validateSnapshot(good(), 4)).not.toThrow();
  });

  it('menolak snapshot yang tidak cocok dengan AppError berbahasa Indonesia', () => {
    const wrongCount = good();
    expect(() => validateSnapshot(wrongCount, 5)).toThrow(AppError);

    const wrongVersion = { ...good(), version: 2 } as unknown as SessionSnapshot;
    expect(() => validateSnapshot(wrongVersion, 4)).toThrow(/simpanan/i);

    const badStatus = good();
    (badStatus.noteStatuses as string[])[0] = 'aneh';
    expect(() => validateSnapshot(badStatus, 4)).toThrow(AppError);

    const badTime = { ...good(), t: Number.NaN };
    expect(() => validateSnapshot(badTime, 4)).toThrow(AppError);

    expect(() => validateSnapshot(null as unknown as SessionSnapshot, 4)).toThrow(AppError);
  });
});
