import { signal } from '@preact/signals';
import { spotifyMode } from '../../../../app/gameLogic';
import type { PlayRequest } from '../../../../app/types';
import type { Settings } from '../../../../core/settings';
import type { SpotifyDevice } from '../../../../core/types';

/** Pemutar Spotify yang dipilih pemain. Diingat sampai aplikasi ditutup (docs/03 bagian 13). */
export type PilihanPemutar = { mode: 'browser' } | { mode: 'connect'; device: SpotifyDevice };

export const pilihanPemutar = signal<PilihanPemutar | null>(null);

/**
 * Mode yang akan dipakai: pilihan pemain menang, lalu pengaturan pemutar. Browser yang tidak
 * didukung otomatis jatuh ke Spotify Connect, sama dengan aturan di GameController.
 */
export function modeEfektif(
  pilihan: PilihanPemutar | null,
  preferred: Settings['spotify']['preferredPlayer'],
  bisaBrowser: boolean,
): 'browser' | 'connect' {
  return spotifyMode(preferred, bisaBrowser, pilihan?.mode);
}

/** true bila pemain masih harus memilih perangkat sebelum lagu bisa diputar. */
export function butuhPilihPerangkat(
  pilihan: PilihanPemutar | null,
  preferred: Settings['spotify']['preferredPlayer'],
  bisaBrowser: boolean,
): boolean {
  const mode = modeEfektif(pilihan, preferred, bisaBrowser);
  return mode === 'connect' && !(pilihan?.mode === 'connect');
}

/** Bagian `spotify` dari PlayRequest sesuai pilihan pemain. */
export function permintaanSpotify(
  pilihan: PilihanPemutar | null,
  preferred: Settings['spotify']['preferredPlayer'],
  bisaBrowser: boolean,
): NonNullable<PlayRequest['spotify']> {
  const mode = modeEfektif(pilihan, preferred, bisaBrowser);
  if (mode === 'connect' && pilihan?.mode === 'connect') {
    return { mode, deviceId: pilihan.device.id };
  }
  return { mode };
}
