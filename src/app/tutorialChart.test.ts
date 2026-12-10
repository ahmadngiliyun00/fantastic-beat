import { describe, expect, it } from 'vitest';
import type { SessionConfig, SessionEvent } from '../core/types';
import { createGameSession } from '../game/session';
import { createLoadoutService } from '../game/loadout';
import {
  FAKTOR_ENERGI_TUTORIAL,
  JUMLAH_NADA_PENGALI,
  LAJUR_TUTORIAL,
  adaBagan,
  aksiJatuhTempo,
  buatRencana,
  jadwalBot,
  waktuKetukan,
} from './tutorialChart';
import {
  STATS_AWAL,
  SYARAT,
  evaluateStep,
  type StepStats,
  type TutorialStep,
} from './tutorialSteps';
import { analisisLangkahPertama } from './tutorialTestkit';

const analisis = analisisLangkahPertama();
const JUDUL = { title: 'Langkah Pertama', artist: 'Fantastic Beat' };
const LANGKAH_BAGAN = [1, 2, 3, 4, 5] as const;

function rencana(step: Exclude<TutorialStep, 6>) {
  return buatRencana(step, analisis, JUDUL);
}

/** Menjalankan satu putaran penuh dengan bot dan pemain skrip, mengembalikan catatan seperti pengendali. */
function mainkan(
  step: Exclude<TutorialStep, 6>,
  opsi: { pemain: 'sempurna' | 'diam'; pakaiSkill?: boolean },
): {
  stats: StepStats;
  kejadian: SessionEvent[];
  selesai: boolean;
  combo: number;
  pengali: number;
} {
  const r = rencana(step);
  const dasar = createLoadoutService().modifiers({ characterId: 'nara', guitarId: 'komet' });
  const config: SessionConfig = {
    chart: r.chart,
    tolerance: 'santai',
    noFail: true,
    tutorial: true,
    modifiers: { ...dasar, energyGainMultiplier: dasar.energyGainMultiplier * r.faktorEnergi },
  };
  const session = createGameSession(config);
  const kejadian: SessionEvent[] = [];
  let stats: StepStats = STATS_AWAL;
  session.on((e) => {
    kejadian.push(e);
    if (e.type === 'judgement' && !r.botIds.has(e.judgement.noteId)) {
      const kena = e.judgement.kind !== 'meleset';
      stats = {
        ...stats,
        hits: stats.hits + (kena ? 1 : 0),
        misses: stats.misses + (kena ? 0 : 1),
      };
    }
    if (e.type === 'hold-end' && e.complete && !r.botIds.has(e.noteId)) {
      stats = { ...stats, holdsCompleted: stats.holdsCompleted + 1 };
    }
    if (e.type === 'skill-start') stats = { ...stats, skillUsed: true };
  });
  const jadwal = jadwalBot(r.chart, r.botIds);
  const pemain = jadwalBot(r.chart, new Set(r.pemainIds));
  let kursorBot = 0;
  let kursorPemain = 0;
  let skillDipakai = false;
  for (let t = r.startSec; t <= r.endSec + 1; t += 0.01) {
    const bot = aksiJatuhTempo(jadwal, kursorBot, t);
    kursorBot = bot.kursor;
    for (const a of bot.aksi) {
      if (a.jenis === 'tekan') session.press(a.lajur, a.t);
      else session.release(a.lajur, a.t);
    }
    if (opsi.pemain === 'sempurna') {
      const p = aksiJatuhTempo(pemain, kursorPemain, t);
      kursorPemain = p.kursor;
      for (const a of p.aksi) {
        if (a.jenis === 'tekan') session.press(a.lajur, a.t);
        else session.release(a.lajur, a.t);
      }
    }
    if (opsi.pakaiSkill && !skillDipakai && session.state.energy >= 100) {
      skillDipakai = session.activateSkill(t);
    }
    session.update(t);
  }
  return {
    stats,
    kejadian,
    selesai: session.state.finished,
    combo: session.state.maxCombo,
    pengali: session.state.multiplier,
  };
}

describe('waktuKetukan', () => {
  it('membaca ketukan lagu dan memperpanjangnya dengan selisih terakhir', () => {
    expect(waktuKetukan([0, 1, 2], 1)).toBe(1);
    expect(waktuKetukan([0, 1, 2], 5)).toBe(5);
    expect(waktuKetukan([], 3)).toBe(0);
    expect(waktuKetukan([2], 3)).toBe(3.5);
  });
});

