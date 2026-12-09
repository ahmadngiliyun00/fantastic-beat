import { describe, expect, it } from 'vitest';
import { AppError } from '../core/errors';
import type {
  ActiveSkillSpec,
  Chart,
  ChartNote,
  Difficulty,
  LaneCount,
  Section,
  SessionConfig,
  SessionEvent,
  SessionModifiers,
  Tolerance,
} from '../core/types';
import type { GameSession } from '../core/services';
import { createGameSession } from './session';

type NoteSpec = [t: number, lane: number, dur?: number];

const BASE_MODS: SessionModifiers = {
  windowBonusMs: 0,
  scoreMultiplier: 1,
  energyGainMultiplier: 1,
  multiplierStep: 10,
  holdScoreMultiplier: 1,
  missLifeDrainMultiplier: 1,
  skill: { kind: 'gema-ganda', durationSec: 10, magnitude: 2 },
};

const SKILLS: Record<ActiveSkillSpec['kind'], ActiveSkillSpec> = {
  'gravitasi-nol': { kind: 'gravitasi-nol', durationSec: 8, magnitude: 1.4 },
  'perisai-kilat': { kind: 'perisai-kilat', durationSec: 12, magnitude: 6 },
  'gema-ganda': { kind: 'gema-ganda', durationSec: 10, magnitude: 2 },
  pemulihan: { kind: 'pemulihan', durationSec: 10, magnitude: 40 },
};

interface MakeOptions {
  tolerance?: Tolerance;
  noFail?: boolean;
  tutorial?: boolean;
  mods?: Partial<SessionModifiers>;
  difficulty?: Difficulty;
  laneCount?: LaneCount;
  sections?: Section[];
}

function makeChart(specs: NoteSpec[], opts: MakeOptions = {}): Chart {
  const notes: ChartNote[] = specs.map(([t, lane, dur], id) => ({ id, t, lane, dur: dur ?? 0 }));
  return {
    meta: {
      songId: 'bawaan:uji',
      title: 'Uji',
      artist: 'Fantastic Beat',
      durationSec: 60,
      difficulty: opts.difficulty ?? 'sulit',
      laneCount: opts.laneCount ?? 4,
      origin: 'komposisi',
      seed: 1,
    },
    notes,
    sections: opts.sections ?? [],
    beats: [],
    downbeats: [],
    energy: [],
  };
}

function makeSession(
  specs: NoteSpec[],
  opts: MakeOptions = {},
): {
  session: GameSession;
  events: SessionEvent[];
} {
  const config: SessionConfig = {
    chart: makeChart(specs, opts),
    tolerance: opts.tolerance ?? 'normal',
    noFail: opts.noFail ?? false,
    modifiers: { ...BASE_MODS, ...opts.mods },
    tutorial: opts.tutorial,
  };
  const session = createGameSession(config);
  const events: SessionEvent[] = [];
  session.on((e) => events.push(e));
  return { session, events };
}

/** Deretan tap berjarak 0,5 detik yang berputar di empat lajur. */
function streak(count: number, start = 1, spacing = 0.5): NoteSpec[] {
  return Array.from({ length: count }, (_, i): NoteSpec => [start + i * spacing, i % 4]);
}

function hitAll(session: GameSession, specs: NoteSpec[], from = 0, to = specs.length): void {
  for (let i = from; i < to; i++) {
    const spec = specs[i] as NoteSpec;
    session.press(spec[1], spec[0]);
    session.release(spec[1], spec[0] + 0.01);
  }
}

function ofType<T extends SessionEvent['type']>(
  events: SessionEvent[],
  type: T,
): Extract<SessionEvent, { type: T }>[] {
  return events.filter((e): e is Extract<SessionEvent, { type: T }> => e.type === type);
}

describe('keadaan awal', () => {
  it('mulai dengan Daya Panggung 60, energi 0, akurasi 1', () => {
    const { session } = makeSession(streak(3), { laneCount: 5 });
    expect(session.state).toMatchObject({
      score: 0,
      combo: 0,
      maxCombo: 0,
      multiplier: 1,
      multiplierProgress: 0,
      energy: 0,
      life: 60,
      accuracy: 1,
      skillActive: null,
      skillActiveUntil: null,
      shieldCharges: 0,
      failed: false,
      finished: false,
      judgedCount: 0,
      totalNotes: 3,
    });
    expect(session.state.lanesHeld).toEqual([false, false, false, false, false]);
    expect(session.noteStatus(0)).toBe('menunggu');
    expect(session.config.tolerance).toBe('normal');
  });
});

