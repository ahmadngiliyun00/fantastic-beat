import type { SongAnalysis } from '../../../../core/types';

// Logika murni layar Persiapan ketukan (docs/03 bagian 13, 06-PIPELINE-BEATMAP bagian 8).

export const KETUKAN_MINIMAL = 8;
export const KETUKAN_MINIMAL_MANUAL = 4;
export const KETUKAN_SARAN = 32;
/** Simpangan baku sisa di bawah ini dianggap stabil (TapTempoResult.stabilityMs). */
export const BATAS_STABIL_MS = 30;
export const BPM_MIN = 40;
export const BPM_MAKS = 250;
const SELISIH_DURASI_MAKS_SEC = 2;
const SELISIH_BPM_MAKS = 0.01;

/**
 * Perkiraan geser grid di akhir lagu, detik. Galat baku periode regresi adalah
 * sigma / sqrt(N (N^2 - 1) / 12), dikalikan jumlah ketukan sampai akhir lagu (06 bagian 8.2).
 */
export function perkiraanGeserDetik(
  stabilityMs: number,
  jumlah: number,
  bpm: number,
  durasiSec: number,
): number | null {
  if (jumlah < 2 || !(bpm > 0) || !(durasiSec > 0) || !Number.isFinite(stabilityMs)) return null;
  const galatPeriodeMs = stabilityMs / Math.sqrt((jumlah * (jumlah * jumlah - 1)) / 12);
  const jumlahKetukanLagu = (durasiSec * bpm) / 60;
  return (galatPeriodeMs * jumlahKetukanLagu) / 1000;
}

/** Isian BPM pemain ("118,5") menjadi angka satu desimal di 40 sampai 250, atau null bila tidak sah. */
export function bacaBpm(teks: string): number | null {
  const bersih = teks.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(bersih)) return null;
  const nilai = Math.round(Number(bersih) * 10) / 10;
  return nilai >= BPM_MIN && nilai <= BPM_MAKS ? nilai : null;
}

export interface FaseManual {
  firstBeatSec: number;
  stabilityMs: number;
  count: number;
}

/**
 * Fase ketukan untuk BPM yang diketahui: setiap ketukan diberi nomor dari ketukan pertama, lalu
 * titik awal grid adalah rata-rata sisa. Dipakai cara "Masukkan BPM sendiri".
 */
export function fasePadaBpm(ketukanSec: readonly number[], bpm: number): FaseManual | null {
  if (ketukanSec.length === 0 || !(bpm > 0)) return null;
  const periode = 60 / bpm;
  const awal = ketukanSec[0] as number;
  const sisa = ketukanSec.map((t) => t - Math.round((t - awal) / periode) * periode);
  const rata = sisa.reduce((s, x) => s + x, 0) / sisa.length;
  const ragam = sisa.reduce((s, x) => s + (x - rata) ** 2, 0) / sisa.length;
  return { firstBeatSec: rata, stabilityMs: Math.sqrt(ragam) * 1000, count: ketukanSec.length };
}

function median(nilai: readonly number[]): number {
  const urut = [...nilai].sort((a, b) => a - b);
  const tengah = urut.length >> 1;
  return urut.length % 2 === 1
    ? (urut[tengah] as number)
    : ((urut[tengah - 1] as number) + (urut[tengah] as number)) / 2;
}

function terdekat(urut: readonly number[], t: number): number | null {
  if (urut.length === 0) return null;
  let lo = 0;
  let hi = urut.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if ((urut[mid] as number) < t) lo = mid + 1;
    else hi = mid;
  }
  const kanan = urut[lo] as number;
  const kiri = lo > 0 ? (urut[lo - 1] as number) : kanan;
  return Math.abs(t - kiri) <= Math.abs(kanan - t) ? kiri : kanan;
}

/**
 * Geseran yang ditambahkan ke semua waktu analisis supaya sesuai ketukan pemain: median selisih
 * antara ketukan pemain dan ketukan analisis terdekat (06 bagian 8.4). Positif menggeser ke belakang.
 */
export function hitungGeser(
  ketukanSec: readonly number[],
  ketukanAnalisis: readonly number[],
): number {
  const selisih: number[] = [];
  for (const t of ketukanSec) {
    const dekat = terdekat(ketukanAnalisis, t);
    if (dekat !== null) selisih.push(t - dekat);
  }
  return selisih.length === 0 ? 0 : median(selisih);
}

/** Salinan analisis dengan semua waktu digeser. Ketukan yang jatuh di luar lagu dibuang bersama energinya. */
export function geserAnalisis(analisis: SongAnalysis, geserSec: number): SongAnalysis {
  const dalam = (t: number): boolean => t >= 0 && t < analisis.durationSec;
  const beats: number[] = [];
  const energy: number[] = [];
  analisis.beats.forEach((t, i) => {
    const baru = t + geserSec;
    if (!dalam(baru)) return;
    beats.push(baru);
    energy.push(analisis.energy[i] ?? 0.6);
  });
  const sections = analisis.sections.map((s, i) => ({
    ...s,
    t: i === 0 ? 0 : Math.max(0, s.t + geserSec),
  }));
  return {
    ...analisis,
    tempo: analisis.tempo.map((p, i) => ({ ...p, t: i === 0 ? 0 : Math.max(0, p.t + geserSec) })),
    beats,
    energy,
    downbeats: analisis.downbeats.map((t) => t + geserSec).filter(dalam),
    sections,
    events: analisis.events.map((e) => ({ ...e, t: e.t + geserSec })).filter((e) => dalam(e.t)),
  };
}

export interface MasukanVersi {
  durasiBerkasSec: number;
  durasiSpotifySec: number;
  bpmKetukan: number;
  bpmAnalisis: number;
}

/** true bila berkas lokal mungkin versi lain dari lagu Spotify (06 bagian 8.4). */
export function versiMungkinBeda(m: MasukanVersi): boolean {
  if (Math.abs(m.durasiBerkasSec - m.durasiSpotifySec) > SELISIH_DURASI_MAKS_SEC) return true;
  if (!(m.bpmAnalisis > 0)) return false;
  return Math.abs(m.bpmKetukan - m.bpmAnalisis) / m.bpmAnalisis > SELISIH_BPM_MAKS;
}

/** Detik ke teks Indonesia satu desimal, contoh 0,4. */
export function formatDetik(nilai: number): string {
  return nilai.toFixed(1).replace('.', ',');
}
