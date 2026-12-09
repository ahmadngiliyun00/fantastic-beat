import { AppError, type ErrorCode } from '../../core';

export type SpotifyErrorCode = Extract<ErrorCode, `spotify-${string}`>;

// Teks disalin dari 03-LAYAR-DAN-ALUR.md bagian Pesan galat; T14 memindahkannya ke src/ui/teks.ts.
const MESSAGES: Record<SpotifyErrorCode, string> = {
  'spotify-belum-diatur':
    'Spotify belum diatur di aplikasi ini. Isi Client ID di Pengaturan > Akun dan Koneksi.',
  'spotify-login': 'Login Spotify tidak selesai. Coba sambungkan lagi.',
  'spotify-belum-terdaftar':
    'Akun Spotify ini belum terdaftar di aplikasi. Minta pemilik aplikasi menambahkan email Spotify-mu di dashboard developer.',
  'spotify-premium':
    'Spotify menolak memutar lagu dari akun ini. Memutar lagu Spotify di game ini butuh akun Premium. Lagu bawaan dan lagu dari perangkatmu tetap bisa dimainkan.',
  'spotify-tanpa-perangkat':
    'Tidak ada perangkat Spotify yang aktif. Buka aplikasi Spotify, putar lagu apa saja sebentar, lalu muat ulang daftar perangkat.',
  'spotify-batas-permintaan':
    'Spotify sedang membatasi permintaan. Tunggu {detik} detik, lalu coba lagi.',
  'spotify-jaringan': 'Spotify tidak bisa dihubungi. Periksa koneksi internetmu, lalu coba lagi.',
  'spotify-lagu-tidak-tersedia': 'Lagu ini tidak bisa diputar dari akunmu. Pilih lagu lain.',
};

const QUOTA_MESSAGE =
  'Kuota Spotify untuk aplikasi ini habis untuk sementara. Coba lagi nanti. Lagu bawaan dan lagu dari perangkatmu tetap bisa dimainkan.';

export function spotifyError(code: SpotifyErrorCode, cause?: unknown): AppError {
  return new AppError(code, MESSAGES[code].replace('{detik}', '1'), { cause });
}

export function rateLimitError(retryAfterSec: number): AppError {
  const seconds = Math.max(1, Math.ceil(retryAfterSec));
  return new AppError(
    'spotify-batas-permintaan',
    MESSAGES['spotify-batas-permintaan'].replace('{detik}', String(seconds)),
  );
}

export function quotaError(): AppError {
  return new AppError('spotify-batas-permintaan', QUOTA_MESSAGE);
}