describe('jendela penilaian di tiga toleransi', () => {
  const cases: Array<[Tolerance, number, number, number, number]> = [
    ['ketat', 35, 70, 105, 140],
    ['normal', 50, 90, 130, 170],
    ['santai', 70, 120, 170, 210],
  ];

  for (const [tolerance, s, b, o, m] of cases) {
    const judgeAt = (offsetMs: number) => {
      const { session } = makeSession([[2, 0]], { tolerance });
      const j = session.press(0, 2 + offsetMs / 1000);
      return { j, session };
    };

    it(`${tolerance}: sempurna, bagus, oke di batas masing-masing`, () => {
      expect(judgeAt(0).j?.kind).toBe('sempurna');
      expect(judgeAt(s).j?.kind).toBe('sempurna');
      expect(judgeAt(-s).j?.kind).toBe('sempurna');
      expect(judgeAt(s + 1).j?.kind).toBe('bagus');
      expect(judgeAt(-b).j?.kind).toBe('bagus');
      expect(judgeAt(b).j?.kind).toBe('bagus');
      expect(judgeAt(b + 1).j?.kind).toBe('oke');
      expect(judgeAt(o).j?.kind).toBe('oke');
      expect(judgeAt(-o).j?.kind).toBe('oke');
    });

    it(`${tolerance}: tekan terlalu cepat di dalam batas meleset menghabiskan nada`, () => {
      const early = judgeAt(-(o + 1));
      expect(early.j?.kind).toBe('meleset');
      expect(early.j?.deltaMs).toBe(-(o + 1));
      expect(early.session.noteStatus(0)).toBe('meleset');
      const edge = judgeAt(-m);
      expect(edge.j?.kind).toBe('meleset');
    });

    it(`${tolerance}: tekan lebih cepat dari batas meleset diabaikan`, () => {
      const r = judgeAt(-(m + 1));
      expect(r.j).toBeNull();
      expect(r.session.noteStatus(0)).toBe('menunggu');
      expect(r.session.state.life).toBe(60);
    });

    it(`${tolerance}: nada yang lewat lebih dari jendela oke menjadi meleset`, () => {
      const { session, events } = makeSession([[2, 0]], { tolerance });
      session.update(2 + o / 1000);
      expect(session.noteStatus(0)).toBe('menunggu');
      session.update(2 + (o + 1) / 1000);
      expect(session.noteStatus(0)).toBe('meleset');
      const j = ofType(events, 'judgement')[0]?.judgement;
      expect(j?.kind).toBe('meleset');
      expect(Number.isNaN(j?.deltaMs)).toBe(true);
    });
  }

  it('windowBonusMs melebarkan semua jendela', () => {
    const { session } = makeSession(
      [
        [2, 0],
        [4, 0],
      ],
      { mods: { windowBonusMs: 10 } },
    );
    expect(session.press(0, 2.06)?.kind).toBe('sempurna');
    expect(session.press(0, 4 - 0.18)?.kind).toBe('meleset');
  });

  it('penilaian memuat lajur, id, selisih, dan waktu', () => {
    const { session } = makeSession([[2, 3]]);
    expect(session.press(3, 1.98)).toEqual({
      kind: 'sempurna',
      noteId: 0,
      lane: 3,
      deltaMs: -20,
      t: 1.98,
    });
  });
});

describe('press tanpa nada dan pilihan nada', () => {
  it('tekan tanpa nada menghasilkan null tanpa penalti', () => {
    const { session, events } = makeSession([[5, 0]]);
    session.update(1);
    expect(session.press(1, 5)).toBeNull();
    expect(session.press(0, 1)).toBeNull();
    expect(session.state.combo).toBe(0);
    expect(session.state.life).toBe(60);
    expect(session.state.lanesHeld[1]).toBe(true);
    expect(ofType(events, 'judgement')).toHaveLength(0);
  });

  it('mengabaikan lajur di luar jangkauan dan waktu tidak sah', () => {
    const { session } = makeSession([[1, 0]]);
    expect(session.press(-1, 1)).toBeNull();
    expect(session.press(4, 1)).toBeNull();
    expect(session.press(0, Number.NaN)).toBeNull();
    session.release(9, 1);
    expect(session.noteStatus(0)).toBe('menunggu');
  });

  it('menilai nada menunggu paling awal di lajur bila dua nada berdekatan', () => {
    const { session } = makeSession([
      [2, 0],
      [2.1, 0],
    ]);
    const first = session.press(0, 2.08);
    expect(first?.noteId).toBe(0);
    expect(first?.kind).toBe('bagus');
    const second = session.press(0, 2.1);
    expect(second?.noteId).toBe(1);
    expect(second?.kind).toBe('sempurna');
  });

  it('tekan yang lambat menandai nada terlewat lebih dulu lalu mencari nada berikutnya', () => {
    const { session, events } = makeSession([
      [2, 0],
      [2.2, 0],
    ]);
    const j = session.press(0, 2.19);
    expect(session.noteStatus(0)).toBe('meleset');
    expect(j?.noteId).toBe(1);
    expect(ofType(events, 'judgement').map((e) => e.judgement.kind)).toEqual([
      'meleset',
      'sempurna',
    ]);
  });

  it('akor: tiap nada di lajur berbeda dinilai sendiri', () => {
    const { session } = makeSession([
      [2, 0],
      [2, 1],
      [2, 2],
    ]);
    expect(session.press(0, 2)?.kind).toBe('sempurna');
    expect(session.press(1, 2.06)?.kind).toBe('bagus');
    expect(session.press(2, 1.9)?.kind).toBe('oke');
    expect(session.state.combo).toBe(3);
    expect(session.state.counts).toEqual({ sempurna: 1, bagus: 1, oke: 1, meleset: 0 });
  });

  it('nada tap yang kena berstatus kena', () => {
    const { session } = makeSession([[2, 0]]);
    session.press(0, 2);
    expect(session.noteStatus(0)).toBe('kena');
    expect(session.noteStatus(99)).toBe('selesai');
  });
});

