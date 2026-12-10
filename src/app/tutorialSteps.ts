// Mesin langkah tutorial yang murni: transisi, syarat lulus, dan aturan tombol. Tidak menyentuh
// layar, audio, atau penyimpanan, supaya semua aturannya bisa diuji tanpa browser.

export const JUMLAH_LANGKAH = 6;
export type TutorialStep = 1 | 2 | 3 | 4 | 5 | 6;
export const LANGKAH: readonly TutorialStep[] = [1, 2, 3, 4, 5, 6];

/** Jenis langkah menentukan siapa yang menekan dan apa syarat lulusnya. */
export type JenisLangkah = 'tonton' | 'coba' | 'akhir';

const JENIS: Readonly<Record<TutorialStep, JenisLangkah>> = {
  1: 'tonton',
  2: 'tonton',
  3: 'coba',
  4: 'coba',
  5: 'coba',
  6: 'akhir',
};

export function jenisLangkah(step: TutorialStep): JenisLangkah {
  return JENIS[step];
}

/**
 * memuat: lagu tutorial belum siap. galat: persiapan gagal.
 * berjalan: langkah sedang diputar. jeda: pemain menjeda.
 * lulus: syarat langkah terpenuhi. belumLulus: bagan habis dan syarat belum terpenuhi.
 * selesai: langkah 6, tidak ada bagan lagi.
 */
export type TutorialPhase =
  'memuat' | 'galat' | 'berjalan' | 'jeda' | 'lulus' | 'belumLulus' | 'selesai';

export interface TutorialState {
  step: TutorialStep;
  phase: TutorialPhase;
  /** Naik tiap langkah dimulai atau diulang, supaya pengendali tahu kapan harus memutar ulang bagan. */
  run: number;
}

export const STATE_AWAL: TutorialState = { step: 1, phase: 'memuat', run: 0 };

export type TutorialEvent =
  | { type: 'siap' }
  | { type: 'galat' }
  | { type: 'ulangiMuat' }
  | { type: 'langkahSelesai'; lulus: boolean }
  | { type: 'jeda' }
  | { type: 'lanjutJeda' }
  | { type: 'lanjut' }
  | { type: 'ulangi' }
  | { type: 'kembali' };

/** Langkah menonton boleh dilewati kapan saja; langkah mencoba menunggu lulus (docs/02 bagian 14). */
export function bisaLanjut(state: TutorialState): boolean {
  if (state.step >= JUMLAH_LANGKAH) return false;
  if (state.phase === 'memuat' || state.phase === 'galat') return false;
  if (jenisLangkah(state.step) === 'tonton') return state.phase !== 'jeda';
  return state.phase === 'lulus';
}

export function bisaUlangi(state: TutorialState): boolean {
  return state.step < JUMLAH_LANGKAH && state.phase !== 'memuat' && state.phase !== 'galat';
}

/** Kembali ke langkah sebelumnya. Di langkah 1 tombol Kembali keluar dari tutorial. */
export function kembaliKeluar(state: TutorialState): boolean {
  return state.step === 1;
}

function mulai(step: TutorialStep, state: TutorialState): TutorialState {
  const phase: TutorialPhase = jenisLangkah(step) === 'akhir' ? 'selesai' : 'berjalan';
  return { step, phase, run: state.run + 1 };
}

export function reduce(state: TutorialState, event: TutorialEvent): TutorialState {
  switch (event.type) {
    case 'siap':
      return state.phase === 'memuat' ? mulai(1, state) : state;
    case 'galat':
      return state.phase === 'memuat' ? { ...state, phase: 'galat' } : state;
    case 'ulangiMuat':
      return state.phase === 'galat' ? { ...state, phase: 'memuat' } : state;
    case 'langkahSelesai': {
      if (state.phase !== 'berjalan' || jenisLangkah(state.step) === 'akhir') return state;
      const lulus = jenisLangkah(state.step) === 'tonton' || event.lulus;
      return { ...state, phase: lulus ? 'lulus' : 'belumLulus' };
    }
    case 'jeda':
      return state.phase === 'berjalan' ? { ...state, phase: 'jeda' } : state;
    case 'lanjutJeda':
      return state.phase === 'jeda' ? { ...state, phase: 'berjalan' } : state;
    case 'lanjut':
      return bisaLanjut(state) ? mulai((state.step + 1) as TutorialStep, state) : state;
    case 'ulangi':
      return bisaUlangi(state) ? mulai(state.step, state) : state;
    case 'kembali':
      if (state.step <= 1 || state.phase === 'memuat' || state.phase === 'galat') return state;
      return mulai((state.step - 1) as TutorialStep, state);
    default:
      return state;
  }
}

/** Catatan hasil satu putaran langkah, dihitung dari kejadian sesi. */
export interface StepStats {
  /** Nada pemain yang kena (bukan Meleset). */
  hits: number;
  misses: number;
  /** Nada hold pemain yang ditahan sampai ekor. */
  holdsCompleted: number;
  skillUsed: boolean;
}

export const STATS_AWAL: StepStats = { hits: 0, misses: 0, holdsCompleted: 0, skillUsed: false };

/** Syarat lulus. Enam dari delapan cukup karena tutorial tidak boleh terasa seperti ujian. */
export const SYARAT = {
  cobaSendiri: { total: 8, minimalKena: 6 },
  hold: { minimalPenuh: 1 },
} as const;

export function evaluateStep(step: TutorialStep, stats: StepStats): boolean {
  switch (step) {
    case 1:
    case 2:
      return true;
    case 3:
      return stats.hits >= SYARAT.cobaSendiri.minimalKena;
    case 4:
      return stats.holdsCompleted >= SYARAT.hold.minimalPenuh;
    case 5:
      return stats.skillUsed;
    default:
      return true;
  }
}
