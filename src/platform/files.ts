const FALLBACK_NAME = 'fantastic-beat.txt';
const MAX_NAME_LENGTH = 120;

/**
 * Membuat nama berkas aman untuk unduhan dan folder cache native.
 * Garis miring dan karakter kendali dibuang agar tidak bisa keluar dari folder tujuan.
 */
export function sanitizeFilename(name: string): string {
  const cleaned = name
    .normalize('NFC')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\.{2,}/g, '')
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+/, '');
  if (cleaned === '') return FALLBACK_NAME;
  if (cleaned.length <= MAX_NAME_LENGTH) return cleaned;
  const dot = cleaned.lastIndexOf('.');
  const ext = dot > 0 && cleaned.length - dot <= 10 ? cleaned.slice(dot) : '';
  return cleaned.slice(0, MAX_NAME_LENGTH - ext.length) + ext;
}

/** Tipe MIME berkas teks yang diekspor game (paket chart dan cadangan berbentuk JSON). */
export function textMimeType(filename: string): string {
  return /\.json$/i.test(filename) ? 'application/json' : 'text/plain';
}
