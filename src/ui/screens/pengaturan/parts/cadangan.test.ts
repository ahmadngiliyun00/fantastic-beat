import { describe, expect, it, vi } from 'vitest';
import type { StorageService } from '../../../../core/services';
import {
  bacaRingkasan,
  hapusSemuaPersiapan,
  hitungPersiapan,
  tampakSepertiCadangan,
  tanggalBerkas,
} from './cadangan';

function penyimpananPalsu(awal: Record<string, unknown>) {
  let json = JSON.stringify(awal);
  const importAll = vi.fn(async (teks: string) => {
    json = teks;
  });
  const storage = {
    exportAll: async () => json,
    importAll,
    listLocalSongs: async () => [{}, {}],
    listSaves: async () => [{}],
  } as unknown as StorageService;
  return { storage, importAll, baca: () => JSON.parse(json) as Record<string, unknown> };
}

describe('hitungPersiapan', () => {
  it('menghitung isi spotifyPrep di cadangan', async () => {
    const { storage } = penyimpananPalsu({ spotifyPrep: [{ trackId: 'a' }, { trackId: 'b' }] });
    expect(await hitungPersiapan(storage)).toBe(2);
  });

  it('cadangan tanpa spotifyPrep dihitung nol', async () => {
    const { storage } = penyimpananPalsu({});
    expect(await hitungPersiapan(storage)).toBe(0);
  });
});

describe('hapusSemuaPersiapan', () => {
  it('mengosongkan persiapan dan menjaga isi lain', async () => {
    const { storage, baca, importAll } = penyimpananPalsu({
      format: 'fantastic-beat-cadangan',
      scores: [{ x: 1 }],
      spotifyPrep: [{ trackId: 'a' }],
    });
    await hapusSemuaPersiapan(storage);
    expect(importAll).toHaveBeenCalledTimes(1);
    expect(baca().spotifyPrep).toEqual([]);
    expect(baca().scores).toEqual([{ x: 1 }]);
  });

  it('meneruskan galat importAll ke pemanggil', async () => {
    const { storage } = penyimpananPalsu({ spotifyPrep: [] });
    (storage.importAll as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('gagal'),
    );
    await expect(hapusSemuaPersiapan(storage)).rejects.toThrow('gagal');
  });
});

describe('bacaRingkasan', () => {
  it('menggabungkan jumlah lagu, simpanan, dan persiapan', async () => {
    const { storage } = penyimpananPalsu({ spotifyPrep: [{}, {}, {}] });
    const ringkasan = await bacaRingkasan(storage);
    expect(ringkasan).toMatchObject({ lagu: 2, simpanan: 1, persiapan: 3 });
  });
});

describe('tanggalBerkas', () => {
  it('memakai format tahun-bulan-tanggal dengan nol di depan', () => {
    expect(tanggalBerkas(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(tanggalBerkas(new Date(2026, 11, 10))).toBe('2026-12-10');
  });
});

describe('tampakSepertiCadangan', () => {
  it('mengenali penanda format dan menolak JSON lain atau teks rusak', () => {
    expect(tampakSepertiCadangan('{"format":"fantastic-beat-cadangan","version":1}')).toBe(true);
    expect(tampakSepertiCadangan('{"format":"lain"}')).toBe(false);
    expect(tampakSepertiCadangan('[]')).toBe(false);
    expect(tampakSepertiCadangan('bukan json')).toBe(false);
  });
});
