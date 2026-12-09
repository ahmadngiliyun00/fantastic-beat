import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  LocalSongRecord,
  Profile,
  SaveSlotId,
  SavedGame,
  ScoreKey,
  ScoreRecord,
  SongAnalysis,
  SpotifyPrep,
} from '../core';

export const DB_NAME = 'fantastic-beat';
export const DB_VERSION = 1;
export const PROFILE_KEY = 'utama';

export interface StoredScore extends ScoreRecord {
  /** songId/difficulty/laneCount */
  id: string;
}

export interface StoredAnalysis {
  songId: string;
  analysis: SongAnalysis;
  updatedAt: number;
}

export interface StoredAudio {
  id: string;
  blob: Blob;
}

export interface FantasticBeatDB extends DBSchema {
  localSongs: { key: string; value: LocalSongRecord };
  localSongAudio: { key: string; value: StoredAudio };
  analyses: { key: string; value: StoredAnalysis };
  scores: { key: string; value: StoredScore; indexes: { songId: string } };
  // Kunci di luar nilai agar isi store sama persis dengan tipe kontrak (SavedGame, Profile).
  saves: { key: SaveSlotId; value: SavedGame };
  spotifyPrep: { key: string; value: SpotifyPrep };
  profile: { key: string; value: Profile };
}

export type StoreName =
  'localSongs' | 'localSongAudio' | 'analyses' | 'scores' | 'saves' | 'spotifyPrep' | 'profile';

export const ALL_STORES: StoreName[] = [
  'localSongs',
  'localSongAudio',
  'analyses',
  'scores',
  'saves',
  'spotifyPrep',
  'profile',
];

export type FantasticBeatDatabase = IDBPDatabase<FantasticBeatDB>;

export function scoreId(key: ScoreKey): string {
  return `${key.songId}/${key.difficulty}/${key.laneCount}`;
}

/**
 * Membuka basis data dan menjalankan migrasi bertahap. Setiap versi baru menambah satu blok
 * `if (oldVersion < N)` agar pemain yang melompati beberapa versi tetap dimigrasi berurutan.
 */
export function openFantasticBeatDb(handlers: {
  onBlocking: () => void;
  onTerminated: () => void;
}): Promise<FantasticBeatDatabase> {
  return openDB<FantasticBeatDB>(DB_NAME, DB_VERSION, {
    upgrade(db, oldVersion) {
      if (oldVersion < 1) {
        db.createObjectStore('localSongs', { keyPath: 'id' });
        db.createObjectStore('localSongAudio', { keyPath: 'id' });
        db.createObjectStore('analyses', { keyPath: 'songId' });
        const scores = db.createObjectStore('scores', { keyPath: 'id' });
        scores.createIndex('songId', 'songId');
        db.createObjectStore('saves');
        db.createObjectStore('spotifyPrep', { keyPath: 'trackId' });
        db.createObjectStore('profile');
      }
    },
    // Tab lain meminta versi lebih baru: tutup koneksi ini supaya upgrade di sana tidak macet.
    blocking() {
      handlers.onBlocking();
    },
    terminated() {
      handlers.onTerminated();
    },
  });
}
