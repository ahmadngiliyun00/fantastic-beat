import { signal } from '@preact/signals';

/** Pilihan tempat memutar lagu Spotify. Sama dengan bentuk PlayRequest.spotify ditambah nama untuk tampilan. */
export interface PerangkatPilihan {
  mode: 'browser' | 'connect';
  deviceId?: string;
  nama: string;
}

/**
 * Pilihan perangkat diingat sampai aplikasi ditutup (docs/03 bagian 13), jadi hanya disimpan di
 * memori. Layar lain bisa membacanya untuk mengisi PlayRequest.spotify.
 */
export const perangkatDipilih = signal<PerangkatPilihan | null>(null);
