import { describe, expect, it } from 'vitest';
import {
  AUTO_UP_COOLDOWN_MS,
  QUALITY_PRESETS,
  createAutoQuality,
  createVsyncEstimator,
  effectivePixelRatio,
  frameCostMs,
} from './quality';

function feed(
  auto: ReturnType<typeof createAutoQuality>,
  fromMs: number,
  durationMs: number,
  frameMs: number,
): { changes: string[]; endMs: number } {
  const changes: string[] = [];
  let t = fromMs;
  while (t < fromMs + durationMs) {
    t += frameMs;
    const next = auto.sample(t, frameMs);
    if (next) changes.push(next);
  }
  return { changes, endMs: t };
}

describe('pixel ratio per kualitas', () => {
  it('dibatasi per tingkat', () => {
    expect(effectivePixelRatio(3, 'rendah')).toBe(1);
    expect(effectivePixelRatio(3, 'sedang')).toBe(1.5);
    expect(effectivePixelRatio(3, 'tinggi')).toBe(2);
    expect(effectivePixelRatio(1, 'tinggi')).toBe(1);
    expect(effectivePixelRatio(Number.NaN, 'sedang')).toBe(1);
  });

  it('bloom hanya di kualitas tinggi', () => {
    expect(QUALITY_PRESETS.rendah.bloom).toBe(false);
    expect(QUALITY_PRESETS.sedang.bloom).toBe(false);
    expect(QUALITY_PRESETS.tinggi.bloom).toBe(true);
  });
});

describe('kualitas otomatis', () => {
  it('mulai dari sedang', () => {
    expect(createAutoQuality().level).toBe('sedang');
  });

  it('turun bila rata-rata frame di atas 20 ms selama 2 detik', () => {
    const auto = createAutoQuality();
    const pendek = feed(auto, 0, 1900, 25);
    expect(pendek.changes).toEqual([]);
    const lanjut = feed(auto, pendek.endMs, 200, 25);
    expect(lanjut.changes).toEqual(['rendah']);
  });

  it('tidak turun bila rata-rata 20 ms atau kurang', () => {
    const auto = createAutoQuality();
    expect(feed(auto, 0, 10000, 16.7).changes).toEqual([]);
    expect(auto.level).toBe('sedang');
  });

  it('naik bila rata-rata di bawah 12 ms selama 5 detik', () => {
    const auto = createAutoQuality();
    const awal = feed(auto, 0, 4900, 8);
    expect(awal.changes).toEqual([]);
    const lanjut = feed(auto, awal.endMs, 200, 8);
    expect(lanjut.changes).toEqual(['tinggi']);
  });

  it('tidak turun di bawah rendah dan tidak naik di atas tinggi', () => {
    const lambat = createAutoQuality('rendah');
    expect(feed(lambat, 0, 6000, 40).changes).toEqual([]);
    const cepat = createAutoQuality('tinggi');
    expect(feed(cepat, 0, 12000, 6).changes).toEqual([]);
  });

  it('jendela mulai ulang setelah tingkat berubah', () => {
    const auto = createAutoQuality('tinggi');
    const hasil = feed(auto, 0, 3900, 30);
    // 2 detik pertama turun ke sedang, 2 detik berikutnya belum genap sehingga belum turun lagi.
    expect(hasil.changes).toEqual(['sedang']);
    const lanjut = feed(auto, hasil.endMs, 300, 30);
    expect(lanjut.changes).toEqual(['rendah']);
  });

  it('jeda panjang (tab tersembunyi) tidak dihitung dan memulai ulang jendela', () => {
    const auto = createAutoQuality();
    const a = feed(auto, 0, 1500, 25);
    expect(auto.sample(a.endMs + 5000, 5000)).toBeNull();
    const b = feed(auto, a.endMs + 5000, 1500, 25);
    expect(b.changes).toEqual([]);
  });

  it('reset mengganti tingkat dan memulai ulang pengamatan', () => {
    const auto = createAutoQuality();
    feed(auto, 0, 1900, 25);
    auto.reset(1900, 'tinggi');
    expect(auto.level).toBe('tinggi');
    expect(feed(auto, 1900, 1500, 25).changes).toEqual([]);
  });
});

describe('kualitas otomatis tidak berayun', () => {
  it('tidak naik kembali ke tingkat yang baru saja ditinggalkan sebelum masa tunggu habis', () => {
    const auto = createAutoQuality('tinggi');
    const turun = feed(auto, 0, 2100, 30);
    expect(turun.changes).toEqual(['sedang']);
    const cepat = feed(auto, turun.endMs, AUTO_UP_COOLDOWN_MS - 3000, 5);
    expect(cepat.changes).toEqual([]);
    const nanti = feed(auto, cepat.endMs, 6000, 5);
    expect(nanti.changes).toEqual(['tinggi']);
  });
});

describe('biaya frame', () => {
  it('frame tepat waktu diukur dari kerja CPU karena interval rAF terkunci vsync', () => {
    expect(frameCostMs(16.7, 4, 16.7)).toBe(4);
    expect(frameCostMs(17.5, 4, 16.7)).toBe(4);
  });

  it('frame terlambat diukur dari jarak antar-rAF', () => {
    expect(frameCostMs(33.4, 4, 16.7)).toBeCloseTo(33.4);
  });

  it('perkiraan vsync memakai interval terkecil yang baru teramati', () => {
    const vsync = createVsyncEstimator();
    for (let i = 0; i < 30; i++) vsync.sample(i % 5 === 0 ? 33 : 16.7);
    expect(vsync.intervalMs).toBeCloseTo(16.7);
    for (let i = 0; i < 200; i++) vsync.sample(8.3);
    expect(vsync.intervalMs).toBeCloseTo(8.3);
  });

  it('perkiraan vsync mengabaikan interval tidak wajar', () => {
    const vsync = createVsyncEstimator();
    vsync.sample(0);
    vsync.sample(-3);
    vsync.sample(Number.NaN);
    expect(vsync.intervalMs).toBeCloseTo(1000 / 60);
  });
});
