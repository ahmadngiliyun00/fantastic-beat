import { version } from '../../../package.json';
import { isAppError } from '../../core/errors';
import type { Difficulty, Grade, JudgementKind, Tolerance } from '../../core/types';

// Teks pemain yang dipakai banyak layar. Teks layar tertentu ada di berkas bernama layarnya.

export const NAMA_TINGKAT: Readonly<Record<Difficulty, string>> = {
  mudah: 'Mudah',
  sedang: 'Sedang',
  sulit: 'Sulit',
  ahli: 'Ahli',
};

export const NAMA_TOLERANSI: Readonly<Record<Tolerance, string>> = {
  ketat: 'Ketat',
  normal: 'Normal',
  santai: 'Santai',
};

export const NAMA_PENILAIAN: Readonly<Record<JudgementKind, string>> = {
  sempurna: 'Sempurna',
  bagus: 'Bagus',
  oke: 'Oke',
  meleset: 'Meleset',
};

export const NAMA_PERINGKAT: Readonly<Record<Grade, string>> = {
  S: 'S',
  A: 'A',
  B: 'B',
  C: 'C',
  D: 'D',
  gagal: 'Gagal',
};

/** Judul layar untuk semua ScreenId. Layar milik bagian lain memakai judul ini sampai diisi. */
export const JUDUL_LAYAR = {
  peringatan: 'Peringatan kesehatan: kilatan cahaya',
  judul: 'Fantastic Beat',
  profilBaru: 'Profil baru',
  menuUtama: 'Menu utama',
  pustaka: 'Pustaka lagu',
  detailLagu: 'Detail lagu',
  persiapanLagu: 'Persiapan lagu',
  permainan: 'Permainan',
  hasil: 'Hasil',
  loadout: 'Karakter dan Gitar',
  pengaturan: 'Pengaturan',
  kalibrasi: 'Kalibrasi',
  spotifyHubungkan: 'Sambungkan Spotify',
  persiapanKetukan: 'Persiapan ketukan',
  muatPermainan: 'Muat permainan',
  tentang: 'Tentang',
  tutorial: 'Tutorial',
} as const;

export const TEKS_UMUM = {
  versi: `v${version}`,
  kembali: 'Kembali',
  batal: 'Batal',
  cobaLagi: 'Coba lagi',
  simpan: 'Simpan',
  hapus: 'Hapus',
  segeraHadir: 'Segera hadir',
  memuat: 'Memuat',
  kosong: 'Kosong',
  nyala: 'Nyala',
  mati: 'Mati',
  galatTidakDikenal:
    'Ada yang tidak beres. Coba lagi. Kalau terulang, kabari pemilik aplikasi dan sebutkan langkah terakhirmu.',
  pemberitahuan: 'Pemberitahuan',
  spotifyTersambung: 'Spotify tersambung.',
  tutupPemberitahuan: 'Tutup pemberitahuan',
} as const;

/** Pesan galat siap tampil. AppError sudah membawa pesan Indonesia dari modul asalnya. */
export function pesanGalat(error: unknown): string {
  if (isAppError(error)) return error.message;
  return TEKS_UMUM.galatTidakDikenal;
}
