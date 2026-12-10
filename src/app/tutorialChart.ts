import type { Chart, ChartNote, SongAnalysis } from '../core/types';
import { JUMLAH_LANGKAH, type TutorialStep } from './tutorialSteps';

// Bagan buatan tangan untuk tiap langkah tutorial. Bagannya pendek dan menempel pada ketukan lagu
// Langkah Pertama, jadi nada selalu jatuh tepat di ketukan yang terdengar.

export const LAGU_TUTORIAL = 'langkah-pertama';
export const LAJUR_TUTORIAL = 4;
/** Jeda dari awal putar sampai nada pertama langkah, dalam ketukan. */
const AWAL_KETUKAN = 5;
/** Waktu tombol bot tertekan untuk nada ketuk, supaya terlihat menyala. */
const TAHAN_BOT_SEC = 0.12;
/** Sisa waktu setelah nada terakhir sebelum langkah dianggap selesai (FINISH_DELAY_SEC sesi). */
const EKOR_SEC = 1;

interface NadaSpek {
  /** Ketukan relatif terhadap awal putar langkah. */
  ketukan: number;
  lajur: number;
  /** Panjang hold dalam ketukan. 0 atau kosong berarti nada ketuk. */
  panjang?: number;
  /** Ditekan bot pada demonstrasi. */
  bot?: boolean;
}

interface LangkahSpek {
  /** Ketukan lagu tempat putar dimulai, kelipatan 4 supaya jatuh di awal birama. */
  mulaiKetukan: number;
  nada: readonly NadaSpek[];
  /** Bot menekan tanpa menampilkan penilaian dan tombol (pengenalan). */
  senyap?: boolean;
  /** Pengali pertambahan energi supaya bola energi penuh dalam durasi pendek. */
  faktorEnergi?: number;
}

const bot = (ketukan: number, lajur: number, panjang = 0): NadaSpek => ({
  ketukan,
  lajur,
  panjang,
  bot: true,
});
const pemain = (ketukan: number, lajur: number, panjang = 0): NadaSpek => ({
  ketukan,
  lajur,
  panjang,
});

/** Delapan nada mudah: kiri ke kanan lalu kembali, satu per ketukan. */
const POLA_COBA: readonly number[] = [0, 1, 2, 3, 3, 2, 1, 0];
const POLA_KOMBO: readonly number[] = [0, 1, 2, 3, 2, 1];
/** Nada langkah 5: cukup banyak untuk combo 10 dan energi penuh, dengan sisa untuk memakai skill. */
export const JUMLAH_NADA_PENGALI = 28;
/** Pengali energi khusus tutorial. Dengan Sempurna 2 per nada, 10 nada sudah memenuhi bola. */
export const FAKTOR_ENERGI_TUTORIAL = 5;

export const SPEK: Readonly<Record<Exclude<TutorialStep, 6>, LangkahSpek>> = {
  1: {
    mulaiKetukan: 0,
    senyap: true,
    nada: [0, 1, 2, 3, 2, 1].map((lajur, i) => bot(AWAL_KETUKAN + i, lajur)),
  },
  2: {
    mulaiKetukan: 16,
    nada: [1, 2, 0, 3].map((lajur, i) => bot(AWAL_KETUKAN + i * 2, lajur)),
  },
  3: {
    mulaiKetukan: 32,
    nada: POLA_COBA.map((lajur, i) => pemain(AWAL_KETUKAN + i, lajur)),
  },
  4: {
    mulaiKetukan: 16,
    nada: [
      bot(AWAL_KETUKAN, 1, 2),
      pemain(AWAL_KETUKAN + 6, 2, 2),
      pemain(AWAL_KETUKAN + 11, 0, 2),
    ],
  },
  5: {
    mulaiKetukan: 48,
    faktorEnergi: FAKTOR_ENERGI_TUTORIAL,
    nada: Array.from({ length: JUMLAH_NADA_PENGALI }, (_, i) =>
      pemain(AWAL_KETUKAN + i, POLA_KOMBO[i % POLA_KOMBO.length] as number),
    ),
  },
};

/** Waktu ketukan ke-i. Di luar daftar, selisih ketukan terakhir dipakai terus. */
export function waktuKetukan(beats: readonly number[], i: number): number {
  if (beats.length === 0) return 0;
  if (i < beats.length) return beats[Math.max(0, i)] as number;
  const terakhir = beats[beats.length - 1] as number;
  const selisih = beats.length > 1 ? terakhir - (beats[beats.length - 2] as number) : 0.5;
  return terakhir + (i - (beats.length - 1)) * selisih;
}

