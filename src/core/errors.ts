// Kontrak bersama Fantastic Beat. Harus sama dengan docs/04-ARSITEKTUR.md Lampiran A.

export type ErrorCode =
  | 'spotify-belum-diatur'
  | 'spotify-login'
  | 'spotify-belum-terdaftar'
  | 'spotify-premium'
  | 'spotify-tanpa-perangkat'
  | 'spotify-batas-permintaan'
  | 'spotify-jaringan'
  | 'spotify-lagu-tidak-tersedia'
  | 'audio-terkunci'
  | 'audio-format'
  | 'analisis-gagal'
  | 'paket-rusak'
  | 'penyimpanan-penuh'
  | 'tidak-dikenal';

/** Galat dengan kode tetap dan pesan Indonesia yang siap ditampilkan ke pemain. */
export class AppError extends Error {
  readonly code: ErrorCode;

  constructor(code: ErrorCode, message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'AppError';
    this.code = code;
  }
}

export function isAppError(value: unknown): value is AppError {
  return value instanceof AppError;
}
