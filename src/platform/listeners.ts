/** Kumpulan pendengar sederhana. Satu pendengar yang galat tidak menghentikan yang lain. */
export interface ListenerSet<T> {
  add(cb: (value: T) => void): () => void;
  emit(value: T): void;
  readonly size: number;
}

export function createListenerSet<T>(): ListenerSet<T> {
  const listeners = new Set<(value: T) => void>();
  return {
    add(cb) {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
    emit(value) {
      for (const cb of [...listeners]) {
        try {
          cb(value);
        } catch (err) {
          console.error('Pendengar platform galat:', err);
        }
      }
    },
    get size() {
      return listeners.size;
    },
  };
}

/** Jeda saat URL yang sama dianggap duplikat. */
export const DEEP_LINK_DEDUPE_MS = 2000;

/**
 * Penyaring deep link duplikat. Saat aplikasi dibuka dingin dari tautan,
 * URL yang sama bisa datang dari getLaunchUrl dan dari event appUrlOpen.
 * Kode otorisasi Spotify hanya boleh ditukar sekali, jadi duplikat dibuang.
 */
export function createDeepLinkFilter(now: () => number = Date.now): (url: string) => boolean {
  let lastUrl = '';
  let lastAt = Number.NEGATIVE_INFINITY;
  return (url) => {
    const t = now();
    if (url === lastUrl && t - lastAt < DEEP_LINK_DEDUPE_MS) return false;
    lastUrl = url;
    lastAt = t;
    return true;
  };
}
