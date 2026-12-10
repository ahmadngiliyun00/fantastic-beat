import type { Bindings } from '../../../core/settings';
import {
  JUMLAH_LANGKAH,
  SYARAT,
  jenisLangkah,
  type StepStats,
  type TutorialState,
  type TutorialStep,
} from '../../../app/tutorialSteps';
import { labelTombol, labelTombolGamepad } from '../pengaturan/parts/kontrol';
import { TEKS_TUTORIAL } from '../../teks/tutorial';

// Logika murni layar Tutorial: tombol mana yang disebut di petunjuk dan umpan apa yang tampil.

export type JenisInput = 'sentuh' | 'keyboard' | 'gamepad';

/** Gamepad yang terhubung menang atas keyboard; perangkat sentuh tanpa gamepad memakai sentuh. */
export function jenisInput(opsi: { mobile: boolean; gamepadTerhubung: boolean }): JenisInput {
  if (opsi.gamepadTerhubung) return 'gamepad';
  return opsi.mobile ? 'sentuh' : 'keyboard';
}

/** Nama tombol lajur dari kiri ke kanan di layar, sesuai pemetaan yang sedang terpasang. */
export function labelLajur(jenis: JenisInput, kontrol: Bindings): string[] {
  if (jenis === 'gamepad') return kontrol.gamepadLanes4.map(labelTombolGamepad);
  return kontrol.lanes4.map(labelTombol);
}

/** Baris petunjuk tombol di bawah teks langkah. Kosong di langkah menonton. */
export function petunjukTombol(step: TutorialStep, jenis: JenisInput, kontrol: Bindings): string[] {
  if (step < 2 || step >= JUMLAH_LANGKAH) return [];
  const baris: string[] =
    jenis === 'sentuh'
      ? [TEKS_TUTORIAL.ketukLajur]
      : [TEKS_TUTORIAL.tekanLajur(labelLajur(jenis, kontrol))];
  if (step === 5) {
    if (jenis === 'sentuh') baris.push(TEKS_TUTORIAL.skillSentuh);
    else {
      const tombolSkill =
        jenis === 'gamepad'
          ? labelTombolGamepad(kontrol.gamepadSkill)
          : labelTombol(kontrol.skill[0] ?? '');
      baris.push(TEKS_TUTORIAL.tekanSkill(tombolSkill));
    }
  }
  return baris;
}

export interface Umpan {
  teks: string;
  jenis: 'berhasil' | 'netral';
}

/**
 * Umpan balik di kotak petunjuk: "Dijeda", hitungan di langkah 3, "Bagus, lanjutkan", atau ajakan
 * mengulang.
 */
export function umpanLangkah(state: TutorialState, stats: StepStats): Umpan | null {
  const { step, phase } = state;
  if (phase === 'jeda') return { teks: TEKS_TUTORIAL.dijeda, jenis: 'netral' };
  if (jenisLangkah(step) !== 'coba') return null;
  if (phase === 'lulus') return { teks: TEKS_TUTORIAL.umpanBerhasil, jenis: 'berhasil' };
  if (phase === 'belumLulus') {
    const teks =
      step === 4
        ? TEKS_TUTORIAL.belumLulusHold
        : step === 5
          ? TEKS_TUTORIAL.belumLulusSkill
          : TEKS_TUTORIAL.belumLulus;
    return { teks, jenis: 'netral' };
  }
  if (step === 3 && phase === 'berjalan') {
    return {
      teks: TEKS_TUTORIAL.kena(
        Math.min(stats.hits, SYARAT.cobaSendiri.total),
        SYARAT.cobaSendiri.total,
      ),
      jenis: 'netral',
    };
  }
  return null;
}

/** Selama pemain menekan sendiri, tombol kontrol disembunyikan supaya ketukan lajur tidak salah sasaran. */
export function kontrolTersembunyi(state: TutorialState): boolean {
  return state.phase === 'berjalan' && jenisLangkah(state.step) === 'coba';
}
