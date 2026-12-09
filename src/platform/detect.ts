import type { PlatformService } from '../core/services';

export type PlatformOs = PlatformService['os'];

/** Menerjemahkan nama platform dari Capacitor ke nilai os di kontrak. */
export function toPlatformOs(capacitorPlatform: string): PlatformOs {
  if (capacitorPlatform === 'ios' || capacitorPlatform === 'android') return capacitorPlatform;
  return 'web';
}

export interface MobileHints {
  userAgent: string;
  maxTouchPoints: number;
}

/**
 * Menebak apakah browser berjalan di HP atau tablet.
 * iPadOS 13 ke atas mengaku sebagai Macintosh, jadi titik sentuh ikut diperiksa.
 */
export function isMobileBrowser({ userAgent, maxTouchPoints }: MobileHints): boolean {
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(userAgent)) return true;
  return /Macintosh/.test(userAgent) && maxTouchPoints > 1;
}

/** Hanya tautan http dan https yang boleh dibuka di browser sistem. */
export function isWebUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

export type WebAudioSessionType = 'playback' | 'ambient';

/**
 * Tipe navigator.audioSession untuk mode sesi audio game.
 * playback tidak mengikuti sakelar senyap iPhone, ambient mau berbagi dengan aplikasi lain.
 */
export function audioSessionTypeFor(mode: 'mandiri' | 'campur'): WebAudioSessionType {
  return mode === 'mandiri' ? 'playback' : 'ambient';
}

/** Durasi getar web dalam ms, padanan gaya ringan dan sedang di Haptics native. */
export const VIBRATE_MS: Record<'ringan' | 'sedang', number> = { ringan: 10, sedang: 20 };
