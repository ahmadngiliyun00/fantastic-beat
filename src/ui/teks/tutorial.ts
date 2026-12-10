// Teks layar Tutorial. Petunjuk per langkah, umpan balik, dan konfirmasi lewati persis dari
// docs/03-LAYAR-DAN-ALUR.md bagian Tutorial. Teks di luar tabel itu ditandai "tambahan" dan
// dicatat di laporan T15 untuk disetujui pemilik proyek.

import type { TutorialStep } from '../../app/tutorialSteps';

/** "D", "D atau F", "D, F, atau J". */
export function daftarAtau(item: readonly string[]): string {
  if (item.length <= 1) return item.join('');
  if (item.length === 2) return `${item[0]} atau ${item[1]}`;
  return `${item.slice(0, -1).join(', ')}, atau ${item[item.length - 1]}`;
}

export const TEKS_TUTORIAL = {
  /** Petunjuk tiap langkah (docs/03, tabel Tutorial). */
  petunjuk: {
    1: 'Ini jalur nada. Kristal datang dari kejauhan menuju gerbang.',
    2: 'Ketuk saat kristal menyentuh gerbang.',
    3: 'Giliranmu. Ketuk 8 kristal berikutnya.',
    4: 'Kristal berekor: tekan saat kepalanya sampai, tahan sampai ekornya habis.',
    5: 'Combo menaikkan pengali. Saat bola energi penuh, ketuk bola itu untuk memakai skill.',
    6: 'Kamu siap. Coba Orbit Neon di tingkat Mudah.',
  } satisfies Record<TutorialStep, string>,
  /** Umpan balik setelah berhasil (docs/03 dan docs/02 bagian 5). */
  umpanBerhasil: 'Bagus, lanjutkan',
  /** Konfirmasi lewati (docs/03, Kontrol tutorial). */
  lewati: 'Lewati tutorial',
  lewatiJudul: 'Lewati tutorial?',
  lewatiIsi: 'Kamu bisa membukanya lagi dari menu.',
  /** Tombol langkah 6 (docs/03). */
  mainOrbitNeon: 'Main Orbit Neon',
  keMenu: 'Ke menu',
  /** Petunjuk tombol: contoh dokumen "Tekan D, F, J, atau K". */
  tekanLajur: (tombol: readonly string[]) => `Tekan ${daftarAtau(tombol)}`,

  // Tambahan: teks di bawah tidak ada di docs/03 dan perlu disetujui pemilik proyek.
  judulLayar: 'Tutorial',
  langkah: (n: number, total: number) => `Langkah ${n} dari ${total}`,
  kembali: 'Kembali',
  ulangiLangkah: 'Ulangi langkah',
  lanjut: 'Lanjut',
  lanjutkan: 'Lanjutkan',
  dijeda: 'Dijeda',
  ketukLajur: 'Ketuk lajur di bawah garis gerbang.',
  tekanSkill: (tombol: string) => `Tekan ${tombol} untuk memakai skill.`,
  skillSentuh: 'Ketuk bola energi saat penuh.',
  kena: (n: number, total: number) => `Kena ${n} dari ${total}`,
  belumLulus: 'Belum cukup kena. Ulangi langkah ini, kamu tidak bisa gagal di sini.',
  belumLulusHold: 'Ekornya belum sampai habis. Ulangi langkah ini, kamu tidak bisa gagal di sini.',
  belumLulusSkill: 'Skill belum terpakai. Ulangi langkah ini, kamu tidak bisa gagal di sini.',
  memuatJudul: 'Menyiapkan tutorial',
  memuatTahap: 'Membuat audio Langkah Pertama',
  progresAria: 'Progres menyiapkan tutorial',
  persen: (n: number) => `${n} persen`,
  batal: 'Batal',
  cobaLagi: 'Coba lagi',
  galatSiap:
    'Lagu tutorial belum bisa disiapkan. Coba lagi, atau lewati tutorial dan buka dari menu nanti.',
  galatSimpan: 'Tanda tutorial selesai belum tersimpan. Tutorial akan ditawarkan lagi nanti.',
  galatPanggung: 'Tutorial butuh grafis 3D dan perangkat ini belum bisa menampilkannya.',
  aksiAria: 'Kontrol tutorial',
  petunjukAria: 'Petunjuk tutorial',
} as const;
