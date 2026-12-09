import type { IDBPTransaction } from 'idb';
import {
  DIFFICULTIES,
  sha1Hex,
  type LocalSongRecord,
  type Profile,
  type SaveSlotId,
  type SavedGame,
  type ScoreRecord,
  type StorageService,
} from '../core';
import { BACKUP_FORMAT, BACKUP_VERSION, SAVE_SLOTS, parseBackup, type Backup } from './backup';
import {
  ALL_STORES,
  PROFILE_KEY,
  openFantasticBeatDb,
  scoreId,
  type FantasticBeatDB,
  type FantasticBeatDatabase,
  type StoreName,
  type StoredScore,
} from './db';
import { toStorageError } from './errors';
import { createSettingsStore } from './settings-store';

export { DB_NAME, DB_VERSION } from './db';
export { SETTINGS_KEY } from './settings-store';
export { BACKUP_FORMAT, BACKUP_VERSION } from './backup';

type WriteTx<S extends StoreName[]> = IDBPTransaction<FantasticBeatDB, S, 'readwrite'>;

/** songId kontrak untuk lagu lokal, sama dengan ChartMeta.songId ('lokal:<sha1>'). */
function localSongId(id: string): string {
  return `lokal:${id}`;
}

/**
 * Menandai promise permintaan sebagai tertangani. Bila transaksi batal, semua permintaan yang
 * tersisa ikut ditolak, padahal galat yang perlu dilaporkan cukup yang pertama.
 */
function quiet<T>(request: Promise<T>): Promise<T> {
  request.catch(() => undefined);
  return request;
}

function stripScoreId(stored: StoredScore): ScoreRecord {
  const { id: _id, ...record } = stored;
  return record;
}

function toStoredScore(record: ScoreRecord): StoredScore {
  return { ...record, id: scoreId(record) };
}

