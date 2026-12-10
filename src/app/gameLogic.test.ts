import { describe, expect, it } from 'vitest';
import type { Judgement, SavedGame, SessionSnapshot, SessionState } from '../core/types';
import {
  advanceStage,
  buildHud,
  cheerFor,
  dayaSel,
  failStage,
  leadInStart,
  practiceSnapshot,
  requestFromSave,
  resumeFromSec,
  setStage,
  songIdOf,
  spotifyMode,
  stageFor,
  timingOf,
} from './gameLogic';
import type { PrepStage } from './types';

function judgement(kind: Judgement['kind'], deltaMs: number): Judgement {
  return { kind, noteId: 0, lane: 0, deltaMs, t: 1 };
}

describe('songIdOf', () => {
  it('memberi awalan sumber sesuai kontrak ChartMeta', () => {
    expect(songIdOf({ source: 'bawaan', id: 'orbit-neon' })).toBe('bawaan:orbit-neon');
    expect(songIdOf({ source: 'lokal', id: 'abc' })).toBe('lokal:abc');
    expect(
      songIdOf({
        source: 'spotify',
        track: {
          id: 'T1',
          uri: 'spotify:track:T1',
          name: 'a',
          artists: [],
          album: '',
          imageUrl: null,
          durationMs: 1,
          isrc: null,
          isPlayable: null,
        },
      }),
    ).toBe('spotify:T1');
  });
});

describe('stageFor', () => {
  it('memakai panggung lagu bawaan bila ada', () => {
    expect(stageFor('bawaan:x', 'badai-listrik')).toBe('badai-listrik');
  });

  it('memilih panggung tetap dari id untuk lagu lokal dan Spotify', () => {
    expect(stageFor('lokal:abc', null)).toBe(stageFor('lokal:abc', null));
    const semua = new Set(Array.from({ length: 30 }, (_, i) => stageFor(`lokal:${i}`, null)));
    expect(semua.size).toBeGreaterThan(1);
  });
});

describe('cheerFor', () => {
  it('menulis kata semangat persis seperti docs/03', () => {
    expect(cheerFor(10)).toBe('Lanjutkan!');
    expect(cheerFor(25)).toBe('Mantap!');
    expect(cheerFor(50)).toBe('Luar biasa!');
    expect(cheerFor(100)).toBe('Fantastis!');
    expect(cheerFor(300)).toBe('Fantastis!');
  });

  it('kosong di luar tonggak', () => {
    expect(cheerFor(9)).toBeNull();
    expect(cheerFor(75)).toBeNull();
    expect(cheerFor(150)).toBeNull();
  });
});

describe('timingOf', () => {
  it('Cepat untuk delta negatif dan Lambat untuk positif', () => {
    expect(timingOf(judgement('bagus', -20))).toBe('cepat');
    expect(timingOf(judgement('oke', 35))).toBe('lambat');
  });

  it('tidak menandai Sempurna, Meleset, atau delta tidak terhingga', () => {
    expect(timingOf(judgement('sempurna', -3))).toBeNull();
    expect(timingOf(judgement('meleset', 90))).toBeNull();
    expect(timingOf(judgement('bagus', Number.NaN))).toBeNull();
  });
});

describe('dayaSel', () => {
  it('membulatkan ke atas ke sel penuh dalam rentang 0 sampai 10', () => {
    expect(dayaSel(0)).toBe(0);
    expect(dayaSel(1)).toBe(1);
    expect(dayaSel(60)).toBe(6);
    expect(dayaSel(61)).toBe(7);
    expect(dayaSel(100)).toBe(10);
    expect(dayaSel(140)).toBe(10);
  });
});

describe('buildHud', () => {
  const state = {
    score: 1200,
    combo: 5,
    maxCombo: 5,
    multiplier: 2,
    multiplierProgress: 0.5,
    energy: 100,
    life: 55,
    counts: { sempurna: 5, bagus: 0, oke: 0, meleset: 0 },
    accuracy: 1,
    skillActive: null,
    skillActiveUntil: null,
    shieldCharges: 0,
    failed: false,
    finished: false,
    judgedCount: 5,
    totalNotes: 20,
    lanesHeld: [false],
    t: 10,
  } satisfies SessionState;

  it('menghitung progres lagu dan menandai skill siap saat energi penuh', () => {
    const hud = buildHud(state, 30, 120, 100);
    expect(hud.songProgress).toBeCloseTo(0.25);
    expect(hud.skillReady).toBe(true);
    expect(hud.skillRemainingSec).toBe(0);
  });

  it('membulatkan sisa detik skill ke atas dan mematikan skill siap saat skill aktif', () => {
    const hud = buildHud(
      { ...state, skillActive: 'perisai-kilat', skillActiveUntil: 34.2 },
      30,
      120,
      100,
    );
    expect(hud.skillRemainingSec).toBe(5);
    expect(hud.skillReady).toBe(false);
  });

  it('membatasi progres di 0 sampai 1 dan menahan waktu negatif di 0', () => {
    expect(buildHud(state, -2, 120, 100).songTime).toBe(0);
    expect(buildHud(state, 500, 120, 100).songProgress).toBe(1);
    expect(buildHud(state, 5, 0, 100).songProgress).toBe(0);
  });
});