describe('skor, combo, dan pengali', () => {
  it('poin dasar 100, 70, 40, 0 pada pengali x1', () => {
    const specs: NoteSpec[] = [
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
    ];
    const { session } = makeSession(specs);
    session.press(0, 1);
    session.press(0, 2.07);
    session.press(0, 3.12);
    session.update(4.2);
    expect(session.state.score).toBe(210);
    expect(session.state.combo).toBe(0);
    expect(session.state.maxCombo).toBe(3);
  });

  it('pengali naik tiap 10 nada sampai x4 dan progres mengikuti', () => {
    const specs = streak(35);
    const { session, events } = makeSession(specs);
    hitAll(session, specs, 0, 5);
    expect(session.state.multiplier).toBe(1);
    expect(session.state.multiplierProgress).toBeCloseTo(0.5);
    hitAll(session, specs, 5, 10);
    expect(session.state.multiplier).toBe(2);
    expect(session.state.multiplierProgress).toBe(0);
    hitAll(session, specs, 10, 20);
    expect(session.state.multiplier).toBe(3);
    hitAll(session, specs, 20, 35);
    expect(session.state.multiplier).toBe(4);
    expect(session.state.multiplierProgress).toBe(1);
    expect(ofType(events, 'multiplier').map((e) => e.value)).toEqual([2, 3, 4]);
    // 9 nada x1, nada ke-10 sampai 19 x2, 20 sampai 29 x3, 30 sampai 35 x4
    expect(session.state.score).toBe(9 * 100 + 10 * 200 + 10 * 300 + 6 * 400);
  });

  it('langkah 8 menaikkan pengali di 8, 16, 24', () => {
    const specs = streak(24);
    const { session, events } = makeSession(specs, { mods: { multiplierStep: 8 } });
    hitAll(session, specs, 0, 8);
    expect(session.state.multiplier).toBe(2);
    hitAll(session, specs, 8, 16);
    expect(session.state.multiplier).toBe(3);
    hitAll(session, specs, 16, 24);
    expect(session.state.multiplier).toBe(4);
    expect(ofType(events, 'multiplier').map((e) => e.value)).toEqual([2, 3, 4]);
  });

  it('meleset memutus combo dan mengembalikan pengali ke x1', () => {
    const specs = streak(12);
    const { session, events } = makeSession(specs);
    hitAll(session, specs, 0, 11);
    expect(session.state.multiplier).toBe(2);
    session.update(specs[11]![0] + 0.2);
    expect(session.state.combo).toBe(0);
    expect(session.state.multiplier).toBe(1);
    expect(session.state.maxCombo).toBe(11);
    expect(ofType(events, 'multiplier').map((e) => e.value)).toEqual([2, 1]);
    expect(ofType(events, 'combo-break')).toEqual([{ type: 'combo-break', previousCombo: 11 }]);
  });

  it('combo-break hanya untuk combo 10 ke atas', () => {
    const specs = streak(4);
    const { session, events } = makeSession(specs);
    hitAll(session, specs, 0, 3);
    session.update(10);
    expect(ofType(events, 'combo-break')).toHaveLength(0);
  });

  it('tonggak combo di 10, 25, 50, 100, lalu tiap 100', () => {
    const specs = streak(200, 1, 0.3);
    const { session, events } = makeSession(specs);
    hitAll(session, specs);
    expect(ofType(events, 'combo-milestone').map((e) => e.combo)).toEqual([10, 25, 50, 100, 200]);
  });

  it('scoreMultiplier ikut dikalikan dan dibulatkan', () => {
    const { session } = makeSession([[1, 0]], { mods: { scoreMultiplier: 1.03 } });
    session.press(0, 1.12);
    expect(session.state.score).toBe(41);
  });

  it('akurasi berbobot 1, 0,7, 0,4, 0', () => {
    const { session } = makeSession(streak(4));
    session.press(0, 1);
    session.press(1, 1.56);
    session.press(2, 2.1);
    session.update(5);
    expect(session.state.judgedCount).toBe(4);
    expect(session.state.accuracy).toBeCloseTo((1 + 0.7 + 0.4) / 4);
  });
});

