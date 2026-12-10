import { describe, expect, it } from 'vitest';
import { adalahArah, pilihTetangga } from './menuNav';

describe('pilihTetangga', () => {
  const asal = { x: 100, y: 100 };

  it('memilih kandidat terdekat ke bawah', () => {
    const kandidat = [
      { x: 100, y: 300 },
      { x: 100, y: 180 },
      { x: 400, y: 120 },
    ];
    expect(pilihTetangga(asal, kandidat, 'bawah')).toBe(1);
  });

  it('mengutamakan baris yang sejajar saat bergerak ke kanan', () => {
    const kandidat = [
      { x: 220, y: 220 },
      { x: 260, y: 102 },
    ];
    expect(pilihTetangga(asal, kandidat, 'kanan')).toBe(1);
  });

  it('mengembalikan -1 bila tidak ada kandidat searah', () => {
    expect(pilihTetangga(asal, [{ x: 100, y: 50 }], 'bawah')).toBe(-1);
    expect(pilihTetangga(asal, [], 'kiri')).toBe(-1);
  });

  it('mengabaikan kandidat yang sejajar tanpa jarak di sumbu utama', () => {
    expect(pilihTetangga(asal, [{ x: 100, y: 100.5 }], 'bawah')).toBe(-1);
  });
});

describe('adalahArah', () => {
  it('mengenali empat arah dan menolak aksi lain', () => {
    expect(adalahArah('atas')).toBe(true);
    expect(adalahArah('kanan')).toBe(true);
    expect(adalahArah('pilih')).toBe(false);
    expect(adalahArah('jeda')).toBe(false);
  });
});