export function createStorageService(): StorageService {
  const settings = createSettingsStore();
  let dbPromise: Promise<FantasticBeatDatabase> | null = null;

  function resetConnection(): void {
    const pending = dbPromise;
    dbPromise = null;
    pending?.then((db) => db.close()).catch(() => undefined);
  }

  function getDb(): Promise<FantasticBeatDatabase> {
    if (!dbPromise) {
      dbPromise = openFantasticBeatDb({
        onBlocking: resetConnection,
        onTerminated: () => {
          dbPromise = null;
        },
      });
      // Pembukaan yang gagal tidak disimpan supaya panggilan berikutnya bisa mencoba lagi.
      dbPromise.catch(() => {
        dbPromise = null;
      });
    }
    return dbPromise;
  }

  async function read<T>(fn: (db: FantasticBeatDatabase) => Promise<T>): Promise<T> {
    try {
      return await fn(await getDb());
    } catch (error) {
      throw toStorageError(error);
    }
  }

  /**
   * Menjalankan penulisan dalam satu transaksi. Galat apa pun membatalkan transaksi supaya
   * tidak ada penulisan sebagian (misalnya rekaman lagu tersimpan tanpa audionya).
   * Di dalam fn jangan menunggu promise selain permintaan IndexedDB, karena transaksi
   * otomatis selesai begitu antrean permintaannya kosong.
   */
  async function write<S extends StoreName[], T>(
    stores: S,
    fn: (tx: WriteTx<S>) => Promise<T>,
  ): Promise<T> {
    let tx: WriteTx<S> | null = null;
    try {
      const db = await getDb();
      tx = db.transaction(stores, 'readwrite');
      const done = tx.done;
      // Penolakan tx.done ditangani di blok catch; ini hanya mencegah peringatan promise tak tertangani.
      done.catch(() => undefined);
      const result = await fn(tx);
      await done;
      return result;
    } catch (error) {
      if (tx) {
        try {
          tx.abort();
        } catch {
          // Transaksi sudah selesai atau sudah dibatalkan oleh browser.
        }
      }
      throw toStorageError(error);
    }
  }

  return {
    async init() {
      await read(async () => undefined);
    },

    async addLocalSong(file, meta) {
      let buffer: ArrayBuffer;
      let id: string;
      try {
        buffer = await file.arrayBuffer();
        id = await sha1Hex(buffer);
      } catch (error) {
        throw toStorageError(error);
      }
      const blob = new Blob([buffer], { type: file.type });
      return write(['localSongs', 'localSongAudio'], async (tx) => {
        const songs = tx.objectStore('localSongs');
        const existing = await songs.get(id);
        const record: LocalSongRecord = {
          id,
          title: meta.title,
          artist: meta.artist,
          durationSec: meta.durationSec,
          mime: file.type,
          size: file.size,
          // Berkas yang sama dipilih ulang tetap di posisi lamanya di daftar.
          addedAt: existing?.addedAt ?? Date.now(),
        };
        await Promise.all([
          quiet(songs.put(record)),
          quiet(tx.objectStore('localSongAudio').put({ id, blob })),
        ]);
        return record;
      });
    },

    listLocalSongs() {
      return read(async (db) => {
        const songs = await db.getAll('localSongs');
        return songs.sort((a, b) => b.addedAt - a.addedAt);
      });
    },

    getLocalSongAudio(id) {
      return read(async (db) => (await db.get('localSongAudio', id))?.blob ?? null);
    },

    deleteLocalSong(id) {
      // Rekor sengaja dibiarkan: berkas yang sama dipilih lagi menghasilkan id yang sama.
      return write(['localSongs', 'localSongAudio', 'analyses'], async (tx) => {
        const analyses = tx.objectStore('analyses');
        await Promise.all([
          quiet(tx.objectStore('localSongs').delete(id)),
          quiet(tx.objectStore('localSongAudio').delete(id)),
          quiet(analyses.delete(localSongId(id))),
          quiet(analyses.delete(id)),
        ]);
      });
    },

    getAnalysis(songId) {
      return read(async (db) => (await db.get('analyses', songId))?.analysis ?? null);
    },

    putAnalysis(songId, analysis) {
      return write(['analyses'], async (tx) => {
        await tx.objectStore('analyses').put({ songId, analysis, updatedAt: Date.now() });
      });
    },

    getBest(key) {
      return read(async (db) => {
        const stored = await db.get('scores', scoreId(key));
        return stored ? stripScoreId(stored) : null;
      });
    },

    putScore(record) {
      return write(['scores'], async (tx) => {
        const store = tx.objectStore('scores');
        const current = await store.get(scoreId(record));
        if (current && record.score <= current.score) return { isBest: false };
        await store.put(toStoredScore(record));
        return { isBest: true };
      });
    },

    listScores(songId) {
      return read(async (db) => {
        const stored = await db.getAllFromIndex('scores', 'songId', songId);
        return stored
          .map(stripScoreId)
          .sort(
            (a, b) =>
              DIFFICULTIES.indexOf(a.difficulty) - DIFFICULTIES.indexOf(b.difficulty) ||
              a.laneCount - b.laneCount,
          );
      });
    },

    saveGame(slot, data) {
      return write(['saves'], async (tx) => {
        await tx.objectStore('saves').put(data, slot);
      });
    },

    loadGame(slot) {
      return read(async (db) => (await db.get('saves', slot)) ?? null);
    },

    listSaves() {
      return read(async (db) => {
        const tx = db.transaction('saves', 'readonly');
        const entries: Array<{ slot: SaveSlotId; data: SavedGame }> = [];
        for await (const cursor of tx.store) {
          entries.push({ slot: cursor.key, data: cursor.value });
        }
        await tx.done;
        return entries.sort((a, b) => SAVE_SLOTS.indexOf(a.slot) - SAVE_SLOTS.indexOf(b.slot));
      });
    },

    deleteSave(slot) {
      return write(['saves'], async (tx) => {
        await tx.objectStore('saves').delete(slot);
      });
    },

    getSpotifyPrep(trackId) {
      return read(async (db) => (await db.get('spotifyPrep', trackId)) ?? null);
    },

    putSpotifyPrep(prep) {
      return write(['spotifyPrep'], async (tx) => {
        await tx.objectStore('spotifyPrep').put(prep);
      });
    },

    loadSettings() {
      return settings.load();
    },

    saveSettings(next) {
      settings.save(next);
    },

    loadProfile() {
      return read(async (db) => (await db.get('profile', PROFILE_KEY)) ?? null);
    },

    saveProfile(profile: Profile) {
      return write(['profile'], async (tx) => {
        await tx.objectStore('profile').put(profile, PROFILE_KEY);
      });
    },

    exportAll() {
      return read(async (db) => {
        const tx = db.transaction(['profile', 'scores', 'saves', 'spotifyPrep'], 'readonly');
        const savesStore = tx.objectStore('saves');
        const [profile, scores, slots, saveData, spotifyPrep] = await Promise.all([
          tx.objectStore('profile').get(PROFILE_KEY),
          tx.objectStore('scores').getAll(),
          savesStore.getAllKeys(),
          savesStore.getAll(),
          tx.objectStore('spotifyPrep').getAll(),
        ]);
        await tx.done;
        const backup: Backup = {
          format: BACKUP_FORMAT,
          version: BACKUP_VERSION,
          exportedAt: Date.now(),
          settings: settings.load(),
          profile: profile ?? null,
          scores: scores.map(stripScoreId),
          // getAllKeys dan getAll pada store yang sama mengembalikan urutan kunci yang sama.
          saves: slots.map((slot, i) => ({ slot, data: saveData[i] as SavedGame })),
          spotifyPrep,
        };
        return JSON.stringify(backup);
      });
    },

    async importAll(json) {
      const backup = parseBackup(json);
      await write(['profile', 'scores', 'saves', 'spotifyPrep'], async (tx) => {
        const profile = tx.objectStore('profile');
        const scores = tx.objectStore('scores');
        const saves = tx.objectStore('saves');
        const prep = tx.objectStore('spotifyPrep');
        await Promise.all([profile, scores, saves, prep].map((store) => quiet(store.clear())));
        await Promise.all([
          backup.profile ? quiet(profile.put(backup.profile, PROFILE_KEY)) : undefined,
          ...backup.scores.map((record) => quiet(scores.put(toStoredScore(record)))),
          ...backup.saves.map(({ slot, data }) => quiet(saves.put(data, slot))),
          ...backup.spotifyPrep.map((item) => quiet(prep.put(item))),
        ]);
      });
      // Pengaturan ditulis setelah transaksi berhasil agar impor gagal tidak mengubah apa pun.
      settings.save(backup.settings);
    },

    async clearAll() {
      await write(ALL_STORES, async (tx) => {
        await Promise.all(ALL_STORES.map((name) => quiet(tx.objectStore(name).clear())));
      });
      settings.clear();
    },
  };
}
