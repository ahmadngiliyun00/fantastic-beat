import type { StorageService } from '../../../../core/services';
import { BACKUP_FORMAT } from '../../../../storage/backup';

// Pekerjaan data layar Pengaturan > Data yang tidak punya API sendiri di StorageService:
// menghitung persiapan ketukan Spotify dan menghapusnya, lewat cadangan JSON.

export interface RingkasanData {
  lagu: number;
  simpanan: number;
  persiapan: number;
  /** MB terpakai menurut navigator.storage.estimate(), null bila tidak tersedia. */
  mb: number | null;
}

function jumlahPersiapan(json: string): number {
  const data: unknown = JSON.parse(json);
  if (typeof data !== 'object' || data === null) return 0;
  const daftar = (data as { spotifyPrep?: unknown }).spotifyPrep;
  return Array.isArray(daftar) ? daftar.length : 0;
}

export async function hitungPersiapan(storage: StorageService): Promise<number> {
  return jumlahPersiapan(await storage.exportAll());
}

/**
 * StorageService tidak punya penghapus persiapan ketukan. Cadangan dibaca, daftar persiapannya
 * dikosongkan, lalu dipulihkan; isi lain sama persis dengan sebelumnya.
 */
export async function hapusSemuaPersiapan(storage: StorageService): Promise<void> {
  const data: unknown = JSON.parse(await storage.exportAll());
  if (typeof data !== 'object' || data === null) return;
  await storage.importAll(JSON.stringify({ ...data, spotifyPrep: [] }));
}

async function perkiraanMb(): Promise<number | null> {
  try {
    const perkiraan = await navigator.storage?.estimate?.();
    if (!perkiraan || typeof perkiraan.usage !== 'number') return null;
    return Math.max(1, Math.round(perkiraan.usage / (1024 * 1024)));
  } catch {
    return null;
  }
}

export async function bacaRingkasan(storage: StorageService): Promise<RingkasanData> {
  const [lagu, simpanan, persiapan, mb] = await Promise.all([
    storage.listLocalSongs(),
    storage.listSaves(),
    hitungPersiapan(storage),
    perkiraanMb(),
  ]);
  return { lagu: lagu.length, simpanan: simpanan.length, persiapan, mb };
}

/** Tanggal lokal untuk nama berkas, contoh 2026-12-10. */
export function tanggalBerkas(sekarang: Date): string {
  const dua = (n: number): string => String(n).padStart(2, '0');
  return `${sekarang.getFullYear()}-${dua(sekarang.getMonth() + 1)}-${dua(sekarang.getDate())}`;
}

/** true bila teks adalah JSON dengan penanda format cadangan Fantastic Beat. Isi lengkapnya diperiksa importAll. */
export function tampakSepertiCadangan(teks: string): boolean {
  try {
    const data: unknown = JSON.parse(teks);
    return (
      typeof data === 'object' &&
      data !== null &&
      (data as { format?: unknown }).format === BACKUP_FORMAT
    );
  } catch {
    return false;
  }
}