describe('spotifyMode', () => {
  it('otomatis memilih browser bila mampu, selain itu Connect', () => {
    expect(spotifyMode('otomatis', true)).toBe('browser');
    expect(spotifyMode('otomatis', false)).toBe('connect');
  });

  it('pilihan browser jatuh ke Connect bila perangkat tidak mampu', () => {
    expect(spotifyMode('browser', false)).toBe('connect');
    expect(spotifyMode('connect', true)).toBe('connect');
  });

  it('pilihan dari permintaan menang atas pengaturan', () => {
    expect(spotifyMode('connect', true, 'browser')).toBe('browser');
    expect(spotifyMode('browser', true, 'connect')).toBe('connect');
  });
});

describe('tahap persiapan', () => {
  const awal: PrepStage[] = [
    { id: 'a', label: 'A', state: 'belum' },
    { id: 'b', label: 'B', state: 'belum' },
    { id: 'c', label: 'C', state: 'belum' },
  ];

  it('advanceStage menyelesaikan tahap sebelumnya dan menjalankan tahap ini', () => {
    const hasil = advanceStage(awal, 'b', 0.4);
    expect(hasil.map((s) => s.state)).toEqual(['selesai', 'berjalan', 'belum']);
    expect(hasil[1]?.progress).toBe(0.4);
  });

  it('setStage hanya mengubah satu tahap', () => {
    expect(setStage(awal, 'c', 'selesai').map((s) => s.state)).toEqual([
      'belum',
      'belum',
      'selesai',
    ]);
  });

  it('failStage menandai tahap yang sedang berjalan', () => {
    const hasil = failStage(advanceStage(awal, 'b', 0.2));
    expect(hasil.map((s) => s.state)).toEqual(['selesai', 'gagal', 'belum']);
  });

  it('failStage memilih tahap belum selesai pertama bila tidak ada yang berjalan', () => {
    const hasil = failStage(awal);
    expect(hasil.map((s) => s.state)).toEqual(['gagal', 'belum', 'belum']);
  });
});

describe('lanjut dan lead-in', () => {
  it('lanjut mundur 2 detik, tidak negatif untuk Spotify', () => {
    expect(resumeFromSec(10, true)).toBe(8);
    expect(resumeFromSec(1, true)).toBe(-1);
    expect(resumeFromSec(1, false)).toBe(0);
  });

  it('lead-in menjaga nada pertama minimal 3 detik setelah putar', () => {
    expect(leadInStart(1)).toBe(-2);
    expect(leadInStart(3)).toBe(0);
    expect(leadInStart(8.6)).toBe(0);
  });
});

describe('practiceSnapshot', () => {
  it('menandai nada sebelum titik mulai sebagai selesai', () => {
    const dasar = {
      version: 1,
      t: 0,
      state: { t: 0 },
      noteStatuses: ['menunggu', 'menunggu', 'menunggu', 'kena'],
      assisted: false,
    } as unknown as SessionSnapshot;
    const hasil = practiceSnapshot(dasar, [1, 5, 9, 2], 6);
    expect(hasil.t).toBe(6);
    expect(hasil.noteStatuses).toEqual(['selesai', 'selesai', 'menunggu', 'kena']);
  });
});

describe('requestFromSave', () => {
  it('membawa snapshot sebagai resume', () => {
    const snapshot = { version: 1, t: 12 } as unknown as SessionSnapshot;
    const saved: SavedGame = {
      song: { source: 'bawaan', id: 'orbit-neon' },
      title: 'Orbit Neon',
      difficulty: 'sedang',
      laneCount: 5,
      loadout: { characterId: 'bimo', guitarId: 'petir' },
      snapshot,
      savedAt: 1,
    };
    expect(requestFromSave(saved)).toEqual({
      song: saved.song,
      difficulty: 'sedang',
      laneCount: 5,
      loadout: saved.loadout,
      resume: snapshot,
    });
  });
});