describe('bagan langkah tutorial', () => {
  it('langkah 6 tidak punya bagan', () => {
    expect(adaBagan(6)).toBe(false);
    expect(LANGKAH_BAGAN.every(adaBagan)).toBe(true);
  });

  it.each(LANGKAH_BAGAN)(
    'langkah %i valid: urut waktu, lajur ada, jatuh di ketukan lagu',
    (step) => {
      const r = rencana(step);
      const { notes } = r.chart;
      expect(r.chart.meta.laneCount).toBe(LAJUR_TUTORIAL);
      expect(r.chart.meta.difficulty).toBe('mudah');
      notes.forEach((n, i) => {
        expect(n.id).toBe(i);
        expect(n.lane).toBeGreaterThanOrEqual(0);
        expect(n.lane).toBeLessThan(LAJUR_TUTORIAL);
        if (i > 0) expect(n.t).toBeGreaterThanOrEqual((notes[i - 1] as { t: number }).t);
        const terdekat = Math.min(...analisis.beats.map((b) => Math.abs(b - n.t)));
        expect(terdekat).toBeLessThan(0.001);
      });
      // Nada pertama muncul beberapa detik setelah putar, cukup untuk membaca petunjuk.
      expect((notes[0] as { t: number }).t - r.startSec).toBeGreaterThanOrEqual(3);
      expect(r.endSec).toBeLessThan(analisis.durationSec);
    },
  );

  it('tidak ada nada tumpang tindih dalam satu lajur dan hold tidak menimpa nada lain', () => {
    for (const step of LANGKAH_BAGAN) {
      const { notes } = rencana(step).chart;
      for (let lajur = 0; lajur < LAJUR_TUTORIAL; lajur++) {
        const di = notes.filter((n) => n.lane === lajur);
        di.forEach((n, i) => {
          const berikut = di[i + 1];
          if (berikut) expect(n.t + n.dur).toBeLessThan(berikut.t);
        });
      }
    }
  });

  it('langkah 1 dan 2 seluruhnya ditekan bot; langkah 3 dan 5 seluruhnya milik pemain', () => {
    expect(rencana(1).pemainIds).toEqual([]);
    expect(rencana(1).senyap).toBe(true);
    expect(rencana(2).chart.notes).toHaveLength(4);
    expect(rencana(2).senyap).toBe(false);
    expect(rencana(2).pemainIds).toEqual([]);
    expect(rencana(3).chart.notes).toHaveLength(SYARAT.cobaSendiri.total);
    expect(rencana(3).botIds.size).toBe(0);
    expect(rencana(5).chart.notes).toHaveLength(JUMLAH_NADA_PENGALI);
    expect(rencana(5).faktorEnergi).toBe(FAKTOR_ENERGI_TUTORIAL);
  });

  it('langkah 4 diawali demonstrasi hold oleh bot, lalu dua hold milik pemain', () => {
    const r = rencana(4);
    expect(r.botIds.size).toBe(1);
    expect(r.pemainHoldIds).toHaveLength(2);
    const demo = r.chart.notes[0] as { dur: number; t: number };
    expect(demo.dur).toBeGreaterThan(1);
    expect(r.pemainMulaiSec).toBeGreaterThan(demo.t + demo.dur);
    r.pemainHoldIds.forEach((id) =>
      expect((r.chart.notes[id] as { dur: number }).dur).toBeGreaterThan(1),
    );
  });
});

describe('bot demonstrasi', () => {
  it('menekan tepat waktu: tekan di waktu nada, lepas setelah ekor atau jeda singkat', () => {
    const r = rencana(4);
    const jadwal = jadwalBot(r.chart, r.botIds);
    const hold = r.chart.notes[0] as { t: number; dur: number; lane: number };
    expect(jadwal).toEqual([
      { t: hold.t, lajur: hold.lane, jenis: 'tekan', noteId: 0 },
      { t: hold.t + hold.dur, lajur: hold.lane, jenis: 'lepas', noteId: 0 },
    ]);
    const ketuk = rencana(2);
    const aksi = jadwalBot(ketuk.chart, ketuk.botIds);
    expect(aksi).toHaveLength(8);
    expect(aksi.map((a) => a.t)).toEqual([...aksi.map((a) => a.t)].sort((a, b) => a - b));
  });

  it('aksiJatuhTempo menjalankan tiap aksi sekali dan menggeser kursor', () => {
    const r = rencana(2);
    const jadwal = jadwalBot(r.chart, r.botIds);
    const pertama = jadwal[0]?.t ?? 0;
    const sebelum = aksiJatuhTempo(jadwal, 0, pertama - 0.01);
    expect(sebelum.aksi).toEqual([]);
    expect(sebelum.kursor).toBe(0);
    const tiba = aksiJatuhTempo(jadwal, 0, pertama);
    expect(tiba.aksi).toHaveLength(1);
    expect(aksiJatuhTempo(jadwal, tiba.kursor, pertama).aksi).toEqual([]);
    expect(aksiJatuhTempo(jadwal, 0, 1e9).aksi).toHaveLength(jadwal.length);
  });
});

