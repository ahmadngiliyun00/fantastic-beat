import { describe, expect, it } from 'vitest';
import { STATS_AWAL, type TutorialState } from '../../../app/tutorialSteps';
import { DEFAULT_SETTINGS } from '../../../core/settings';
import { daftarAtau } from '../../teks/tutorial';
import {
  jenisInput,
  kontrolTersembunyi,
  labelLajur,
  petunjukTombol,
  umpanLangkah,
} from './tutorialLogika';

const KONTROL = DEFAULT_SETTINGS.controls;
const di = (step: TutorialState['step'], phase: TutorialState['phase']): TutorialState => ({
  step,
  phase,
  run: 1,
});

describe('tombol yang disebut di petunjuk', () => {
  it('gamepad menang atas keyboard dan sentuh', () => {
    expect(jenisInput({ mobile: true, gamepadTerhubung: true })).toBe('gamepad');
    expect(jenisInput({ mobile: true, gamepadTerhubung: false })).toBe('sentuh');
    expect(jenisInput({ mobile: false, gamepadTerhubung: false })).toBe('keyboard');
  });

  it('memakai pemetaan yang sedang terpasang', () => {
    expect(labelLajur('keyboard', KONTROL)).toEqual(['D', 'F', 'J', 'K']);
    expect(labelLajur('gamepad', KONTROL)).toEqual(['LT', 'LB', 'RB', 'RT']);
    const ubah = { ...KONTROL, lanes4: ['KeyA', 'KeyS', 'Space', 'Semicolon'] };
    expect(petunjukTombol(3, 'keyboard', ubah)).toEqual(['Tekan A, S, Spasi, atau ;']);
  });

  it('langkah menonton dan akhir tidak menyebut tombol', () => {
    expect(petunjukTombol(1, 'keyboard', KONTROL)).toEqual([]);
    expect(petunjukTombol(6, 'keyboard', KONTROL)).toEqual([]);
  });

  it('langkah 5 menambah cara memakai skill sesuai perangkat', () => {
    expect(petunjukTombol(5, 'keyboard', KONTROL)[1]).toBe('Tekan Enter untuk memakai skill.');
    expect(petunjukTombol(5, 'gamepad', KONTROL)[1]).toBe('Tekan Y untuk memakai skill.');
    expect(petunjukTombol(5, 'sentuh', KONTROL)[1]).toBe('Ketuk bola energi saat penuh.');
  });

  it('merangkai daftar dengan "atau"', () => {
    expect(daftarAtau(['D'])).toBe('D');
    expect(daftarAtau(['D', 'F'])).toBe('D atau F');
    expect(daftarAtau(['D', 'F', 'J', 'K'])).toBe('D, F, J, atau K');
  });
});

describe('umpan balik dan tombol kontrol', () => {
  it('menghitung kena di langkah 3 tanpa melewati delapan', () => {
    expect(umpanLangkah(di(3, 'berjalan'), { ...STATS_AWAL, hits: 3 })?.teks).toBe('Kena 3 dari 8');
    expect(umpanLangkah(di(3, 'berjalan'), { ...STATS_AWAL, hits: 12 })?.teks).toBe(
      'Kena 8 dari 8',
    );
  });

  it('lulus, belum lulus, dan jeda punya teks sendiri', () => {
    expect(umpanLangkah(di(4, 'lulus'), STATS_AWAL)).toEqual({
      teks: 'Bagus, lanjutkan',
      jenis: 'berhasil',
    });
    expect(umpanLangkah(di(4, 'belumLulus'), STATS_AWAL)?.teks).toContain('Ekornya');
    expect(umpanLangkah(di(5, 'belumLulus'), STATS_AWAL)?.teks).toContain('Skill belum');
    expect(umpanLangkah(di(2, 'jeda'), STATS_AWAL)?.teks).toBe('Dijeda');
    expect(umpanLangkah(di(2, 'berjalan'), STATS_AWAL)).toBeNull();
  });

  it('tombol kontrol hanya disembunyikan saat pemain menekan sendiri', () => {
    expect(kontrolTersembunyi(di(3, 'berjalan'))).toBe(true);
    expect(kontrolTersembunyi(di(3, 'jeda'))).toBe(false);
    expect(kontrolTersembunyi(di(2, 'berjalan'))).toBe(false);
  });
});