describe('nada hold', () => {
  const holdChart: NoteSpec[] = [[1, 0, 1]];

  it('hold penuh memberi tick tiap 0,1 detik lalu hold-end lengkap', () => {
    const { session, events } = makeSession(holdChart);
    session.press(0, 1);
    expect(session.noteStatus(0)).toBe('ditahan');
    for (let t = 1; t <= 2.05; t += 1 / 60) session.update(t);
    const ticks = ofType(events, 'hold-tick');
    expect(ticks).toHaveLength(10);
    expect(ticks.every((e) => e.points === 10 && e.lane === 0 && e.noteId === 0)).toBe(true);
    expect(ofType(events, 'hold-end')).toEqual([
      { type: 'hold-end', noteId: 0, lane: 0, complete: true },
    ]);
    expect(session.noteStatus(0)).toBe('selesai');
    expect(session.state.score).toBe(200);
    expect(session.state.combo).toBe(1);
    expect(session.state.judgedCount).toBe(1);
  });

  it('lepas lebih dari 150 ms sebelum ekor menghentikan poin tanpa memutus combo', () => {
    const { session, events } = makeSession(holdChart);
    session.press(0, 1);
    session.update(1.25);
    session.release(0, 1.5);
    session.update(2.5);
    expect(ofType(events, 'hold-tick')).toHaveLength(5);
    expect(ofType(events, 'hold-end')[0]?.complete).toBe(false);
    expect(session.state.combo).toBe(1);
    expect(session.state.life).toBe(62);
    expect(session.noteStatus(0)).toBe('selesai');
    expect(session.state.lanesHeld[0]).toBe(false);
  });

  it('lepas dalam 150 ms terakhir dianggap menahan sampai habis', () => {
    const { session, events } = makeSession(holdChart);
    session.press(0, 1);
    session.release(0, 1.86);
    expect(ofType(events, 'hold-tick')).toHaveLength(10);
    expect(ofType(events, 'hold-end')[0]?.complete).toBe(true);
  });

  it('kepala hold meleset berarti seluruh nada meleset tanpa tick', () => {
    const { session, events } = makeSession(holdChart);
    session.update(1.5);
    session.press(0, 1.5);
    session.update(2.5);
    expect(session.noteStatus(0)).toBe('meleset');
    expect(ofType(events, 'hold-tick')).toHaveLength(0);
    expect(ofType(events, 'hold-end')).toHaveLength(0);
  });

  it('tick hold memakai pengali, holdScoreMultiplier, dan scoreMultiplier', () => {
    const { session, events } = makeSession(holdChart, {
      mods: { holdScoreMultiplier: 1.25, scoreMultiplier: 1.02 },
    });
    session.press(0, 1);
    session.update(1.1);
    expect(ofType(events, 'hold-tick')[0]?.points).toBe(13);
  });

  it('menekan lajur yang masih menahan hold menutup hold lama lebih dulu', () => {
    const { session, events } = makeSession([
      [1, 0, 1],
      [1.5, 0],
    ]);
    session.press(0, 1);
    expect(session.press(0, 1.5)?.noteId).toBe(1);
    expect(ofType(events, 'hold-end')[0]?.complete).toBe(false);
  });
});

