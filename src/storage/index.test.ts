import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { openDB } from 'idb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AppError,
  DEFAULT_SETTINGS,
  sha1Hex,
  type Profile,
  type SavedGame,
  type ScoreRecord,
  type SongAnalysis,
  type SpotifyPrep,
  type StorageService,
} from '../core';
import { DB_NAME, DB_VERSION, SETTINGS_KEY, createStorageService } from './index';

class MemoryStorage implements Storage {
  private data = new Map<string, string>();
  get length(): number {
    return this.data.size;
  }
  clear(): void {
    this.data.clear();
  }
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  key(index: number): string | null {
    return [...this.data.keys()][index] ?? null;
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
  setItem(key: string, value: string): void {
    this.data.set(key, String(value));
  }
}

function quotaError(): DOMException {
  return new DOMException('Kuota habis', 'QuotaExceededError');
}

function makeScore(overrides: Partial<ScoreRecord> = {}): ScoreRecord {
  return {
    songId: 'bawaan:orbit-neon',
    difficulty: 'mudah',
    laneCount: 4,
    title: 'Orbit Neon',
    score: 1000,
    accuracy: 0.9,
    maxCombo: 50,
    grade: 'A',
    fullCombo: false,
    allPerfect: false,
    counts: { sempurna: 40, bagus: 5, oke: 3, meleset: 2 },
    loadout: { characterId: 'nara', guitarId: 'komet' },
    assisted: false,
    playedAt: 1_700_000_000_000,
    ...overrides,
  };
}

function makeSave(overrides: Partial<SavedGame> = {}): SavedGame {
  return {
    song: { source: 'bawaan', id: 'orbit-neon' },
    title: 'Orbit Neon',
    difficulty: 'sedang',
    laneCount: 5,
    loadout: { characterId: 'bimo', guitarId: 'petir' },
    snapshot: {
      version: 1,
      t: 12.5,
      state: {
        score: 300,
        combo: 4,
        maxCombo: 10,
        multiplier: 1,
        multiplierProgress: 0.4,
        energy: 20,
        life: 80,
        counts: { sempurna: 8, bagus: 1, oke: 0, meleset: 1 },
        accuracy: 0.9,
        skillActive: null,
        skillActiveUntil: null,
        shieldCharges: 0,
        failed: false,
        finished: false,
        judgedCount: 10,
        totalNotes: 100,
        t: 12.5,
      },
      noteStatuses: ['kena', 'meleset', 'menunggu'],
      assisted: false,
    },
    savedAt: 1_700_000_000_000,
    ...overrides,
  };
}

function makeAnalysis(): SongAnalysis {
  return {
    version: 1,
    durationSec: 120,
    tempo: [{ t: 0, bpm: 120 }],
    beats: [0, 0.5, 1],
    downbeats: [0],
    beatsPerBar: 4,
    sections: [{ t: 0, label: 'intro' }],
    events: [{ t: 0, dur: 0, layer: 'kick', strength: 1 }],
    energy: [0.2, 0.4, 0.6],
    origin: 'analisis',
    generator: 'analisis@1',
  };
}

function makePrep(overrides: Partial<SpotifyPrep> = {}): SpotifyPrep {
  return {
    trackId: 'trk1',
    bpm: 128,
    firstBeatSec: 0.42,
    beatsPerBar: 4,
    source: 'ketuk',
    updatedAt: 1_700_000_000_000,
    ...overrides,
  };
}

function makeProfile(overrides: Partial<Profile> = {}): Profile {
  return {
    name: 'Ahmad',
    createdAt: 1_700_000_000_000,
    loadout: { characterId: 'zuzu', guitarId: 'aurora' },
    tutorialDone: true,
    photosensitivityAcknowledged: true,
    ...overrides,
  };
}

function makeFile(bytes: number[], name = 'lagu.mp3', type = 'audio/mpeg'): File {
  return new File([new Uint8Array(bytes)], name, { type });
}

async function expectAppError(promise: Promise<unknown>, code: AppError['code']): Promise<void> {
  const error: unknown = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(AppError);
  expect((error as AppError).code).toBe(code);
}

let storage: StorageService;
let local: MemoryStorage;

beforeEach(async () => {
  // Pabrik baru per tes supaya setiap tes mulai dari basis data kosong.
  vi.stubGlobal('indexedDB', new IDBFactory());
  local = new MemoryStorage();
  vi.stubGlobal('localStorage', local);
  storage = createStorageService();
  await storage.init();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('init dan skema', () => {
  it('membuat basis data versi 1 dengan tujuh store dan indeks songId', async () => {
    const db = await openDB(DB_NAME, DB_VERSION);
    expect(db.version).toBe(1);
    expect([...db.objectStoreNames].sort()).toEqual(
      [
        'analyses',
        'localSongAudio',
        'localSongs',
        'profile',
        'saves',
        'scores',
        'spotifyPrep',
      ].sort(),
    );
    const tx = db.transaction('scores');
    expect(tx.store.keyPath).toBe('id');
    expect([...tx.store.indexNames]).toEqual(['songId']);
    await tx.done;
    db.close();
  });

  it('aman dipanggil berulang dan metode bekerja tanpa init lebih dulu', async () => {
    await storage.init();
    const fresh = createStorageService();
    await expect(fresh.loadProfile()).resolves.toBeNull();
  });

  it('membuka ulang basis data versi 1 yang sudah ada tanpa kehilangan data', async () => {
    await storage.saveProfile(makeProfile());
    const other = createStorageService();
    await other.init();
    await expect(other.loadProfile()).resolves.toEqual(makeProfile());
  });

  it('galat pembukaan menjadi AppError tidak-dikenal', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const broken = createStorageService();
    await expectAppError(broken.init(), 'tidak-dikenal');
  });
});

describe('lagu lokal', () => {
  it('addLocalSong memakai sha1 isi berkas sebagai id dan menyimpan audio terpisah', async () => {
    const bytes = [1, 2, 3, 4, 5];
    const expectedId = await sha1Hex(new Uint8Array(bytes));
    vi.spyOn(Date, 'now').mockReturnValue(5000);

    const record = await storage.addLocalSong(makeFile(bytes), {
      title: 'Lagu A',
      artist: 'Penyanyi',
      durationSec: 180,
    });

    expect(record).toEqual({
      id: expectedId,
      title: 'Lagu A',
      artist: 'Penyanyi',
      durationSec: 180,
      mime: 'audio/mpeg',
      size: 5,
      addedAt: 5000,
    });
    const listed = await storage.listLocalSongs();
    expect(listed).toEqual([record]);
    expect(listed[0]).not.toHaveProperty('blob');

    const blob = await storage.getLocalSongAudio(expectedId);
    expect(blob).not.toBeNull();
    expect(blob?.type).toBe('audio/mpeg');
    expect([...new Uint8Array(await blob!.arrayBuffer())]).toEqual(bytes);
  });

  it('berkas yang sama menghasilkan id yang sama dan mempertahankan addedAt', async () => {
    const now = vi.spyOn(Date, 'now').mockReturnValue(1000);
    const first = await storage.addLocalSong(makeFile([9, 9]), {
      title: 'Lama',
      artist: 'X',
      durationSec: 10,
    });
    now.mockReturnValue(2000);
    const second = await storage.addLocalSong(makeFile([9, 9], 'nama-lain.mp3'), {
      title: 'Baru',
      artist: 'X',
      durationSec: 10,
    });
    expect(second.id).toBe(first.id);
    expect(second.addedAt).toBe(1000);
    expect(await storage.listLocalSongs()).toEqual([second]);
  });

  it('listLocalSongs mengurutkan dari yang terbaru', async () => {
    const now = vi.spyOn(Date, 'now');
    now.mockReturnValue(1000);
    const a = await storage.addLocalSong(makeFile([1]), { title: 'A', artist: '', durationSec: 1 });
    now.mockReturnValue(3000);
    const b = await storage.addLocalSong(makeFile([2]), { title: 'B', artist: '', durationSec: 1 });
    now.mockReturnValue(2000);
    const c = await storage.addLocalSong(makeFile([3]), { title: 'C', artist: '', durationSec: 1 });
    expect((await storage.listLocalSongs()).map((s) => s.id)).toEqual([b.id, c.id, a.id]);
  });

  it('getLocalSongAudio mengembalikan null untuk id yang tidak ada', async () => {
    await expect(storage.getLocalSongAudio('tidak-ada')).resolves.toBeNull();
  });

  it('deleteLocalSong menghapus rekaman, audio, dan analisisnya tetapi rekor tetap', async () => {
    const song = await storage.addLocalSong(makeFile([7, 7, 7]), {
      title: 'Hapus',
      artist: '',
      durationSec: 5,
    });
    const songId = `lokal:${song.id}`;
    await storage.putAnalysis(songId, makeAnalysis());
    await storage.putScore(makeScore({ songId }));

    await storage.deleteLocalSong(song.id);

    await expect(storage.listLocalSongs()).resolves.toEqual([]);
    await expect(storage.getLocalSongAudio(song.id)).resolves.toBeNull();
    await expect(storage.getAnalysis(songId)).resolves.toBeNull();
    await expect(storage.listScores(songId)).resolves.toHaveLength(1);
  });

  it('penyimpanan audio yang gagal tidak meninggalkan rekaman lagu tanpa audio', async () => {
    const original = IDBObjectStore.prototype.put;
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (
      this: IDBObjectStore,
      ...args: Parameters<IDBObjectStore['put']>
    ) {
      if (this.name === 'localSongAudio') throw quotaError();
      return original.apply(this, args);
    });

    await expectAppError(
      storage.addLocalSong(makeFile([4, 4]), { title: 'Penuh', artist: '', durationSec: 1 }),
      'penyimpanan-penuh',
    );
    vi.restoreAllMocks();
    await expect(storage.listLocalSongs()).resolves.toEqual([]);
  });
});

describe('analisis', () => {
  it('putAnalysis lalu getAnalysis mengembalikan analisis, null bila belum ada', async () => {
    await expect(storage.getAnalysis('lokal:abc')).resolves.toBeNull();
    await storage.putAnalysis('lokal:abc', makeAnalysis());
    await expect(storage.getAnalysis('lokal:abc')).resolves.toEqual(makeAnalysis());
  });

  it('putAnalysis menimpa analisis lama', async () => {
    await storage.putAnalysis('lokal:abc', makeAnalysis());
    const updated = { ...makeAnalysis(), durationSec: 99 };
    await storage.putAnalysis('lokal:abc', updated);
    await expect(storage.getAnalysis('lokal:abc')).resolves.toEqual(updated);
  });
});

describe('rekor', () => {
  const key = { songId: 'bawaan:orbit-neon', difficulty: 'mudah', laneCount: 4 } as const;

  it('skor pertama menjadi rekor', async () => {
    await expect(storage.getBest(key)).resolves.toBeNull();
    await expect(storage.putScore(makeScore())).resolves.toEqual({ isBest: true });
    await expect(storage.getBest(key)).resolves.toEqual(makeScore());
  });

  it('skor lebih rendah atau sama tidak mengganti rekor', async () => {
    await storage.putScore(makeScore({ score: 1000, grade: 'A' }));
    await expect(storage.putScore(makeScore({ score: 900, grade: 'B' }))).resolves.toEqual({
      isBest: false,
    });
    await expect(storage.putScore(makeScore({ score: 1000, grade: 'S' }))).resolves.toEqual({
      isBest: false,
    });
    const best = await storage.getBest(key);
    expect(best?.score).toBe(1000);
    expect(best?.grade).toBe('A');
  });

  it('skor lebih tinggi mengganti rekor', async () => {
    await storage.putScore(makeScore({ score: 1000 }));
    await expect(storage.putScore(makeScore({ score: 1500, grade: 'S' }))).resolves.toEqual({
      isBest: true,
    });
    expect((await storage.getBest(key))?.score).toBe(1500);
  });

  it('kunci rekor terpisah per tingkat kesulitan dan jumlah lajur', async () => {
    await storage.putScore(makeScore({ score: 5000 }));
    await expect(storage.putScore(makeScore({ score: 10, laneCount: 5 }))).resolves.toEqual({
      isBest: true,
    });
    await expect(storage.putScore(makeScore({ score: 10, difficulty: 'ahli' }))).resolves.toEqual({
      isBest: true,
    });
    expect((await storage.getBest({ ...key, laneCount: 5 }))?.score).toBe(10);
  });

  it('getBest tidak membocorkan kunci internal', async () => {
    await storage.putScore(makeScore());
    expect(await storage.getBest(key)).not.toHaveProperty('id');
  });

  it('listScores hanya lagu yang diminta, urut kesulitan lalu jumlah lajur', async () => {
    await storage.putScore(makeScore({ difficulty: 'ahli', laneCount: 4 }));
    await storage.putScore(makeScore({ difficulty: 'mudah', laneCount: 5 }));
    await storage.putScore(makeScore({ difficulty: 'mudah', laneCount: 4 }));
    await storage.putScore(makeScore({ songId: 'bawaan:lain' }));

    const list = await storage.listScores('bawaan:orbit-neon');
    expect(list.map((s) => `${s.difficulty}/${s.laneCount}`)).toEqual([
      'mudah/4',
      'mudah/5',
      'ahli/4',
    ]);
    expect(list[0]).not.toHaveProperty('id');
    await expect(storage.listScores('tidak-ada')).resolves.toEqual([]);
  });
});

describe('simpanan', () => {
  it('saveGame, loadGame, dan deleteSave per slot', async () => {
    await expect(storage.loadGame('slot-1')).resolves.toBeNull();
    await storage.saveGame('slot-1', makeSave());
    await expect(storage.loadGame('slot-1')).resolves.toEqual(makeSave());
    await storage.saveGame('slot-1', makeSave({ title: 'Ditimpa' }));
    expect((await storage.loadGame('slot-1'))?.title).toBe('Ditimpa');
    await storage.deleteSave('slot-1');
    await expect(storage.loadGame('slot-1')).resolves.toBeNull();
  });

  it('listSaves mengembalikan semua slot berurutan', async () => {
    await storage.saveGame('slot-3', makeSave({ title: 'Tiga' }));
    await storage.saveGame('otomatis', makeSave({ title: 'Otomatis' }));
    await storage.saveGame('slot-1', makeSave({ title: 'Satu' }));
    const saves = await storage.listSaves();
    expect(saves.map((s) => [s.slot, s.data.title])).toEqual([
      ['otomatis', 'Otomatis'],
      ['slot-1', 'Satu'],
      ['slot-3', 'Tiga'],
    ]);
  });

  it('kuota penuh saat menyimpan menjadi AppError penyimpanan-penuh', async () => {
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => {
      throw quotaError();
    });
    const error = await storage.saveGame('otomatis', makeSave()).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe('penyimpanan-penuh');
    expect((error as AppError).message).toContain('penuh');
  });

  it('galat lain menjadi AppError tidak-dikenal', async () => {
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => {
      throw new DOMException('rusak', 'DataError');
    });
    await expectAppError(storage.saveGame('otomatis', makeSave()), 'tidak-dikenal');
  });
});

