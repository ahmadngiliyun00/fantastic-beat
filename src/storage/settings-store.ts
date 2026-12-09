import { migrateSettings, type Settings } from '../core';
import { isQuotaError, toStorageError } from './errors';

export const SETTINGS_KEY = 'fb.settings.v1';
/** Semua kunci localStorage milik aplikasi berawalan ini (pengaturan, token, dan PKCE Spotify). */
export const LOCAL_KEY_PREFIX = 'fb.';

/**
 * localStorage bisa tidak ada (Node, worker) atau melempar SecurityError saat diakses
 * (cookie diblokir, mode privat lama), jadi aksesnya selalu dibungkus.
 */
export function getLocalStorage(): Storage | null {
  try {
    const storage = globalThis.localStorage;
    return storage ?? null;
  } catch {
    return null;
  }
}

export interface SettingsStore {
  load(): Settings;
  save(settings: Settings): void;
  clear(): void;
}

export function createSettingsStore(): SettingsStore {
  // Salinan di memori menjaga pengaturan tetap berlaku selama sesi bila localStorage tidak bisa dipakai.
  let memory: Settings | null = null;

  return {
    load() {
      const storage = getLocalStorage();
      if (storage) {
        try {
          const text = storage.getItem(SETTINGS_KEY);
          if (text !== null) return migrateSettings(JSON.parse(text));
        } catch {
          // JSON rusak atau akses ditolak: jatuh ke salinan memori atau bawaan.
        }
      }
      return memory ? migrateSettings(memory) : migrateSettings(undefined);
    },
    save(settings) {
      const clean = migrateSettings(settings);
      memory = clean;
      const storage = getLocalStorage();
      if (!storage) return;
      try {
        storage.setItem(SETTINGS_KEY, JSON.stringify(clean));
      } catch (error) {
        // Hanya kuota penuh yang perlu diketahui pemain; penolakan akses lain cukup memakai memori.
        if (isQuotaError(error)) throw toStorageError(error);
      }
    },
    clear() {
      memory = null;
      const storage = getLocalStorage();
      if (!storage) return;
      try {
        const keys: string[] = [];
        for (let i = 0; i < storage.length; i++) {
          const key = storage.key(i);
          if (key !== null && key.startsWith(LOCAL_KEY_PREFIX)) keys.push(key);
        }
        keys.forEach((key) => storage.removeItem(key));
      } catch {
        // Tidak ada yang bisa dihapus bila akses ditolak.
      }
    },
  };
}