describe('energi dan skill aktif', () => {
  it('energi bertambah per penilaian, bonus tiap 25 combo, berhenti di 100', () => {
    const specs = streak(60, 1, 0.3);
    const { session, events } = makeSession(specs);
    hitAll(session, specs, 0, 3);
    expect(session.state.energy).toBe(6);
    hitAll(session, specs, 3, 25);
    expect(session.state.energy).toBe(55);
    hitAll(session, specs, 25, 60);
    expect(session.state.energy).toBe(100);
    expect(ofType(events, 'energy-full')).toHaveLength(1);
  });

  it('energyGainMultiplier mengalikan semua tambahan energi', () => {
    const { session } = makeSession(
      [
        [1, 0],
        [2, 0],
      ],
      { mods: { energyGainMultiplier: 1.5 } },
    );
    session.press(0, 1.06);
    session.press(0, 2.1);
    expect(session.state.energy).toBeCloseTo(2.25);
  });

  it('activateSkill gagal bila energi belum penuh', () => {
    const { session, events } = makeSession(streak(3));
    hitAll(session, streak(3));
    expect(session.activateSkill(3)).toBe(false);
    expect(ofType(events, 'skill-start')).toHaveLength(0);
  });

  it('activateSkill mengosongkan energi, lalu skill berakhir setelah durasinya', () => {
    // Nada terakhir di detik 30 menjaga sesi tetap berjalan sampai skill berakhir.
    const specs: NoteSpec[] = [...streak(4), [30, 0]];
    const { session, events } = makeSession(specs, { mods: { energyGainMultiplier: 50 } });
    hitAll(session, specs, 0, 1);
    expect(session.state.energy).toBe(100);
    expect(session.activateSkill(1.2)).toBe(true);
    expect(session.activateSkill(1.3)).toBe(false);
    expect(session.state.energy).toBe(0);
    expect(session.state.skillActive).toBe('gema-ganda');
    expect(session.state.skillActiveUntil).toBeCloseTo(11.2);
    hitAll(session, specs, 1, 2);
    expect(session.state.energy).toBe(0);
    session.update(11.1);
    expect(session.state.skillActive).toBe('gema-ganda');
    session.update(11.2);
    expect(session.state.skillActive).toBeNull();
    expect(session.state.skillActiveUntil).toBeNull();
    expect(ofType(events, 'skill-start')[0]).toMatchObject({ kind: 'gema-ganda' });
    expect(ofType(events, 'skill-end')).toEqual([{ type: 'skill-end', kind: 'gema-ganda' }]);
  });

  it('gema-ganda menggandakan poin nada dan tick hold', () => {
    const { session, events } = makeSession(
      [
        [1, 0],
        [2, 1, 0.5],
      ],
      { mods: { energyGainMultiplier: 50 } },
    );
    session.press(0, 1);
    session.activateSkill(1.5);
    session.press(1, 2);
    session.update(2.1);
    expect(session.state.score).toBe(100 + 200 + 20);
    expect(ofType(events, 'hold-tick')[0]?.points).toBe(20);
  });

  it('gravitasi-nol mengalikan semua jendela selama aktif', () => {
    const { session } = makeSession(
      [
        [1, 0],
        [3, 0],
        [12, 0],
      ],
      { mods: { energyGainMultiplier: 50, skill: SKILLS['gravitasi-nol'] } },
    );
    session.press(0, 1);
    expect(session.activateSkill(2)).toBe(true);
    expect(session.press(0, 3.07)?.kind).toBe('sempurna');
    session.update(10.5);
    expect(session.state.skillActive).toBeNull();
    expect(session.press(0, 12.07)?.kind).toBe('bagus');
  });

  it('perisai-kilat menahan combo dan Daya Panggung, lalu habis setelah perisai terpakai', () => {
    const specs: NoteSpec[] = [
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
      [5, 0],
    ];
    const { session, events } = makeSession(specs, {
      mods: {
        energyGainMultiplier: 50,
        skill: { kind: 'perisai-kilat', durationSec: 12, magnitude: 2 },
      },
    });
    session.press(0, 1);
    session.activateSkill(1.5);
    expect(session.state.shieldCharges).toBe(2);
    const lifeBefore = session.state.life;
    session.update(2.5);
    expect(session.state.combo).toBe(1);
    expect(session.state.life).toBe(lifeBefore);
    expect(session.state.counts.meleset).toBe(1);
    expect(session.state.shieldCharges).toBe(1);
    expect(session.press(0, 2.86)?.kind).toBe('meleset');
    expect(session.state.combo).toBe(1);
    expect(session.state.shieldCharges).toBe(0);
    expect(session.state.skillActive).toBeNull();
    expect(ofType(events, 'shield-used').map((e) => e.remaining)).toEqual([1, 0]);
    expect(ofType(events, 'skill-end')).toHaveLength(1);
    session.update(4.5);
    expect(session.state.combo).toBe(0);
    expect(session.state.life).toBe(lifeBefore - 8);
  });

  it('perisai-kilat berakhir saat durasinya habis walau perisai masih ada', () => {
    const { session } = makeSession([[1, 0]], {
      mods: { energyGainMultiplier: 50, skill: SKILLS['perisai-kilat'] },
    });
    session.press(0, 1);
    session.activateSkill(1);
    expect(session.state.shieldCharges).toBe(6);
    session.update(13);
    expect(session.state.shieldCharges).toBe(0);
    expect(session.state.skillActive).toBeNull();
  });

  it('pemulihan menambah Daya Panggung seketika lalu menggandakan penambahannya', () => {
    const specs: NoteSpec[] = [
      [1, 0],
      [2, 0],
      [3, 0],
      [15, 0],
      [16, 0],
      [20, 0],
    ];
    const { session } = makeSession(specs, {
      mods: { energyGainMultiplier: 50, skill: SKILLS.pemulihan },
    });
    session.update(1.5);
    expect(session.state.life).toBe(52);
    session.press(0, 2);
    expect(session.state.life).toBe(54);
    expect(session.activateSkill(2.5)).toBe(true);
    expect(session.state.life).toBe(94);
    session.press(0, 3);
    expect(session.state.life).toBe(98);
    session.update(15.5);
    expect(session.state.skillActive).toBeNull();
    expect(session.state.life).toBe(90);
    session.press(0, 16);
    expect(session.state.life).toBe(92);
  });

  it('pemulihan tidak melewati 100', () => {
    const { session } = makeSession([[1, 0]], {
      mods: { energyGainMultiplier: 50, skill: SKILLS.pemulihan },
    });
    session.press(0, 1);
    session.activateSkill(1);
    expect(session.state.life).toBe(100);
  });

  it('energy-full muncul lagi setelah skill dipakai dan energi penuh kembali', () => {
    const specs = streak(4, 1, 6);
    const { session, events } = makeSession(specs, {
      mods: { energyGainMultiplier: 50, skill: { ...SKILLS['gema-ganda'], durationSec: 2 } },
    });
    session.press(0, 1);
    session.activateSkill(1);
    session.update(4);
    session.press(1, 7);
    expect(ofType(events, 'energy-full')).toHaveLength(2);
  });
});