describe('putaran penuh dengan sesi sungguhan', () => {
  it('langkah 1: bot menekan semua nada dan sesi selesai tanpa catatan pemain', () => {
    const hasil = mainkan(1, { pemain: 'diam' });
    expect(hasil.selesai).toBe(true);
    expect(hasil.stats).toEqual(STATS_AWAL);
    expect(hasil.kejadian.filter((e) => e.type === 'judgement')).toHaveLength(6);
    expect(
      hasil.kejadian.every((e) => e.type !== 'judgement' || e.judgement.kind === 'sempurna'),
    ).toBe(true);
  });

  it('langkah 2: demonstrasi empat nada, semuanya Sempurna', () => {
    const hasil = mainkan(2, { pemain: 'diam' });
    expect(hasil.selesai).toBe(true);
    const penilaian = hasil.kejadian.filter((e) => e.type === 'judgement');
    expect(penilaian).toHaveLength(4);
  });

  it('langkah 3: pemain sempurna lulus; pemain diam tidak lulus tetapi sesi tetap selesai', () => {
    const baik = mainkan(3, { pemain: 'sempurna' });
    expect(baik.stats.hits).toBe(8);
    expect(evaluateStep(3, baik.stats)).toBe(true);
    const diam = mainkan(3, { pemain: 'diam' });
    expect(diam.stats.hits).toBe(0);
    expect(diam.stats.misses).toBe(8);
    expect(diam.selesai).toBe(true);
    expect(evaluateStep(3, diam.stats)).toBe(false);
  });

  it('langkah 4: demonstrasi tidak dihitung; hold pemain yang penuh meluluskan', () => {
    const baik = mainkan(4, { pemain: 'sempurna' });
    expect(baik.stats.holdsCompleted).toBe(2);
    expect(evaluateStep(4, baik.stats)).toBe(true);
    const diam = mainkan(4, { pemain: 'diam' });
    expect(diam.stats.holdsCompleted).toBe(0);
    expect(evaluateStep(4, diam.stats)).toBe(false);
  });

  it('langkah 5: combo mencapai pengali, energi penuh sebelum nada habis, skill terpakai', () => {
    const hasil = mainkan(5, { pemain: 'sempurna', pakaiSkill: true });
    expect(hasil.combo).toBe(JUMLAH_NADA_PENGALI);
    expect(hasil.kejadian.some((e) => e.type === 'multiplier' && e.value >= 2)).toBe(true);
    expect(hasil.kejadian.some((e) => e.type === 'energy-full')).toBe(true);
    expect(hasil.stats.skillUsed).toBe(true);
    expect(evaluateStep(5, hasil.stats)).toBe(true);
    const tanpaSkill = mainkan(5, { pemain: 'sempurna' });
    expect(evaluateStep(5, tanpaSkill.stats)).toBe(false);
  });

  it('langkah 5: energi penuh sebelum setengah bagan, jadi masih ada nada tersisa untuk skill', () => {
    const hasil = mainkan(5, { pemain: 'sempurna' });
    const penuh = hasil.kejadian.findIndex((e) => e.type === 'energy-full');
    const nadaSebelum = hasil.kejadian.slice(0, penuh).filter((e) => e.type === 'judgement').length;
    expect(nadaSebelum).toBeGreaterThan(0);
    expect(nadaSebelum).toBeLessThan(JUMLAH_NADA_PENGALI / 2);
  });

  it('tidak ada Meleset yang mengurangi Daya Panggung selama tutorial', () => {
    const r = rencana(3);
    const dasar = createLoadoutService().modifiers({ characterId: 'nara', guitarId: 'komet' });
    const session = createGameSession({
      chart: r.chart,
      tolerance: 'santai',
      noFail: true,
      tutorial: true,
      modifiers: dasar,
    });
    const awal = session.state.life;
    session.update(r.endSec + 1);
    expect(session.state.counts.meleset).toBe(8);
    expect(session.state.life).toBe(awal);
    expect(session.state.failed).toBe(false);
  });
});
