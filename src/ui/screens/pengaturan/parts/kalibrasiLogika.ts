// Logika murni kalibrasi offset audio (docs/03 bagian 12): mencocokkan ketukan dengan klik
// metronom, membuang pencilan dengan MAD, lalu merangkum menjadi satu offset.

export const BPM_KALIBRASI = 100;
export const PERIODE_KALIBRASI_MS = 60000 / BPM_KALIBRASI;
export const KLIK_DIABAIKAN = 4;
export const KETUKAN_DICATAT = 16;
/** Simpangan baku di atas ini berarti ketukan belum rata (docs/03). */
export const BATAS_SIMPANGAN_MS = 40;
const FAKTOR_MAD = 3;
// Di bawah 5 ms selisih hanya galat pembulatan; tanpa lantai, MAD nol membuang semua ketukan.
const LANTAI_MAD_MS = 5;
const OFFSET_MAKS_MS = 300;

export interface RingkasanOffset {
  /** Rata-rata selisih setelah pencilan dibuang, dibulatkan dan dibatasi -300 sampai +300. */
  offsetMs: number;
  simpanganMs: number;
  dipakai: number;
  dibuang: number;
}

function median(nilai: readonly number[]): number {
  const urut = [...nilai].sort((a, b) => a - b);
  const tengah = urut.length >> 1;
  return urut.length % 2 === 1
    ? (urut[tengah] as number)
    : ((urut[tengah - 1] as number) + (urut[tengah] as number)) / 2;
}

/**
 * Selisih (ketukan dikurangi klik) per ketukan yang sah. Klik berikutnya yang belum tercatat
 * diperkirakan dari periode, supaya ketukan yang sedikit mendahului klik tidak salah dicocokkan
 * ke klik sebelumnya. Dua ketukan pada klik yang sama: yang paling dekat yang dipakai.
 */
export function cocokkanKetukan(
  ketukanMs: readonly number[],
  klikMs: readonly number[],
  periodeMs: number = PERIODE_KALIBRASI_MS,
  abaikan: number = KLIK_DIABAIKAN,
): number[] {
  if (klikMs.length === 0) return [];
  const kandidat = [...klikMs, (klikMs[klikMs.length - 1] as number) + periodeMs];
  const terbaik = new Map<number, number>();
  for (const tap of ketukanMs) {
    let indeks = 0;
    let jarak = Infinity;
    kandidat.forEach((klik, i) => {
      const d = Math.abs(tap - klik);
      if (d < jarak) {
        jarak = d;
        indeks = i;
      }
    });
    if (indeks < abaikan || jarak > periodeMs / 2) continue;
    const delta = tap - (kandidat[indeks] as number);
    const lama = terbaik.get(indeks);
    if (lama === undefined || Math.abs(delta) < Math.abs(lama)) terbaik.set(indeks, delta);
  }
  return [...terbaik.entries()].sort((a, b) => a[0] - b[0]).map(([, delta]) => delta);
}

/** Rata-rata tanpa pencilan (lebih dari 3 kali MAD dari median) beserta simpangan bakunya. */
export function ringkasOffset(selisihMs: readonly number[]): RingkasanOffset | null {
  if (selisihMs.length === 0) return null;
  const tengah = median(selisihMs);
  const mad = Math.max(LANTAI_MAD_MS, median(selisihMs.map((d) => Math.abs(d - tengah))));
  const dipakai = selisihMs.filter((d) => Math.abs(d - tengah) <= FAKTOR_MAD * mad);
  const rata = dipakai.reduce((s, d) => s + d, 0) / dipakai.length;
  const ragam = dipakai.reduce((s, d) => s + (d - rata) ** 2, 0) / dipakai.length;
  return {
    offsetMs: Math.max(-OFFSET_MAKS_MS, Math.min(OFFSET_MAKS_MS, Math.round(rata))),
    simpanganMs: Math.sqrt(ragam),
    dipakai: dipakai.length,
    dibuang: selisihMs.length - dipakai.length,
  };
}

export function terlaluTidakRata(ringkasan: RingkasanOffset): boolean {
  return ringkasan.simpanganMs > BATAS_SIMPANGAN_MS;
}

/**
 * Posisi kristal di jalur pratinjau langkah 2, 0 di atas dan 1 di gerbang. Kristal tiba di gerbang
 * pada waktu klik dikurangi offset visual, sama dengan renderer yang menambah offset ke waktu gambar.
 */
export function posisiKristal(
  sekarangMs: number,
  klikJangkarMs: number,
  periodeMs: number,
  offsetVisualMs: number,
  waktuTempuhMs: number,
  urutan: number,
): number {
  const tiba = klikJangkarMs + urutan * periodeMs - offsetVisualMs;
  return 1 - (tiba - sekarangMs) / waktuTempuhMs;
}
