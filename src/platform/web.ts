import type { PlatformService } from '../core/services';
import {
  audioSessionTypeFor,
  isMobileBrowser,
  VIBRATE_MS,
  type WebAudioSessionType,
} from './detect';
import { sanitizeFilename, textMimeType } from './files';
import { createListenerSet } from './listeners';

// navigator.audioSession (Safari 16.4 ke atas) belum ada di lib.dom TypeScript.
interface AudioSessionLike {
  type: WebAudioSessionType | 'auto' | string;
}

type NavigatorExtras = Navigator & { audioSession?: AudioSessionLike };

/** Jeda sebelum jendela pilih berkas dianggap ditutup tanpa memilih, untuk browser tanpa event cancel. */
export const PICK_FOCUS_GRACE_MS = 1000;

/** Unduhan Blob dicabut setelah jeda agar browser sempat memulai unduhan. */
const REVOKE_DELAY_MS = 10_000;

/**
 * Bagian web yang juga dipakai versi native: pilih berkas audio memakai
 * input tersembunyi di semua platform (docs/04-ARSITEKTUR.md bagian 8).
 */
export function pickAudioFileWith(win: Window): Promise<File | null> {
  const doc = win.document;
  return new Promise<File | null>((resolve) => {
    const input = doc.createElement('input');
    input.type = 'file';
    input.accept = 'audio/*';
    input.style.position = 'fixed';
    input.style.left = '-9999px';
    input.setAttribute('aria-hidden', 'true');
    input.tabIndex = -1;

    let settled = false;
    let focusTimer: ReturnType<typeof setTimeout> | undefined;
    const finish = (file: File | null) => {
      if (settled) return;
      settled = true;
      if (focusTimer !== undefined) clearTimeout(focusTimer);
      win.removeEventListener('focus', onFocus);
      input.remove();
      resolve(file);
    };
    // Browser lama tidak mengirim event cancel. Fokus kembali ke jendela tanpa
    // change berarti pemain menutup pemilih berkas.
    const onFocus = () => {
      focusTimer = setTimeout(() => finish(input.files?.[0] ?? null), PICK_FOCUS_GRACE_MS);
    };

    input.addEventListener('change', () => finish(input.files?.[0] ?? null));
    input.addEventListener('cancel', () => finish(null));
    // Hanya dipasang bila event cancel tidak ada: di Android, change untuk berkas
    // dari penyimpanan awan bisa datang lebih dari satu detik setelah fokus kembali.
    if (!('oncancel' in input)) win.addEventListener('focus', onFocus);
    doc.body.appendChild(input);
    input.click();
  });
}

export function downloadTextWith(win: Window, filename: string, text: string): void {
  const name = sanitizeFilename(filename);
  const blob = new Blob([text], { type: `${textMimeType(name)};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = win.document.createElement('a');
  a.href = url;
  a.download = name;
  a.rel = 'noopener';
  a.style.display = 'none';
  win.document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS);
}

export function createWebPlatform(win: Window = window): PlatformService {
  const doc = win.document;
  const nav = win.navigator as NavigatorExtras;
  const background = createListenerSet<void>();
  const foreground = createListenerSet<void>();

  let wantAwake = false;
  let wakeLock: WakeLockSentinel | null = null;

  const requestWakeLock = async () => {
    if (!('wakeLock' in nav) || wakeLock) return;
    try {
      const sentinel = await nav.wakeLock.request('screen');
      // Pemain bisa mematikan permintaan selama request berjalan.
      if (!wantAwake) {
        await sentinel.release();
        return;
      }
      wakeLock = sentinel;
      sentinel.addEventListener('release', () => {
        if (wakeLock === sentinel) wakeLock = null;
      });
    } catch {
      // Browser menolak saat tab tersembunyi atau mode hemat daya; layar boleh meredup.
    }
  };

  doc.addEventListener('visibilitychange', () => {
    if (doc.visibilityState === 'hidden') {
      background.emit();
      return;
    }
    foreground.emit();
    // Wake lock otomatis dilepas browser saat tab disembunyikan, jadi diminta ulang.
    if (wantAwake) void requestWakeLock();
  });

  return {
    native: false,
    os: 'web',
    mobile: isMobileBrowser({ userAgent: nav.userAgent, maxTouchPoints: nav.maxTouchPoints ?? 0 }),

    async openExternal(url) {
      const opened = win.open(url, '_blank', 'noopener');
      // Pemblokir popup mengembalikan null; buka di tab yang sama sebagai gantinya.
      if (!opened) win.location.assign(url);
    },

    onDeepLink() {
      // Web tidak punya skema URL; login Spotify kembali lewat redirect halaman.
      return () => {};
    },

    haptic(kind) {
      if (typeof nav.vibrate === 'function') nav.vibrate(VIBRATE_MS[kind]);
    },

    async keepAwake(on) {
      wantAwake = on;
      if (on) {
        await requestWakeLock();
        return;
      }
      const current = wakeLock;
      wakeLock = null;
      if (current) await current.release().catch(() => {});
    },

    onBackground: (cb) => background.add(() => cb()),
    onForeground: (cb) => foreground.add(() => cb()),

    setAudioSessionMode(mode) {
      if (nav.audioSession) nav.audioSession.type = audioSessionTypeFor(mode);
    },

    hideSplash() {
      // Web tidak punya splash native.
    },

    pickAudioFile: () => pickAudioFileWith(win),

    async shareText(filename, text) {
      downloadTextWith(win, filename, text);
    },
  };
}
