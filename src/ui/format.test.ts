import { describe, expect, it } from 'vitest';
import { formatAngka, formatDurasi, formatOffset, formatPersen, formatWaktuLalu } from './format';

describe('format angka dan waktu', () => {
  it('memakai titik ribuan Indonesia', () => {
    expect(formatAngka(12480)).toBe('12.480');
    expect(formatAngka(182340.4)).toBe('182.340');
  });

  it('memakai koma desimal untuk persen', () => {
    expect(formatPersen(0.972)).toBe('97,2%');
    expect(formatPersen(1)).toBe('100,0%');
    expect(formatPersen(Number.NaN)).toBe('0,0%');
  });

  it('menulis durasi sebagai menit titik detik', () => {
    expect(formatDurasi(112)).toBe('1.52');
    expect(formatDurasi(9)).toBe('0.09');
    expect(formatDurasi(-4)).toBe('0.00');
  });

  it('menulis waktu lalu dengan satuan terbesar yang pas', () => {
    const sekarang = 10_000_000;
    expect(formatWaktuLalu(sekarang - 5_000, sekarang)).toBe('baru saja');
    expect(formatWaktuLalu(sekarang - 5 * 60_000, sekarang)).toBe('5 menit lalu');
    expect(formatWaktuLalu(sekarang - 2 * 3_600_000, sekarang)).toBe('2 jam lalu');
    expect(formatWaktuLalu(sekarang - 3 * 86_400_000, sekarang)).toBe('3 hari lalu');
  });

  it('memberi tanda pada offset positif', () => {
    expect(formatOffset(12)).toBe('+12 ms');
    expect(formatOffset(-8.4)).toBe('-8 ms');
    expect(formatOffset(0)).toBe('0 ms');
  });
});