describe('Daya Panggung, gagal, dan tanpa gagal', () => {
  const misses = (n: number): NoteSpec[] => streak(n, 1, 0.5);

  it('meleset mengurangi 8 x faktor kesulitan x pengali karakter', () => {
    const table: Array<[Difficulty, number]> = [
      ['mudah', 4],
      ['sedang', 6],
      ['sulit', 8],
      ['ahli', 10],
    ];
    for (const [difficulty, loss] of table) {
      const { session } = makeSession([[1, 0]], { difficulty });
      session.update(2);
      expect(session.state.life).toBe(60 - loss);
    }
    const bimo = makeSession([[1, 0]], {
      difficulty: 'ahli',
      mods: { missLifeDrainMultiplier: 0.75 },
    });
    bimo.session.update(2);
    expect(bimo.session.state.life).toBe(52.5);
  });

  it('Daya Panggung bertambah 2, 1,5, 0,5 dan tidak melewati 100', () => {
    const { session } = makeSession(streak(30, 1, 0.3));
    session.press(0, 1);
    expect(session.state.life).toBe(62);
    session.press(1, 1.36);
    expect(session.state.life).toBe(63.5);
    session.press(2, 1.72);
    expect(session.state.life).toBe(64);
    hitAll(session, streak(30, 1, 0.3), 3);
    expect(session.state.life).toBe(100);
  });

  it('Daya Panggung habis berarti gagal, event fail sekali, lalu input diabaikan', () => {
    const specs = misses(10);
    const { session, events } = makeSession(specs, { difficulty: 'ahli' });
    session.update(10);
    expect(session.state.life).toBe(0);
    expect(session.state.failed).toBe(true);
    expect(session.state.counts.meleset).toBe(6);
    expect(ofType(events, 'fail')).toEqual([{ type: 'fail', t: 10 }]);
    expect(session.press(0, 5)).toBeNull();
    expect(session.activateSkill(10)).toBe(false);
    session.update(30);
    expect(session.state.finished).toBe(false);
    expect(session.grade()).toBe('gagal');
  });

  it('gagal juga bisa terjadi dari tekan terlalu cepat', () => {
    const { session, events } = makeSession([[1, 0]], { difficulty: 'ahli' });
    for (let i = 0; i < 5; i++) session.update(0);
    expect(ofType(events, 'fail')).toHaveLength(0);
    const { session: s2, events: e2 } = makeSession(misses(7), { difficulty: 'ahli' });
    s2.update(3.1);
    expect(s2.state.life).toBe(20);
    s2.press(1, 3.5 - 0.15);
    s2.press(2, 4 - 0.15);
    expect(s2.state.failed).toBe(true);
    expect(ofType(e2, 'fail')).toHaveLength(1);
    expect(session.state.failed).toBe(false);
  });

  it('tanpa gagal: Daya Panggung boleh 0 dan lagu tetap selesai', () => {
    const specs = misses(10);
    const { session, events } = makeSession(specs, { difficulty: 'ahli', noFail: true });
    session.update(10);
    expect(session.state.life).toBe(0);
    expect(session.state.failed).toBe(false);
    session.update(16);
    expect(session.state.finished).toBe(true);
    expect(ofType(events, 'fail')).toHaveLength(0);
    expect(session.grade()).toBe('D');
  });

  it('tutorial: meleset tidak mengurangi Daya Panggung dan tidak bisa gagal', () => {
    const { session } = makeSession(misses(10), { difficulty: 'ahli', tutorial: true });
    session.update(10);
    expect(session.state.life).toBe(60);
    expect(session.state.failed).toBe(false);
  });
});

