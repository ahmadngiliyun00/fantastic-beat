import { describe, expect, it } from 'vitest';
import {
  STATE_AWAL,
  STATS_AWAL,
  bisaLanjut,
  bisaUlangi,
  evaluateStep,
  jenisLangkah,
  kembaliKeluar,
  reduce,
  type TutorialEvent,
  type TutorialState,
  type TutorialStep,
} from './tutorialSteps';

function jalan(awal: TutorialState, ...kejadian: TutorialEvent[]): TutorialState {
  return kejadian.reduce(reduce, awal);
}

const BERJALAN_1 = jalan(STATE_AWAL, { type: 'siap' });

/** State di awal langkah tertentu dengan fase berjalan. */
function diLangkah(step: TutorialStep): TutorialState {
  let state = BERJALAN_1;
  while (state.step < step) {
    state = jalan(state, { type: 'langkahSelesai', lulus: true }, { type: 'lanjut' });
  }
  return state;
}

describe('mesin langkah tutorial', () => {
  it('mulai dari memuat dan baru berjalan di langkah 1 setelah lagu siap', () => {
    expect(STATE_AWAL).toEqual({ step: 1, phase: 'memuat', run: 0 });
    expect(BERJALAN_1).toEqual({ step: 1, phase: 'berjalan', run: 1 });
  });

  it('galat saat memuat bisa dicoba lagi tanpa melewati langkah', () => {
    const galat = jalan(STATE_AWAL, { type: 'galat' });
    expect(galat.phase).toBe('galat');
    expect(bisaLanjut(galat)).toBe(false);
    expect(bisaUlangi(galat)).toBe(false);
    expect(jalan(galat, { type: 'ulangiMuat' }).phase).toBe('memuat');
    expect(jalan(galat, { type: 'lanjut' })).toBe(galat);
  });

  it('langkah menonton boleh dilanjutkan kapan saja, bahkan sebelum demonstrasi selesai', () => {
    expect(bisaLanjut(BERJALAN_1)).toBe(true);
    const dua = jalan(BERJALAN_1, { type: 'lanjut' });
    expect(dua).toEqual({ step: 2, phase: 'berjalan', run: 2 });
    expect(bisaLanjut(dua)).toBe(true);
  });

  it('langkah menonton selalu lulus saat bagan habis', () => {
    expect(jalan(BERJALAN_1, { type: 'langkahSelesai', lulus: false }).phase).toBe('lulus');
  });

  it.each([3, 4, 5] as const)('langkah %i menunggu lulus sebelum boleh lanjut', (step) => {
    const awal = diLangkah(step);
    expect(awal.step).toBe(step);
    expect(jenisLangkah(step)).toBe('coba');
    expect(bisaLanjut(awal)).toBe(false);
    expect(jalan(awal, { type: 'lanjut' })).toBe(awal);
    const lulus = jalan(awal, { type: 'langkahSelesai', lulus: true });
    expect(lulus.phase).toBe('lulus');
    expect(bisaLanjut(lulus)).toBe(true);
    expect(jalan(lulus, { type: 'lanjut' }).step).toBe(step + 1);
  });

  it('bagan habis tanpa memenuhi syarat menjadi belumLulus dan bisa diulang', () => {
    const gagal = jalan(diLangkah(3), { type: 'langkahSelesai', lulus: false });
    expect(gagal.phase).toBe('belumLulus');
    expect(bisaLanjut(gagal)).toBe(false);
    const ulang = jalan(gagal, { type: 'ulangi' });
    expect(ulang.step).toBe(3);
    expect(ulang.phase).toBe('berjalan');
    expect(ulang.run).toBeGreaterThan(gagal.run);
  });

  it('langkah 6 langsung selesai tanpa bagan dan tidak punya lanjut atau ulangi', () => {
    const enam = diLangkah(6);
    expect(enam.phase).toBe('selesai');
    expect(bisaLanjut(enam)).toBe(false);
    expect(bisaUlangi(enam)).toBe(false);
    expect(jalan(enam, { type: 'langkahSelesai', lulus: true })).toBe(enam);
    expect(jalan(enam, { type: 'ulangi' })).toBe(enam);
  });

  it('jeda dan lanjut jeda tidak menaikkan run, jadi bagan tidak diputar ulang', () => {
    const jeda = jalan(BERJALAN_1, { type: 'jeda' });
    expect(jeda.phase).toBe('jeda');
    expect(jeda.run).toBe(BERJALAN_1.run);
    expect(bisaLanjut(jeda)).toBe(false);
    expect(jalan(jeda, { type: 'lanjutJeda' })).toEqual(BERJALAN_1);
    expect(jalan(jeda, { type: 'jeda' })).toBe(jeda);
  });

  it('Ulangi langkah dari jeda atau setelah lulus memutar langkah yang sama dari awal', () => {
    const jeda = jalan(diLangkah(4), { type: 'jeda' });
    const ulang = jalan(jeda, { type: 'ulangi' });
    expect(ulang).toEqual({ step: 4, phase: 'berjalan', run: jeda.run + 1 });
    const lulus = jalan(diLangkah(4), { type: 'langkahSelesai', lulus: true });
    expect(jalan(lulus, { type: 'ulangi' }).phase).toBe('berjalan');
  });

  it('Kembali mundur satu langkah dan memulainya dari awal; di langkah 1 berarti keluar', () => {
    const empat = diLangkah(4);
    expect(jalan(empat, { type: 'kembali' })).toEqual({
      step: 3,
      phase: 'berjalan',
      run: empat.run + 1,
    });
    expect(kembaliKeluar(BERJALAN_1)).toBe(true);
    expect(kembaliKeluar(empat)).toBe(false);
    expect(jalan(BERJALAN_1, { type: 'kembali' })).toBe(BERJALAN_1);
    const enam = diLangkah(6);
    expect(jalan(enam, { type: 'kembali' }).step).toBe(5);
  });

  it('kejadian di fase yang salah diabaikan', () => {
    expect(jalan(STATE_AWAL, { type: 'langkahSelesai', lulus: true })).toBe(STATE_AWAL);
    expect(jalan(STATE_AWAL, { type: 'lanjut' })).toBe(STATE_AWAL);
    expect(jalan(STATE_AWAL, { type: 'kembali' })).toBe(STATE_AWAL);
    expect(jalan(BERJALAN_1, { type: 'siap' })).toBe(BERJALAN_1);
    expect(jalan(BERJALAN_1, { type: 'lanjutJeda' })).toBe(BERJALAN_1);
  });
});

describe('syarat lulus tiap langkah', () => {
  const stats = (ubah: Partial<typeof STATS_AWAL>) => ({ ...STATS_AWAL, ...ubah });

  it('langkah menonton selalu lulus', () => {
    expect(evaluateStep(1, STATS_AWAL)).toBe(true);
    expect(evaluateStep(2, STATS_AWAL)).toBe(true);
  });

  it('langkah 3 butuh minimal enam dari delapan nada kena', () => {
    expect(evaluateStep(3, stats({ hits: 5, misses: 3 }))).toBe(false);
    expect(evaluateStep(3, stats({ hits: 6, misses: 2 }))).toBe(true);
    expect(evaluateStep(3, stats({ hits: 8 }))).toBe(true);
  });

  it('langkah 4 butuh satu hold ditahan sampai ekor', () => {
    expect(evaluateStep(4, stats({ hits: 2 }))).toBe(false);
    expect(evaluateStep(4, stats({ holdsCompleted: 1 }))).toBe(true);
  });

  it('langkah 5 butuh skill terpakai, bukan sekadar combo', () => {
    expect(evaluateStep(5, stats({ hits: 28 }))).toBe(false);
    expect(evaluateStep(5, stats({ skillUsed: true }))).toBe(true);
  });
});
