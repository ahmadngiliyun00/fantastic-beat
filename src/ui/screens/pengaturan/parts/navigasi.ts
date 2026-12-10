import { signal } from '@preact/signals';

export const KATEGORI = [
  'permainan',
  'kontrol',
  'audio',
  'grafis',
  'tampilan',
  'akun',
  'data',
] as const;
export type KategoriId = (typeof KATEGORI)[number];

export function kategoriSah(nilai: unknown): KategoriId | null {
  return KATEGORI.find((k) => k === nilai) ?? null;
}

/**
 * Kategori yang sedang terbuka di tata letak potret. Bertahan di luar layar supaya kembali dari
 * Kalibrasi mendarat di kategori Audio, bukan di daftar kategori. null berarti daftar kategori.
 */
export const kategoriTerbuka = signal<KategoriId | null>(null);
