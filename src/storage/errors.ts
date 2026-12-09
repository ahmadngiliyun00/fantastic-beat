import { AppError } from '../core';

// Teks sama dengan tabel Pesan galat di docs/03-LAYAR-DAN-ALUR.md. Dipindah ke src/ui/teks.ts
// saat berkas itu dibuat (T14).
export const MESSAGE_FULL =
  'Ruang penyimpanan di perangkat ini penuh. Hapus lagu lokal yang tidak kamu mainkan di tab Lokal.';
export const MESSAGE_UNKNOWN =
  'Ada yang tidak beres. Coba lagi. Kalau terulang, kabari pemilik aplikasi dan sebutkan langkah terakhirmu.';
export const MESSAGE_BAD_BACKUP =
  'Berkas ini bukan cadangan Fantastic Beat yang utuh. Data lamamu tidak diubah.';

// Nama dan kode lama dipertahankan karena Firefox lama dan WebKit memakai nama berbeda.
const QUOTA_NAMES = new Set(['QuotaExceededError', 'NS_ERROR_DOM_QUOTA_REACHED']);
const QUOTA_CODES = new Set([22, 1014]);

export function isQuotaError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const { name, code } = error as { name?: unknown; code?: unknown };
  return (
    (typeof name === 'string' && QUOTA_NAMES.has(name)) ||
    (typeof code === 'number' && QUOTA_CODES.has(code))
  );
}

/** Mengubah galat IndexedDB atau localStorage menjadi AppError yang siap ditampilkan. */
export function toStorageError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  if (isQuotaError(error)) return new AppError('penyimpanan-penuh', MESSAGE_FULL, { cause: error });
  return new AppError('tidak-dikenal', MESSAGE_UNKNOWN, { cause: error });
}

export function badBackup(cause?: unknown): AppError {
  return new AppError('paket-rusak', MESSAGE_BAD_BACKUP, { cause });
}