export interface RencanaLangkah {
  step: Exclude<TutorialStep, 6>;
  chart: Chart;
  /** Waktu-lagu tempat pemutar mulai. */
  startSec: number;
  /** Waktu-lagu saat semua nada sudah lewat. */
  endSec: number;
  botIds: ReadonlySet<number>;
  /** Nada pemain, urut. Kosong pada langkah menonton. */
  pemainIds: readonly number[];
  /** Nada hold milik pemain. */
  pemainHoldIds: readonly number[];
  /** Waktu nada pertama milik pemain, null bila tidak ada. */
  pemainMulaiSec: number | null;
  senyap: boolean;
  faktorEnergi: number;
}

export function adaBagan(step: TutorialStep): step is Exclude<TutorialStep, 6> {
  return step >= 1 && step < JUMLAH_LANGKAH;
}

export function buatRencana(
  step: Exclude<TutorialStep, 6>,
  analysis: Pick<SongAnalysis, 'beats' | 'downbeats' | 'energy' | 'durationSec'>,
  judul: { title: string; artist: string },
): RencanaLangkah {
  const spek = SPEK[step];
  const { beats } = analysis;
  const startSec = waktuKetukan(beats, spek.mulaiKetukan);
  const notes: ChartNote[] = spek.nada.map((n, id) => {
    const t = waktuKetukan(beats, spek.mulaiKetukan + n.ketukan);
    const dur = n.panjang ? waktuKetukan(beats, spek.mulaiKetukan + n.ketukan + n.panjang) - t : 0;
    return { id, t, lane: n.lajur, dur };
  });
  const botIds = new Set<number>();
  const pemainIds: number[] = [];
  const pemainHoldIds: number[] = [];
  spek.nada.forEach((n, id) => {
    if (n.bot) {
      botIds.add(id);
      return;
    }
    pemainIds.push(id);
    if (n.panjang) pemainHoldIds.push(id);
  });
  const akhir = notes.reduce((maks, n) => Math.max(maks, n.t + n.dur), startSec);
  const pertamaPemain = pemainIds[0];
  const chart: Chart = {
    meta: {
      songId: `bawaan:${LAGU_TUTORIAL}`,
      title: judul.title,
      artist: judul.artist,
      durationSec: analysis.durationSec,
      difficulty: 'mudah',
      laneCount: LAJUR_TUTORIAL,
      origin: 'komposisi',
      seed: step,
    },
    notes,
    sections: [{ t: 0, label: 'Tutorial' }],
    beats: [...beats],
    downbeats: [...analysis.downbeats],
    energy: [...analysis.energy],
  };
  return {
    step,
    chart,
    startSec,
    endSec: akhir + EKOR_SEC,
    botIds,
    pemainIds,
    pemainHoldIds,
    pemainMulaiSec: pertamaPemain === undefined ? null : (notes[pertamaPemain] as ChartNote).t,
    senyap: spek.senyap === true,
    faktorEnergi: spek.faktorEnergi ?? 1,
  };
}

export interface AksiBot {
  t: number;
  lajur: number;
  jenis: 'tekan' | 'lepas';
  noteId: number;
}

/** Jadwal tekan dan lepas bot, urut waktu; tekan lebih dulu bila waktunya sama. */
export function jadwalBot(chart: Chart, botIds: ReadonlySet<number>): AksiBot[] {
  const aksi: AksiBot[] = [];
  for (const n of chart.notes) {
    if (!botIds.has(n.id)) continue;
    aksi.push({ t: n.t, lajur: n.lane, jenis: 'tekan', noteId: n.id });
    aksi.push({
      t: n.t + (n.dur > 0 ? n.dur : TAHAN_BOT_SEC),
      lajur: n.lane,
      jenis: 'lepas',
      noteId: n.id,
    });
  }
  return aksi.sort((a, b) => a.t - b.t || (a.jenis === b.jenis ? 0 : a.jenis === 'tekan' ? -1 : 1));
}

/** Aksi bot yang waktunya sudah tiba pada t. Kursor maju supaya tiap aksi hanya dijalankan sekali. */
export function aksiJatuhTempo(
  jadwal: readonly AksiBot[],
  kursor: number,
  t: number,
): { aksi: AksiBot[]; kursor: number } {
  let i = kursor;
  const aksi: AksiBot[] = [];
  while (i < jadwal.length && (jadwal[i] as AksiBot).t <= t) {
    aksi.push(jadwal[i] as AksiBot);
    i += 1;
  }
  return { aksi, kursor: i };
}