describe('persiapan Spotify', () => {
  it('putSpotifyPrep lalu getSpotifyPrep, null bila belum ada', async () => {
    await expect(storage.getSpotifyPrep('trk1')).resolves.toBeNull();
    const prep = makePrep({ source: 'pasangan-lokal', analysis: makeAnalysis() });
    await storage.putSpotifyPrep(prep);
    await expect(storage.getSpotifyPrep('trk1')).resolves.toEqual(prep);
  });
});

describe('profil', () => {
  it('loadProfile null sebelum disimpan, lalu mengembalikan profil tersimpan', async () => {
    await expect(storage.loadProfile()).resolves.toBeNull();
    await storage.saveProfile(makeProfile());
    await expect(storage.loadProfile()).resolves.toEqual(makeProfile());
    await storage.saveProfile(makeProfile({ name: 'Baru' }));
    expect((await storage.loadProfile())?.name).toBe('Baru');
  });
});

describe('pengaturan', () => {
  it('loadSettings mengembalikan bawaan bila belum ada yang disimpan', () => {
    expect(storage.loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('saveSettings menulis ke fb.settings.v1 dan loadSettings membacanya', () => {
    const next = {
      ...DEFAULT_SETTINGS,
      audio: { ...DEFAULT_SETTINGS.audio, music: 0.3 },
    };
    storage.saveSettings(next);
    expect(JSON.parse(local.getItem(SETTINGS_KEY) ?? 'null')).toEqual(next);
    expect(createStorageService().loadSettings()).toEqual(next);
  });

  it('nilai rusak dimigrasi lewat migrateSettings', () => {
    local.setItem(
      SETTINGS_KEY,
      JSON.stringify({ version: 1, gameplay: { noteSpeed: 99, tolerance: 'aneh' } }),
    );
    const loaded = storage.loadSettings();
    expect(loaded.gameplay.noteSpeed).toBe(4);
    expect(loaded.gameplay.tolerance).toBe('normal');
  });

  it('JSON rusak memberi pengaturan bawaan', () => {
    local.setItem(SETTINGS_KEY, '{bukan json');
    expect(storage.loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('tanpa localStorage tetap aman dan memakai salinan memori', () => {
    vi.stubGlobal('localStorage', undefined);
    const service = createStorageService();
    expect(service.loadSettings()).toEqual(DEFAULT_SETTINGS);
    const next = { ...DEFAULT_SETTINGS, display: { colorblindGlyphs: true, hudScale: 1.1 } };
    expect(() => service.saveSettings(next)).not.toThrow();
    expect(service.loadSettings()).toEqual(next);
  });

  it('localStorage yang melempar saat diakses tidak membuat loadSettings gagal', () => {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('diblokir', 'SecurityError');
      },
    });
    try {
      const service = createStorageService();
      expect(service.loadSettings()).toEqual(DEFAULT_SETTINGS);
      expect(() => service.saveSettings(DEFAULT_SETTINGS)).not.toThrow();
    } finally {
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        writable: true,
        value: local,
      });
    }
  });

  it('kuota localStorage penuh menjadi AppError penyimpanan-penuh', () => {
    vi.spyOn(local, 'setItem').mockImplementation(() => {
      throw quotaError();
    });
    let error: unknown = null;
    try {
      storage.saveSettings(DEFAULT_SETTINGS);
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe('penyimpanan-penuh');
  });
});

async function seed(service: StorageService): Promise<void> {
  service.saveSettings({ ...DEFAULT_SETTINGS, audio: { ...DEFAULT_SETTINGS.audio, sfx: 0.2 } });
  await service.saveProfile(makeProfile());
  await service.putScore(makeScore());
  await service.putScore(makeScore({ songId: 'lokal:abc', score: 777 }));
  await service.saveGame('slot-2', makeSave());
  await service.putSpotifyPrep(makePrep());
  await service.putAnalysis('lokal:abc', makeAnalysis());
  await service.addLocalSong(makeFile([1, 2]), { title: 'L', artist: '', durationSec: 1 });
}

describe('ekspor, impor, dan hapus semua', () => {
  it('exportAll memuat pengaturan, profil, rekor, simpanan, dan persiapan Spotify saja', async () => {
    await seed(storage);
    const backup = JSON.parse(await storage.exportAll()) as Record<string, unknown>;
    expect(Object.keys(backup).sort()).toEqual(
      [
        'exportedAt',
        'format',
        'profile',
        'saves',
        'scores',
        'settings',
        'spotifyPrep',
        'version',
      ].sort(),
    );
    expect(backup.format).toBe('fantastic-beat-cadangan');
    expect(backup.version).toBe(1);
    expect((backup.settings as typeof DEFAULT_SETTINGS).audio.sfx).toBe(0.2);
    expect(backup.profile).toEqual(makeProfile());
    expect(backup.scores).toHaveLength(2);
    expect((backup.scores as object[])[0]).not.toHaveProperty('id');
    expect(backup.saves).toEqual([{ slot: 'slot-2', data: makeSave() }]);
    expect(backup.spotifyPrep).toEqual([makePrep()]);
  });

  it('exportAll dari data kosong menghasilkan cadangan yang bisa diimpor', async () => {
    const json = await storage.exportAll();
    const backup = JSON.parse(json) as Record<string, unknown>;
    expect(backup.profile).toBeNull();
    await expect(storage.importAll(json)).resolves.toBeUndefined();
  });

  it('importAll memulihkan cadangan dan mengganti data lama sejenisnya', async () => {
    await seed(storage);
    const json = await storage.exportAll();

    await storage.clearAll();
    await storage.putScore(makeScore({ songId: 'bawaan:hanya-di-perangkat' }));
    await storage.saveGame('slot-3', makeSave({ title: 'Lama' }));
    await storage.putAnalysis('lokal:tetap', makeAnalysis());

    await storage.importAll(json);

    expect(storage.loadSettings().audio.sfx).toBe(0.2);
    await expect(storage.loadProfile()).resolves.toEqual(makeProfile());
    await expect(storage.getBest(makeScore())).resolves.toEqual(makeScore());
    expect((await storage.getBest({ ...makeScore(), songId: 'lokal:abc' }))?.score).toBe(777);
    await expect(storage.listScores('bawaan:hanya-di-perangkat')).resolves.toEqual([]);
    await expect(storage.listSaves()).resolves.toEqual([{ slot: 'slot-2', data: makeSave() }]);
    await expect(storage.getSpotifyPrep('trk1')).resolves.toEqual(makePrep());
    // Analisis tidak ikut cadangan, jadi yang ada di perangkat tidak disentuh.
    await expect(storage.getAnalysis('lokal:tetap')).resolves.toEqual(makeAnalysis());
  });

  describe('importAll menolak berkas rusak tanpa mengubah data lama', () => {
    async function validBackup(): Promise<Record<string, unknown>> {
      const other = createStorageService();
      vi.stubGlobal('indexedDB', new IDBFactory());
      await other.saveProfile(makeProfile({ name: 'Dari Cadangan' }));
      await other.putScore(makeScore({ score: 99999 }));
      const json = await other.exportAll();
      return JSON.parse(json) as Record<string, unknown>;
    }

    const cases: Array<[string, (b: Record<string, unknown>) => string]> = [
      ['bukan JSON', () => '{"format": "fantastic-beat-cadangan",'],
      ['JSON bukan objek', () => '[1, 2, 3]'],
      ['format lain', (b) => JSON.stringify({ ...b, format: 'game-lain' })],
      ['versi tidak dikenal', (b) => JSON.stringify({ ...b, version: 2 })],
      ['pengaturan hilang', (b) => JSON.stringify({ ...b, settings: undefined })],
      [
        'satu rekor cacat',
        (b) =>
          JSON.stringify({
            ...b,
            scores: [...(b.scores as object[]), { ...makeScore(), score: 'banyak' }],
          }),
      ],
      [
        'slot simpanan tidak dikenal',
        (b) => JSON.stringify({ ...b, saves: [{ slot: 'slot-9', data: makeSave() }] }),
      ],
      [
        'simpanan tanpa snapshot',
        (b) =>
          JSON.stringify({
            ...b,
            saves: [{ slot: 'slot-1', data: { ...makeSave(), snapshot: 1 } }],
          }),
      ],
      ['profil cacat', (b) => JSON.stringify({ ...b, profile: { name: 5 } })],
      [
        'persiapan Spotify cacat',
        (b) => JSON.stringify({ ...b, spotifyPrep: [{ ...makePrep(), bpm: -1 }] }),
      ],
    ];

    it.each(cases)('%s', async (_label, build) => {
      const backup = await validBackup();
      vi.stubGlobal('indexedDB', new IDBFactory());
      const service = createStorageService();
      await seed(service);
      const before = await service.exportAll();

      await expectAppError(service.importAll(build(backup)), 'paket-rusak');

      const after = JSON.parse(await service.exportAll()) as Record<string, unknown>;
      expect({ ...after, exportedAt: 0 }).toEqual({
        ...(JSON.parse(before) as Record<string, unknown>),
        exportedAt: 0,
      });
      expect(service.loadSettings().audio.sfx).toBe(0.2);
    });

    it('pesan galatnya menenangkan pemain bahwa data lama aman', async () => {
      const error = await storage.importAll('bukan json').catch((e: unknown) => e);
      expect((error as AppError).message).toBe(
        'Berkas ini bukan cadangan Fantastic Beat yang utuh. Data lamamu tidak diubah.',
      );
    });
  });

  it('kuota penuh saat impor membatalkan seluruh transaksi', async () => {
    await seed(storage);
    const json = await storage.exportAll();
    await storage.saveProfile(makeProfile({ name: 'Sebelum Impor' }));
    const original = IDBObjectStore.prototype.put;
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (
      this: IDBObjectStore,
      ...args: Parameters<IDBObjectStore['put']>
    ) {
      if (this.name === 'spotifyPrep') throw quotaError();
      return original.apply(this, args);
    });

    await expectAppError(storage.importAll(json), 'penyimpanan-penuh');
    vi.restoreAllMocks();

    expect((await storage.loadProfile())?.name).toBe('Sebelum Impor');
    await expect(storage.listScores('lokal:abc')).resolves.toHaveLength(1);
  });

  it('clearAll menghapus semua store dan kunci localStorage milik aplikasi', async () => {
    await seed(storage);
    local.setItem('fb.spotify.token.v1', 'token');
    local.setItem('fb.spotify.pkce.v1', 'pkce');
    local.setItem('aplikasi-lain', 'tetap');

    await storage.clearAll();

    await expect(storage.listLocalSongs()).resolves.toEqual([]);
    await expect(storage.getAnalysis('lokal:abc')).resolves.toBeNull();
    await expect(storage.listScores('bawaan:orbit-neon')).resolves.toEqual([]);
    await expect(storage.listSaves()).resolves.toEqual([]);
    await expect(storage.getSpotifyPrep('trk1')).resolves.toBeNull();
    await expect(storage.loadProfile()).resolves.toBeNull();
    expect(storage.loadSettings()).toEqual(DEFAULT_SETTINGS);
    expect(local.getItem(SETTINGS_KEY)).toBeNull();
    expect(local.getItem('fb.spotify.token.v1')).toBeNull();
    expect(local.getItem('fb.spotify.pkce.v1')).toBeNull();
    expect(local.getItem('aplikasi-lain')).toBe('tetap');

    const db = await openDB(DB_NAME, DB_VERSION);
    const counts = await Promise.all(
      [...db.objectStoreNames].map((name) => db.count(name as never)),
    );
    db.close();
    expect(counts.every((n) => n === 0)).toBe(true);
  });
});
