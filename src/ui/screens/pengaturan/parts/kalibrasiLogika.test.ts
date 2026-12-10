import { describe, expect, it } from 'vitest';
import {
  BATAS_SIMPANGAN_MS,
  PERIODE_KALIBRASI_MS,
  cocokkanKetukan,
  posisiKristal,
  ringkasOffset,
  terlaluTidakRata,
} from './kalibrasiLogika';

const P = PERIODE_KALIBRASI_MS;
const klik = (n: number): number[] => Array.from({ length: n }, (_, i) => 1000 + i * P);

describe('cocokkanKetukan', () => {
  it('mengabaikan 4 klik pertama dan mengukur selisih sesudahnya', () => {
    const k = klik(8);
    const ketukan = k.map((t) => t + 30);
    const selisih = cocokkanKetukan(ketukan, k);
    expect(selisih).toHaveLength(4);
    expect(selisih.every((d) => Math.abs(d - 30) < 1e-9)).toBe(true);
  });

  it('mengenali ketukan yang mendahului klik berikutnya yang belum tercatat', () => {
    const k = klik(6);
    // Ketukan 40 ms sebelum klik ke-7 yang belum ada di daftar.
    const berikutnya = (k[5] as number) + P;
    const selisih = cocokkanKetukan([berikutnya - 40], k);
    expect(selisih).toEqual([-40]);
  });

  it('membuang ketukan di klik yang diabaikan', () => {
    const k = klik(6);
    expect(cocokkanKetukan([(k[1] as number) + 10, (k[3] as number) + 10], k)).toEqual([]);
  });

  it('dua ketukan pada klik yang sama memakai yang paling dekat', () => {
    const k = klik(8);
    const target = k[5] as number;
    expect(cocokkanKetukan([target + 120, target + 15], k)).toEqual([15]);
  });

  it('tanpa klik tidak ada selisih', () => {
    expect(cocokkanKetukan([1000, 1600], [])).toEqual([]);
  });
});

describe('ringkasOffset', () => {
  it('menghitung rata-rata dan membulatkannya', () => {
    const r = ringkasOffset([36, 38, 40, 36, 38, 40]);
    expect(r?.offsetMs).toBe(38);
    expect(r?.dibuang).toBe(0);
    expect(r?.simpanganMs).toBeLessThan(5);
  });

  it('membuang pencilan lebih dari 3 kali MAD', () => {
    const r = ringkasOffset([30, 32, 34, 31, 33, 35, 32, 250]);
    expect(r?.dibuang).toBe(1);
    expect(r?.offsetMs).toBe(32);
  });

  it('data seragam tidak membuang apa pun walau MAD nol', () => {
    const r = ringkasOffset([20, 20, 20, 20]);
    expect(r?.dipakai).toBe(4);
    expect(r?.offsetMs).toBe(20);
  });

  it('membatasi offset di rentang pengaturan', () => {
    expect(ringkasOffset([400, 410, 405])?.offsetMs).toBe(300);
    expect(ringkasOffset([-400, -410, -405])?.offsetMs).toBe(-300);
  });

  it('kosong menghasilkan null', () => {
    expect(ringkasOffset([])).toBeNull();
  });

  it('menandai simpangan baku di atas 40 ms sebagai tidak rata', () => {
    const rata = ringkasOffset([10, 12, 11, 9, 10]);
    const kacau = ringkasOffset([-90, 90, -80, 85, -95, 100]);
    expect(rata && terlaluTidakRata(rata)).toBe(false);
    expect(kacau && kacau.simpanganMs > BATAS_SIMPANGAN_MS).toBe(true);
    expect(kacau && terlaluTidakRata(kacau)).toBe(true);
  });
});

describe('posisiKristal', () => {
  it('tiba di gerbang tepat saat klik bila offset visual nol', () => {
    expect(posisiKristal(5000, 5000, P, 0, 1500, 0)).toBeCloseTo(1);
  });

  it('offset visual positif membuat kristal tiba lebih awal', () => {
    // Pada saat klik, kristal sudah lewat gerbang sebesar offset / waktu tempuh.
    expect(posisiKristal(5000, 5000, P, 150, 1500, 0)).toBeCloseTo(1.1);
  });

  it('ketukan berikutnya masih di atas gerbang', () => {
    expect(posisiKristal(5000, 5000, P, 0, 1500, 1)).toBeCloseTo(1 - P / 1500);
  });
});