describe('event section dan finish', () => {
  it('memancarkan section saat melewati awal bagian, termasuk yang terlompati', () => {
    const sections: Section[] = [
      { t: 0, label: 'Intro' },
      { t: 4, label: 'Bait' },
      { t: 8, label: 'Reff' },
    ];
    // Nada dimulai di detik 10 agar sesi belum selesai saat bagian terakhir dilewati.
    const { session, events } = makeSession(streak(4, 10), { sections });
    session.update(-2);
    expect(ofType(events, 'section')).toHaveLength(0);
    session.update(0);
    session.update(3.9);
    session.update(9);
    expect(ofType(events, 'section')).toEqual([
      { type: 'section', index: 0, label: 'Intro', t: 0 },
      { type: 'section', index: 1, label: 'Bait', t: 4 },
      { type: 'section', index: 2, label: 'Reff', t: 8 },
    ]);
  });

  it('finish sekali setelah semua nada selesai dan t lewat akhir nada terakhir lebih dari 1 detik', () => {
    const specs: NoteSpec[] = [
      [1, 0],
      [2, 1, 2],
    ];
    const { session, events } = makeSession(specs);
    session.press(0, 1);
    session.press(1, 2);
    session.update(3);
    session.update(4.5);
    expect(session.state.finished).toBe(false);
    session.update(5);
    expect(session.state.finished).toBe(false);
    session.update(5.01);
    expect(session.state.finished).toBe(true);
    session.update(6);
    expect(ofType(events, 'finish')).toEqual([{ type: 'finish', t: 5.01 }]);
    expect(session.press(0, 6)).toBeNull();
    expect(session.state.t).toBe(6);
  });

  it('finish menunggu hold yang masih ditahan', () => {
    const { session } = makeSession([[1, 0, 1]]);
    session.press(0, 1);
    session.update(1.5);
    expect(session.state.finished).toBe(false);
    session.update(3.1);
    expect(session.state.finished).toBe(true);
  });

  it('chart kosong selesai setelah 1 detik', () => {
    const { session } = makeSession([]);
    session.update(1.01);
    expect(session.state.finished).toBe(true);
    expect(session.visibleRange(0, 10)).toEqual([0, -1]);
  });
});

describe('peringkat dari sesi', () => {
  it('S, A, B, C, D sesuai akurasi', () => {
    const gradeWith = (kinds: Array<'s' | 'b' | 'o' | 'm'>) => {
      const specs = streak(kinds.length);
      const { session } = makeSession(specs, { noFail: true });
      kinds.forEach((k, i) => {
        const [t, lane] = specs[i] as NoteSpec;
        if (k === 's') session.press(lane, t);
        if (k === 'b') session.press(lane, t + 0.07);
        if (k === 'o') session.press(lane, t + 0.12);
      });
      session.update(100);
      return session.grade();
    };
    expect(gradeWith(['s', 's', 's', 's'])).toBe('S');
    // 19 sempurna + 1 meleset = 95 persen
    expect(gradeWith([...Array<'s'>(19).fill('s'), 'm'])).toBe('S');
    expect(gradeWith([...Array<'s'>(9).fill('s'), 'm'])).toBe('A');
    expect(gradeWith([...Array<'s'>(4).fill('s'), 'm'])).toBe('B');
    expect(gradeWith(['s', 'b', 'b', 'o', 'b'])).toBe('C');
    expect(gradeWith(['s', 'm'])).toBe('D');
  });
});

