import { PKCE_KEY, TOKEN_KEY } from './config';

export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export interface StoredToken {
  accessToken: string;
  refreshToken: string;
  /** Waktu kedaluwarsa access token, ms epoch (Date.now()). */
  expiresAt: number;
  scope: string;
}

export interface PkceRecord {
  verifier: string;
  state: string;
  redirectUri: string;
  createdAt: number;
}

/** Penyimpanan di memori untuk tes dan untuk lingkungan tanpa localStorage. */
export function memoryStorage(): KeyValueStorage {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

function readJson(storage: KeyValueStorage, key: string): Record<string, unknown> | null {
  const raw = storage.getItem(key);
  if (raw === null) return null;
  try {
    const value: unknown = JSON.parse(raw);
    return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function isToken(v: Record<string, unknown>): boolean {
  return (
    typeof v.accessToken === 'string' &&
    typeof v.refreshToken === 'string' &&
    typeof v.expiresAt === 'number' &&
    typeof v.scope === 'string'
  );
}

function isPkce(v: Record<string, unknown>): boolean {
  return (
    typeof v.verifier === 'string' &&
    typeof v.state === 'string' &&
    typeof v.redirectUri === 'string' &&
    typeof v.createdAt === 'number'
  );
}

export interface TokenStore {
  load(): StoredToken | null;
  save(token: StoredToken): void;
  clear(): void;
}

export function createTokenStore(storage: KeyValueStorage): TokenStore {
  return {
    load() {
      const v = readJson(storage, TOKEN_KEY);
      if (v !== null && isToken(v)) {
        return {
          accessToken: v.accessToken as string,
          refreshToken: v.refreshToken as string,
          expiresAt: v.expiresAt as number,
          scope: v.scope as string,
        };
      }
      // Isi rusak dibuang supaya status "tersambung" tidak menyesatkan.
      if (storage.getItem(TOKEN_KEY) !== null) storage.removeItem(TOKEN_KEY);
      return null;
    },
    save(token) {
      storage.setItem(TOKEN_KEY, JSON.stringify(token));
    },
    clear() {
      storage.removeItem(TOKEN_KEY);
    },
  };
}

export interface PkceStore {
  save(record: PkceRecord): void;
  /** Membaca lalu langsung menghapus, sehingga verifier dan state hanya bisa dipakai sekali. */
  take(): PkceRecord | null;
  clear(): void;
}

export function createPkceStore(storage: KeyValueStorage): PkceStore {
  return {
    save(record) {
      storage.setItem(PKCE_KEY, JSON.stringify(record));
    },
    take() {
      const v = readJson(storage, PKCE_KEY);
      storage.removeItem(PKCE_KEY);
      if (v === null || !isPkce(v)) return null;
      return {
        verifier: v.verifier as string,
        state: v.state as string,
        redirectUri: v.redirectUri as string,
        createdAt: v.createdAt as number,
      };
    },
    clear() {
      storage.removeItem(PKCE_KEY);
    },
  };
}