describe('snapshot dan restore', () => {
  function playedSession() {
    const specs: NoteSpec[] = [...streak(30, 1, 0.3), [12, 0, 1], [14, 1], [15, 2]];
    const made = makeSession(specs, {
      mods: { energyGainMultiplier: 3, skill: SKILLS['perisai-kilat'] },
      sections: [
        { t: 0, label: 'A' },
        { t: 11, label: 'B' },
      ],
    });
    hitAll(made.session, specs, 0, 28);
    made.session.update(10);
    return { ...made, specs };
  }

  it('snapshot lalu restore menghasilkan keadaan identik', () => {
    const { session } = playedSession();
    session.activateSkill(10);
    session.update(11);
    const before = structuredClone(session.state);
    const statuses = Array.from({ length: before.totalNotes }, (_, i) => session.noteStatus(i));
    const snap = session.snapshot(11);

    session.press(0, 12);
    session.update(14.5);
    expect(session.state.score).not.toBe(before.score);

    session.restore(snap);
    const { lanesHeld, ...rest } = before;
    const { lanesHeld: restoredLanes, ...restored } = session.state;
    expect(restored).toEqual(rest);
    expect(lanesHeld).toHaveLength(4);
    expect(restoredLanes).toEqual([false, false, false, false]);
    expect(statuses.map((_, i) => session.noteStatus(i))).toEqual(statuses);

    const again = session.snapshot(11);
    expect(again.state).toEqual(snap.state);
    expect(again.noteStatuses).toEqual(snap.noteStatuses);
    expect(snap.assisted).toBe(false);
    expect(again.assisted).toBe(true);
  });

  it('restore ke sesi baru lalu lanjut bermain sama dengan sesi asli', () => {
    const { session, specs, events } = playedSession();
    const snap = session.snapshot(11);
    const fresh = makeSession(specs, {
      mods: { energyGainMultiplier: 3, skill: SKILLS['perisai-kilat'] },
      sections: [
        { t: 0, label: 'A' },
        { t: 11, label: 'B' },
      ],
    });
    fresh.session.restore(snap);
    for (const s of [session, fresh.session]) {
      s.update(11.5);
      s.press(0, 12);
      s.update(13.1);
      s.press(1, 14.05);
      s.update(17);
    }
    expect(fresh.session.state).toEqual(session.state);
    expect(ofType(fresh.events, 'section')).toHaveLength(0);
    expect(ofType(events, 'section')).toHaveLength(2);
    expect(fresh.session.state.finished).toBe(true);
  });

  it('snapshot menyalin dalam', () => {
    const { session } = playedSession();
    const snap = session.snapshot(10);
    snap.state.counts.sempurna = 0;
    snap.noteStatuses[0] = 'menunggu';
    expect(session.state.counts.sempurna).toBe(28);
    expect(session.noteStatus(0)).toBe('kena');
    const snap2 = session.snapshot(10);
    expect(snap2.state.counts.sempurna).toBe(28);
  });

  it('restore memakai salinan sehingga snapshot boleh diubah setelahnya', () => {
    const { session } = playedSession();
    const snap = session.snapshot(10);
    session.restore(snap);
    snap.state.counts.sempurna = 0;
    expect(session.state.counts.sempurna).toBe(28);
  });

  it('lanjut dari checkpoint setelah gagal memulihkan Daya Panggung dan membuka input lagi', () => {
    const specs = streak(10, 1, 0.5);
    const { session, events } = makeSession(specs, { difficulty: 'ahli' });
    session.press(0, 1);
    const snap = session.snapshot(1.2);
    session.update(10);
    expect(session.state.failed).toBe(true);
    session.restore(snap);
    expect(session.state.failed).toBe(false);
    expect(session.state.life).toBe(62);
    expect(session.press(1, 1.5)?.kind).toBe('sempurna');
    session.update(10);
    expect(ofType(events, 'fail')).toHaveLength(2);
  });

  it('hold yang ditahan saat snapshot dianggap selesai dan nada sebelum titik snapshot tidak dinilai', () => {
    const { session } = makeSession([
      [1, 0, 2],
      [1.95, 1],
      [2.5, 2],
    ]);
    session.press(0, 1);
    session.update(2);
    const snap = session.snapshot(2);
    expect(snap.noteStatuses).toEqual(['selesai', 'selesai', 'menunggu']);
    session.restore(snap);
    session.update(0.5);
    expect(session.press(1, 1.95)).toBeNull();
    expect(session.press(2, 2.5)?.kind).toBe('sempurna');
    session.update(4.5);
    expect(session.state.finished).toBe(true);
  });

  it('restore menolak snapshot yang tidak cocok dengan chart', () => {
    const { session } = makeSession(streak(3));
    const other = makeSession(streak(5)).session.snapshot(0);
    expect(() => session.restore(other)).toThrow(AppError);
  });
});

describe('visibleRange', () => {
  it('mengembalikan rentang indeks nada di [fromT, toT]', () => {
    const { session } = makeSession(streak(10));
    expect(session.visibleRange(1, 2)).toEqual([0, 2]);
    expect(session.visibleRange(1.1, 2.4)).toEqual([1, 2]);
    expect(session.visibleRange(10, 20)).toEqual([0, -1]);
    expect(session.visibleRange(-5, 0.5)).toEqual([0, -1]);
    expect(session.visibleRange(3, 1)).toEqual([0, -1]);
  });

  it('memperhitungkan ekor hold yang masih terlihat', () => {
    const { session } = makeSession([
      [1, 0, 3],
      [2, 1],
      [5, 2],
      [6, 3],
    ]);
    expect(session.visibleRange(3.5, 5.5)).toEqual([0, 2]);
    expect(session.visibleRange(4.5, 5.5)).toEqual([2, 2]);
  });
});

describe('listener', () => {
  it('on mengembalikan fungsi pelepas', () => {
    const { session } = makeSession([[1, 0]]);
    const seen: SessionEvent[] = [];
    const off = session.on((e) => seen.push(e));
    session.press(0, 1);
    off();
    session.update(5);
    expect(seen).toHaveLength(1);
  });
});

describe('kinerja', () => {
  it('press dan update tetap cepat untuk chart 20.000 nada', () => {
    const specs = streak(20000, 1, 0.05);
    const { session } = makeSession(specs, { noFail: true });
    const started = performance.now();
    for (let i = 0; i < specs.length; i++) {
      const [t, lane] = specs[i] as NoteSpec;
      if (i % 3 !== 0) session.press(lane, t);
      session.update(t + 0.01);
      session.visibleRange(t, t + 1.5);
    }
    session.update(2000);
    const elapsed = performance.now() - started;
    expect(session.state.finished).toBe(true);
    expect(session.state.judgedCount).toBe(20000);
    expect(elapsed).toBeLessThan(1000);
  });
});
