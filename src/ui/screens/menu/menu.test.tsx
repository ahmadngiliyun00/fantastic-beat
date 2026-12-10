// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppContextValue } from '../../../app/context';
import type { GameController } from '../../../app/GameController';
import { current, reset, stack } from '../../../app/router';
import { bindStorage, libraryTab, profile, settings, toasts } from '../../../app/state';
import { resetSceneCache } from '../../../app/scene';
import { AppError } from '../../../core/errors';
import type { Services } from '../../../core/services';
import { DEFAULT_SETTINGS } from '../../../core/settings';
import type {
  BuiltinSongInfo,
  LocalSongRecord,
  Profile,
  SavedGame,
  ScoreRecord,
  SongAnalysis,
  SongRef,
  SpotifyPrep,
  SpotifyTrack,
} from '../../../core/types';
import { createLoadoutService } from '../../../game/loadout';
import { DetailLagu } from './DetailLagu';
import { Loadout } from './Loadout';
import { MenuUtama } from './MenuUtama';
import { MuatPermainan } from './MuatPermainan';
import { ProfilBaru } from './ProfilBaru';
import { Pustaka } from './Pustaka';
import { Tentang } from './Tentang';
import { pilihanPemutar } from './parts/pemutar';

const LAGU: BuiltinSongInfo[] = [
  {
    id: 'langkah-pertama',
    title: 'Langkah Pertama',
    artist: 'Fantastic Beat',
    bpm: 92,
    durationSec: 60,
    stage: 'orbit-neon',
    levels: { mudah: 1, sedang: 2, sulit: 3, ahli: 4 },
    tutorial: true,
  },
  {
    id: 'orbit-neon',
    title: 'Orbit Neon',
    artist: 'Fantastic Beat',
    bpm: 118,
    durationSec: 90,
    stage: 'orbit-neon',
    levels: { mudah: 2, sedang: 4, sulit: 6, ahli: 8 },
    tutorial: false,
  },
];

const LOKAL: LocalSongRecord = {
  id: 'abc123',
  title: 'Lagu Saya',
  artist: 'Rina',
  durationSec: 120,
  mime: 'audio/mpeg',
  size: 1000,
  addedAt: 1,
};

const TRACK: SpotifyTrack = {
  id: 'trk1',
  uri: 'spotify:track:trk1',
  name: 'Lagu Spotify',
  artists: ['Penyanyi'],
  album: 'Album',
  imageUrl: null,
  durationMs: 200000,
  isrc: null,
  isPlayable: true,
};

const ANALISIS = {
  version: 1,
  durationSec: 90,
  tempo: [{ t: 0, bpm: 118 }],
  beats: [],
  downbeats: [],
  beatsPerBar: 4,
  sections: [
    { t: 0, label: 'a' },
    { t: 30, label: 'b' },
  ],
  events: [],
  energy: [],
  origin: 'komposisi',
  generator: 'uji',
} as SongAnalysis;

interface Palsu {
  services: Services;
  storage: Record<string, ReturnType<typeof vi.fn>>;
  spotify: Record<string, unknown>;
  platform: Record<string, ReturnType<typeof vi.fn>>;
  renderer: { setScene: ReturnType<typeof vi.fn> };
  audio: { decode: ReturnType<typeof vi.fn> };
}

function buatPalsu(ubah?: (p: Palsu) => void): Palsu {
  const storage = {
    listSaves: vi.fn(async () => []),
    listLocalSongs: vi.fn(async () => []),
    deleteLocalSong: vi.fn(async () => undefined),
    deleteSave: vi.fn(async () => undefined),
    getBest: vi.fn(async (): Promise<ScoreRecord | null> => null),
    getAnalysis: vi.fn(async () => null),
    putAnalysis: vi.fn(async () => undefined),
    getLocalSongAudio: vi.fn(async () => new Blob(['x'])),
    getSpotifyPrep: vi.fn(async (): Promise<SpotifyPrep | null> => null),
    addLocalSong: vi.fn(async () => LOKAL),
    saveProfile: vi.fn(async () => undefined),
    loadProfile: vi.fn(async () => null),
    loadSettings: vi.fn(() => DEFAULT_SETTINGS),
    saveSettings: vi.fn(),
  };
  const spotify = {
    configured: false,
    connected: false,
    user: () => ({ id: 'u', displayName: 'Rina S', product: 'premium', imageUrl: null }),
    canUseBrowserPlayer: () => true,
    likedTracks: vi.fn(async () => ({
      items: [TRACK],
      total: 1,
      offset: 0,
      limit: 50,
      hasNext: false,
    })),
    playlists: vi.fn(async () => ({ items: [], total: 0, offset: 0, limit: 50, hasNext: false })),
    playlistTracks: vi.fn(),
    search: vi.fn(),
    devices: vi.fn(async () => []),
    openSpotifyApp: vi.fn(async () => undefined),
  };
  const platform = {
    pickAudioFile: vi.fn(async () => null),
    openExternal: vi.fn(async () => undefined),
    shareText: vi.fn(async () => undefined),
  };
  const renderer = { setScene: vi.fn() };
  const audio = { decode: vi.fn(async () => ({ duration: 75 }) as AudioBuffer) };
  const services = {
    storage,
    spotify,
    platform,
    renderer,
    audio,
    songs: { list: () => LAGU, prepare: vi.fn(async () => ({ analysis: ANALISIS })) },
    loadouts: createLoadoutService(),
    charts: {
      exportPack: vi.fn((paket: unknown) => JSON.stringify(paket)),
      analysisFromGrid: vi.fn(() => ANALISIS),
    },
    analysis: { analyze: vi.fn(async () => ANALISIS) },
  } as unknown as Services;
  const palsu = { services, storage, spotify, platform, renderer, audio } as unknown as Palsu;
  ubah?.(palsu);
  return palsu;
}

let wadah: HTMLElement | null = null;

async function pasang(komponen: preact.ComponentChild, palsu: Palsu): Promise<HTMLElement> {
  wadah = document.createElement('div');
  document.body.appendChild(wadah);
  const root = wadah;
  await act(async () => {
    render(
      <AppContextValue.Provider
        value={{ services: palsu.services, controller: {} as unknown as GameController }}
      >
        {komponen}
      </AppContextValue.Provider>,
      root,
    );
  });
  await tunggu(() => true);
  return root;
}

/** Menunggu sampai kondisi benar, sambil menjalankan efek dan promise yang tertunda. */
async function tunggu(kondisi: () => boolean): Promise<void> {
  for (let i = 0; i < 40; i += 1) {
    await act(async () => {
      await new Promise((selesai) => setTimeout(selesai, 0));
    });
    if (kondisi()) return;
  }
  throw new Error('Kondisi tidak terpenuhi pada waktunya.');
}

async function klik(el: Element | null): Promise<void> {
  if (!el) throw new Error('Elemen tidak ditemukan.');
  await act(async () => {
    (el as HTMLElement).click();
  });
  await tunggu(() => true);
}

function tombol(akar: ParentNode, teks: string | RegExp): HTMLButtonElement {
  const semua = [...akar.querySelectorAll<HTMLButtonElement>('button, [role="tab"], a[href]')];
  const cocok = semua.find((b) => {
    const nama = (b.getAttribute('aria-label') ?? b.textContent ?? '').trim();
    return typeof teks === 'string' ? nama === teks : teks.test(nama);
  });
  if (!cocok)
    throw new Error(
      `Tombol "${String(teks)}" tidak ada. Ada: ${semua.map((b) => b.textContent).join(' | ')}`,
    );
  return cocok as HTMLButtonElement;
}

function adaTombol(akar: ParentNode, teks: string | RegExp): boolean {
  try {
    tombol(akar, teks);
    return true;
  } catch {
    return false;
  }
}

const PEMAIN: Profile = {
  name: 'Budi',
  createdAt: 1,
  loadout: { characterId: 'nara', guitarId: 'komet' },
  tutorialDone: false,
  photosensitivityAcknowledged: true,
};

beforeEach(() => {
  resetSceneCache();
  reset({ id: 'menuUtama', params: undefined });
  profile.value = PEMAIN;
  settings.value = DEFAULT_SETTINGS;
  libraryTab.value = 'bawaan';
  toasts.value = [];
  pilihanPemutar.value = null;
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(async () => {
  if (wadah) {
    const root = wadah;
    await act(async () => {
      render(null, root);
    });
    root.remove();
    wadah = null;
  }
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('ProfilBaru', () => {
  it('menolak nama kosong dan nama lebih dari 20 karakter dengan teks dari docs', async () => {
    const palsu = buatPalsu();
    bindStorage(palsu.services.storage);
    const akar = await pasang(<ProfilBaru />, palsu);
    await klik(tombol(akar, 'Simpan nama'));
    expect(akar.querySelector('[role="alert"]')?.textContent).toBe(
      'Isi nama dulu, minimal satu huruf.',
    );
    const isian = akar.querySelector('input') as HTMLInputElement;
    await act(async () => {
      isian.value = 'a'.repeat(21);
      isian.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await klik(tombol(akar, 'Simpan nama'));
    expect(akar.querySelector('[role="alert"]')?.textContent).toBe(
      'Nama paling panjang 20 karakter.',
    );
    expect(palsu.storage.saveProfile).not.toHaveBeenCalled();
  });

  it('menyimpan profil dengan loadout awal, menawarkan tutorial, lalu Lewati ke menu', async () => {
    profile.value = null;
    const palsu = buatPalsu();
    bindStorage(palsu.services.storage);
    const akar = await pasang(<ProfilBaru />, palsu);
    const isian = akar.querySelector('input') as HTMLInputElement;
    await act(async () => {
      isian.value = '  Sari ';
      isian.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await klik(tombol(akar, 'Simpan nama'));
    expect(palsu.storage.saveProfile).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Sari',
        tutorialDone: false,
        loadout: { characterId: 'nara', guitarId: 'komet' },
      }),
    );
    expect(akar.querySelector('h1')?.textContent).toBe('Halo, Sari.');
    await klik(tombol(akar, 'Lewati, ke menu'));
    expect(stack.value.map((e) => e.id)).toEqual(['menuUtama']);
  });

  it('Mulai tutorial membuka Tutorial dengan Menu utama di bawahnya', async () => {
    profile.value = null;
    const palsu = buatPalsu();
    bindStorage(palsu.services.storage);
    const akar = await pasang(<ProfilBaru />, palsu);
    const isian = akar.querySelector('input') as HTMLInputElement;
    await act(async () => {
      isian.value = 'Sari';
      isian.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await klik(tombol(akar, 'Simpan nama'));
    await klik(tombol(akar, 'Mulai tutorial'));
    expect(stack.value.map((e) => e.id)).toEqual(['menuUtama', 'tutorial']);
  });

  it('galat penyimpanan tampil di bawah tombol dan isian tidak dikosongkan', async () => {
    profile.value = null;
    const palsu = buatPalsu((p) => {
      p.storage.saveProfile.mockRejectedValue(
        new AppError('penyimpanan-penuh', 'Ruang penyimpanan di perangkat ini penuh.'),
      );
    });
    bindStorage(palsu.services.storage);
    const akar = await pasang(<ProfilBaru />, palsu);
    const isian = akar.querySelector('input') as HTMLInputElement;
    await act(async () => {
      isian.value = 'Sari';
      isian.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await klik(tombol(akar, 'Simpan nama'));
    expect(akar.textContent).toContain('Ruang penyimpanan di perangkat ini penuh.');
    expect((akar.querySelector('input') as HTMLInputElement).value).toBe('Sari');
  });
});

describe('MenuUtama', () => {
  it('menyapa pemain, menyembunyikan Lanjutkan tanpa simpanan, dan Main membuka Pustaka', async () => {
    const palsu = buatPalsu();
    const akar = await pasang(<MenuUtama />, palsu);
    expect(akar.querySelector('h1')?.textContent).toBe('Halo, Budi');
    expect(akar.textContent).toContain('Nara . Komet');
    expect(adaTombol(akar, 'Lanjutkan permainan tersimpan')).toBe(false);
    await klik(tombol(akar, 'Main'));
    expect(current.value?.id).toBe('pustaka');
  });

  it('menampilkan Lanjutkan hanya bila ada simpanan, dan membukanya', async () => {
    const palsu = buatPalsu((p) => {
      p.storage.listSaves.mockResolvedValue([{ slot: 'slot-1', data: {} as SavedGame }]);
    });
    const akar = await pasang(<MenuUtama />, palsu);
    await tunggu(() => adaTombol(akar, 'Lanjutkan permainan tersimpan'));
    await klik(tombol(akar, 'Lanjutkan permainan tersimpan'));
    expect(current.value?.id).toBe('muatPermainan');
  });

  it('galat membaca simpanan hanya dicatat dan tombol tidak tampil', async () => {
    const palsu = buatPalsu((p) => {
      p.storage.listSaves.mockRejectedValue(new Error('rusak'));
    });
    const akar = await pasang(<MenuUtama />, palsu);
    expect(adaTombol(akar, 'Lanjutkan permainan tersimpan')).toBe(false);
    expect(console.error).toHaveBeenCalled();
  });

  it('semua tombol menuju layar yang benar', async () => {
    const palsu = buatPalsu();
    const akar = await pasang(<MenuUtama />, palsu);
    for (const [teks, id] of [
      ['Karakter dan Gitar', 'loadout'],
      ['Tutorial', 'tutorial'],
      ['Pengaturan', 'pengaturan'],
      ['Tentang', 'tentang'],
    ] as const) {
      reset({ id: 'menuUtama', params: undefined });
      await klik(tombol(akar, teks));
      expect(current.value?.id).toBe(id);
    }
  });
});

describe('Pustaka', () => {
  it('tab Bawaan berisi semua lagu dengan Tutorial dan peringkat terbaik', async () => {
    const palsu = buatPalsu((p) => {
      p.storage.getBest.mockImplementation(async (kunci: { songId: string }) =>
        kunci.songId === 'bawaan:orbit-neon' ? ({ grade: 'A' } as ScoreRecord) : null,
      );
    });
    const akar = await pasang(<Pustaka />, palsu);
    expect(akar.querySelectorAll('.baris-lagu').length).toBe(2);
    expect(akar.textContent).toContain('92 BPM . 1.00 . Tutorial');
    await tunggu(() => akar.textContent?.includes('Peringkat terbaik A') ?? false);
    expect(akar.querySelectorAll('.baris-lagu')[0]?.textContent).toContain('Belum dimainkan');
  });

  it('tab YouTube Music tidak bisa difokus dan tidak melakukan apa pun', async () => {
    const akar = await pasang(<Pustaka />, buatPalsu());
    const yt = tombol(akar, /YouTube Music/);
    expect(yt.getAttribute('aria-disabled')).toBe('true');
    expect(yt.tabIndex).toBe(-1);
    expect(yt.textContent).toContain('Segera hadir');
    await klik(yt);
    expect(libraryTab.value).toBe('bawaan');
  });

  it('memilih lagu membuka Detail lagu untuk lagu itu', async () => {
    const akar = await pasang(<Pustaka />, buatPalsu());
    await klik(tombol(akar, /Orbit Neon/));
    expect(current.value).toEqual({
      id: 'detailLagu',
      params: { song: { source: 'bawaan', id: 'orbit-neon' } },
    });
  });

  it('parameter tab membuka tab itu dan mengingatnya', async () => {
    reset({ id: 'pustaka', params: { tab: 'lokal' } });
    const akar = await pasang(<Pustaka />, buatPalsu());
    await tunggu(() => akar.textContent?.includes('Belum ada lagu lokal') ?? false);
    expect(libraryTab.value).toBe('lokal');
  });

  it('tab Lokal kosong menampilkan alasan dan aksi Tambah lagu yang bekerja', async () => {
    libraryTab.value = 'lokal';
    const palsu = buatPalsu();
    const akar = await pasang(<Pustaka />, palsu);
    await tunggu(() => akar.textContent?.includes('Belum ada lagu lokal') ?? false);
    const tambah = [...akar.querySelectorAll('button')].filter(
      (b) => b.textContent === 'Tambah lagu',
    );
    expect(tambah.length).toBe(2);
    await klik(tambah[0] as HTMLElement);
    expect(palsu.platform.pickAudioFile).toHaveBeenCalledTimes(1);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  it('tab Lokal yang gagal dibaca menampilkan galat dan Coba lagi memuat ulang', async () => {
    libraryTab.value = 'lokal';
    const palsu = buatPalsu((p) => {
      p.storage.listLocalSongs
        .mockRejectedValueOnce(
          new AppError('penyimpanan-penuh', 'Ruang penyimpanan di perangkat ini penuh.'),
        )
        .mockResolvedValue([LOKAL]);
    });
    const akar = await pasang(<Pustaka />, palsu);
    await tunggu(() => akar.querySelector('[role="alert"]') !== null);
    expect(akar.textContent).toContain('Ruang penyimpanan di perangkat ini penuh.');
    await klik(tombol(akar, 'Coba lagi'));
    await tunggu(() => akar.textContent?.includes('Lagu Saya') ?? false);
    expect(akar.querySelector('[role="alert"]')).toBeNull();
  });

  it('menghapus lagu lokal meminta konfirmasi dengan Batal sebagai fokus awal', async () => {
    libraryTab.value = 'lokal';
    const palsu = buatPalsu((p) => {
      p.storage.listLocalSongs.mockResolvedValue([LOKAL]);
    });
    const akar = await pasang(<Pustaka />, palsu);
    await tunggu(() => akar.textContent?.includes('Lagu Saya') ?? false);
    await klik(tombol(akar, 'Hapus Lagu Saya'));
    const dialog = document.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog.textContent).toContain('Hapus Lagu Saya?');
    expect(dialog.textContent).toContain('Audio, analisis, dan rekor lagu ini dihapus');
    expect(document.activeElement?.textContent).toBe('Batal');
    await klik(tombol(dialog, 'Hapus'));
    expect(palsu.storage.deleteLocalSong).toHaveBeenCalledWith('abc123');
    await tunggu(() => akar.textContent?.includes('Belum ada lagu lokal') ?? false);
  });

  it('berkas yang tidak bisa didekode menampilkan galat format di dialog Info lagu', async () => {
    libraryTab.value = 'lokal';
    const palsu = buatPalsu((p) => {
      p.platform.pickAudioFile.mockResolvedValue(new File(['x'], 'rusak.mp3'));
      p.audio.decode.mockRejectedValue(new AppError('audio-format', 'tidak terbaca'));
    });
    const akar = await pasang(<Pustaka />, palsu);
    await tunggu(() => akar.textContent?.includes('Belum ada lagu lokal') ?? false);
    await klik(
      [...akar.querySelectorAll('button')].find((b) => b.textContent === 'Tambah lagu') ?? null,
    );
    await tunggu(() => document.querySelector('.dialog-galat') !== null);
    const dialog = document.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog.textContent).toContain('Berkas ini tidak bisa dibaca. Coba MP3, M4A, atau WAV.');
    expect((tombol(dialog, 'Analisis lagu') as HTMLButtonElement).disabled).toBe(true);
    expect((dialog.querySelector('input') as HTMLInputElement).value).toBe('rusak');
  });

  it('Analisis lagu menyimpan lagu, menganalisis, lalu membuka Detail lagu', async () => {
    libraryTab.value = 'lokal';
    const palsu = buatPalsu((p) => {
      p.platform.pickAudioFile.mockResolvedValue(new File(['x'], 'lagu_baru.mp3'));
    });
    const akar = await pasang(<Pustaka />, palsu);
    await tunggu(() => akar.textContent?.includes('Belum ada lagu lokal') ?? false);
    await klik(
      [...akar.querySelectorAll('button')].find((b) => b.textContent === 'Tambah lagu') ?? null,
    );
    const dialog = document.querySelector('[role="dialog"]') as HTMLElement;
    await tunggu(() => !(tombol(dialog, 'Analisis lagu') as HTMLButtonElement).disabled);
    expect(dialog.textContent).toContain('Berkas: lagu_baru.mp3 . 1 B . 1.15');
    const artis = dialog.querySelectorAll('input')[1] as HTMLInputElement;
    expect(artis.value).toBe('');
    await klik(tombol(dialog, 'Analisis lagu'));
    await tunggu(() => current.value?.id === 'detailLagu');
    expect(palsu.storage.addLocalSong).toHaveBeenCalledWith(expect.any(File), {
      title: 'lagu baru',
      artist: 'Tidak diketahui',
      durationSec: 75,
    });
    expect(palsu.storage.putAnalysis).toHaveBeenCalledWith('abc123', ANALISIS);
  });

  it('tab Spotify belum diatur menampilkan petunjuk dan tombol ke Pengaturan', async () => {
    libraryTab.value = 'spotify';
    const akar = await pasang(<Pustaka />, buatPalsu());
    expect(akar.textContent).toContain('Spotify belum diatur di aplikasi ini.');
    await klik(tombol(akar, 'Buka Pengaturan > Akun dan Koneksi'));
    expect(current.value?.id).toBe('pengaturan');
  });

  it('tab Spotify diatur tetapi belum tersambung mengarah ke layar Sambungkan', async () => {
    libraryTab.value = 'spotify';
    const akar = await pasang(
      <Pustaka />,
      buatPalsu((p) => {
        p.spotify.configured = true;
      }),
    );
    await klik(tombol(akar, 'Sambungkan Spotify'));
    expect(current.value?.id).toBe('spotifyHubungkan');
  });

  it('tab Spotify tersambung menampilkan lagu disukai dengan tanda Siap dan lagu tak bisa diputar redup', async () => {
    libraryTab.value = 'spotify';
    const palsu = buatPalsu((p) => {
      p.spotify.configured = true;
      p.spotify.connected = true;
      p.spotify.likedTracks = vi.fn(async () => ({
        items: [TRACK, { ...TRACK, id: 'trk2', name: 'Terkunci', isPlayable: false }],
        total: 2,
        offset: 0,
        limit: 50,
        hasNext: false,
      }));
      p.storage.getSpotifyPrep.mockImplementation(async (id: string) =>
        id === 'trk1' ? ({ bpm: 120 } as SpotifyPrep) : null,
      );
    });
    const akar = await pasang(<Pustaka />, palsu);
    await tunggu(() => akar.textContent?.includes('Lagu Spotify') ?? false);
    await tunggu(() => akar.querySelector('.baris-tanda') !== null);
    expect(akar.querySelector('.baris-tanda')?.textContent).toBe('Siap');
    const terkunci = tombol(akar, /Terkunci/);
    expect(terkunci.getAttribute('aria-disabled')).toBe('true');
    expect(akar.textContent).toContain('Tidak bisa diputar');
    await klik(terkunci);
    expect(current.value?.id).toBe('menuUtama');
    await klik(tombol(akar, /Lagu Spotify/));
    expect(current.value?.id).toBe('detailLagu');
  });

  it('tab Spotify yang gagal dimuat menampilkan galat dan tombol Sambungkan lagi untuk spotify-login', async () => {
    libraryTab.value = 'spotify';
    const palsu = buatPalsu((p) => {
      p.spotify.configured = true;
      p.spotify.connected = true;
      p.spotify.likedTracks = vi.fn(async () => {
        throw new AppError('spotify-login', 'Login Spotify tidak selesai. Coba sambungkan lagi.');
      });
    });
    const akar = await pasang(<Pustaka />, palsu);
    await tunggu(() => akar.querySelector('[role="alert"]') !== null);
    expect(akar.textContent).toContain('Login Spotify tidak selesai.');
    expect(adaTombol(akar, 'Coba lagi')).toBe(false);
    await klik(tombol(akar, 'Sambungkan lagi'));
    expect(current.value?.id).toBe('spotifyHubungkan');
  });

  it('sub-tab Cari menunjukkan petunjuk dan status kosong dengan kata kunci', async () => {
    libraryTab.value = 'spotify';
    const palsu = buatPalsu((p) => {
      p.spotify.configured = true;
      p.spotify.connected = true;
      p.spotify.search = vi.fn(async () => ({
        items: [],
        total: 0,
        offset: 0,
        limit: 50,
        hasNext: false,
      }));
    });
    const akar = await pasang(<Pustaka />, palsu);
    await klik(tombol(akar, 'Cari'));
    expect(akar.textContent).toContain('Ketik judul lagu atau nama artis.');
    const isian = akar.querySelector('input') as HTMLInputElement;
    await act(async () => {
      isian.value = 'xyz';
      isian.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => {
      isian.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    await tunggu(
      () => akar.textContent?.includes('Tidak ada lagu yang cocok dengan "xyz".') ?? false,
    );
    expect(palsu.spotify.search).toHaveBeenCalledWith('xyz', 0, 50);
  });
});

describe('DetailLagu', () => {
  function bukaDetail(song: SongRef): void {
    reset({ id: 'menuUtama', params: undefined }, { id: 'detailLagu', params: { song } });
  }

  it('lagu bawaan: metadata, kesulitan, pilihan tingkat dan lajur disimpan ke pengaturan', async () => {
    bukaDetail({ source: 'bawaan', id: 'orbit-neon' });
    const palsu = buatPalsu();
    const akar = await pasang(<DetailLagu />, palsu);
    await tunggu(() => akar.textContent?.includes('Orbit Neon') ?? false);
    expect(akar.textContent).toContain('Fantastic Beat . 118 BPM . 1.30 . Panggung Orbit Neon');
    expect(akar.textContent).toContain('Kesulitan 2 dari 10');
    await klik(tombol(akar, 'Sulit'));
    expect(settings.value.gameplay.difficulty).toBe('sulit');
    expect(akar.textContent).toContain('Kesulitan 6 dari 10');
    await klik(tombol(akar, '5 lajur'));
    expect(settings.value.gameplay.laneCount).toBe(5);
    expect(akar.textContent).toContain('Belum ada rekor untuk tingkat ini.');
    expect(adaTombol(akar, 'Ekspor paket chart')).toBe(false);
  });

  it('menampilkan rekor dengan tanda dibantu', async () => {
    bukaDetail({ source: 'bawaan', id: 'orbit-neon' });
    const palsu = buatPalsu((p) => {
      p.storage.getBest.mockResolvedValue({
        grade: 'A',
        score: 182340,
        accuracy: 0.931,
        assisted: true,
      } as ScoreRecord);
    });
    const akar = await pasang(<DetailLagu />, palsu);
    await tunggu(() => akar.textContent?.includes('A . 182.340 . 93,1% . dibantu') ?? false);
  });

  it('Main menyiapkan lagu dengan pilihan tingkat, lajur, dan loadout saat ini', async () => {
    settings.value = {
      ...DEFAULT_SETTINGS,
      gameplay: { ...DEFAULT_SETTINGS.gameplay, difficulty: 'sedang', laneCount: 5 },
    };
    bukaDetail({ source: 'bawaan', id: 'orbit-neon' });
    const akar = await pasang(<DetailLagu />, buatPalsu());
    await tunggu(() => adaTombol(akar, 'Main'));
    await klik(tombol(akar, 'Main'));
    expect(current.value).toEqual({
      id: 'persiapanLagu',
      params: {
        request: {
          song: { source: 'bawaan', id: 'orbit-neon' },
          difficulty: 'sedang',
          laneCount: 5,
          loadout: PEMAIN.loadout,
        },
      },
    });
  });

  it('Ubah membuka Karakter dan Gitar', async () => {
    bukaDetail({ source: 'bawaan', id: 'orbit-neon' });
    const akar = await pasang(<DetailLagu />, buatPalsu());
    await tunggu(() => adaTombol(akar, 'Ubah karakter dan gitar'));
    await klik(tombol(akar, 'Ubah karakter dan gitar'));
    expect(current.value?.id).toBe('loadout');
  });

  it('Latihan membaca bagian lagu dan memulai dari bagian yang dipilih dengan kecepatan 75%', async () => {
    bukaDetail({ source: 'bawaan', id: 'orbit-neon' });
    const akar = await pasang(<DetailLagu />, buatPalsu());
    await tunggu(() => adaTombol(akar, 'Latihan'));
    await klik(tombol(akar, 'Latihan'));
    const dialog = document.querySelector('[role="dialog"]') as HTMLElement;
    await tunggu(() => dialog.querySelector('select') !== null);
    expect(dialog.textContent).toContain('Hasil latihan tidak masuk rekor.');
    const pilih = dialog.querySelector('select') as HTMLSelectElement;
    expect([...pilih.options].map((o) => o.textContent)).toEqual([
      'Bagian 1 . 0.00',
      'Bagian 2 . 0.30',
    ]);
    await act(async () => {
      pilih.value = '1';
      pilih.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await klik(tombol(dialog, '75%'));
    await klik(tombol(dialog, 'Mulai latihan'));
    const hasil = current.value;
    expect(hasil?.id).toBe('persiapanLagu');
    expect(hasil?.id === 'persiapanLagu' && hasil.params.request.practice).toEqual({
      startSec: 30,
      rate: 0.75,
    });
  });

  it('Latihan untuk lagu lokal yang belum dianalisis menjelaskan alasannya dan Mulai nonaktif', async () => {
    bukaDetail({ source: 'lokal', id: 'abc123' });
    const palsu = buatPalsu((p) => {
      p.storage.listLocalSongs.mockResolvedValue([LOKAL]);
    });
    const akar = await pasang(<DetailLagu />, palsu);
    await tunggu(() => adaTombol(akar, 'Latihan'));
    await klik(tombol(akar, 'Latihan'));
    const dialog = document.querySelector('[role="dialog"]') as HTMLElement;
    await tunggu(() => dialog.textContent?.includes('belum dianalisis') ?? false);
    expect((tombol(dialog, 'Mulai latihan') as HTMLButtonElement).disabled).toBe(true);
  });

  it('lagu lokal yang audionya hilang menonaktifkan Main dan Latihan', async () => {
    bukaDetail({ source: 'lokal', id: 'abc123' });
    const palsu = buatPalsu((p) => {
      p.storage.listLocalSongs.mockResolvedValue([LOKAL]);
      p.storage.getLocalSongAudio.mockResolvedValue(null);
    });
    const akar = await pasang(<DetailLagu />, palsu);
    await tunggu(
      () => akar.textContent?.includes('Audio lagu ini tidak ditemukan di perangkat.') ?? false,
    );
    expect((tombol(akar, 'Main') as HTMLButtonElement).disabled).toBe(true);
    expect((tombol(akar, 'Latihan') as HTMLButtonElement).disabled).toBe(true);
  });

  it('lagu lokal yang sudah dihapus menampilkan status kosong dengan aksi ke pustaka', async () => {
    bukaDetail({ source: 'lokal', id: 'tidak-ada' });
    const akar = await pasang(<DetailLagu />, buatPalsu());
    await tunggu(() => akar.textContent?.includes('sudah tidak ada di perangkat ini') ?? false);
    await klik(tombol(akar, 'Ke pustaka'));
    expect(current.value?.id).toBe('pustaka');
  });

  it('Ekspor paket chart untuk lagu lokal memakai analisis tersimpan dan membagikan berkasnya', async () => {
    bukaDetail({ source: 'lokal', id: 'abc123' });
    const palsu = buatPalsu((p) => {
      p.storage.listLocalSongs.mockResolvedValue([LOKAL]);
      p.storage.getAnalysis.mockResolvedValue(ANALISIS);
    });
    const akar = await pasang(<DetailLagu />, palsu);
    await tunggu(() => adaTombol(akar, 'Ekspor paket chart'));
    await klik(tombol(akar, 'Ekspor paket chart'));
    expect(palsu.platform.shareText).toHaveBeenCalledTimes(1);
    const [nama, isi] = palsu.platform.shareText.mock.calls[0] as [string, string];
    expect(nama).toBe('Lagu Saya.fbpack.json');
    expect(JSON.parse(isi)).toMatchObject({
      format: 'fantastic-beat-pack',
      songId: 'lokal:abc123',
      title: 'Lagu Saya',
      artist: 'Rina',
    });
  });

  it('Ekspor tanpa analisis memberi tahu pemain, tidak membagikan apa pun', async () => {
    bukaDetail({ source: 'lokal', id: 'abc123' });
    const palsu = buatPalsu((p) => {
      p.storage.listLocalSongs.mockResolvedValue([LOKAL]);
    });
    const akar = await pasang(<DetailLagu />, palsu);
    await tunggu(() => adaTombol(akar, 'Ekspor paket chart'));
    await klik(tombol(akar, 'Ekspor paket chart'));
    expect(palsu.platform.shareText).not.toHaveBeenCalled();
    expect(toasts.value[0]?.text).toContain('belum dianalisis');
  });

  describe('lagu Spotify', () => {
    function palsuSpotify(prep: SpotifyPrep | null, ubah?: (p: Palsu) => void): Palsu {
      return buatPalsu((p) => {
        p.spotify.configured = true;
        p.spotify.connected = true;
        p.storage.getSpotifyPrep.mockResolvedValue(prep);
        ubah?.(p);
      });
    }

    it('tanpa persiapan ketukan: status belum ada, tanpa Latihan dan Ekspor, Main ke Persiapan ketukan', async () => {
      bukaDetail({ source: 'spotify', track: TRACK });
      const akar = await pasang(<DetailLagu />, palsuSpotify(null));
      await tunggu(() => akar.textContent?.includes('Persiapan ketukan: belum ada') ?? false);
      expect(adaTombol(akar, 'Latihan')).toBe(false);
      expect(adaTombol(akar, 'Ekspor paket chart')).toBe(false);
      expect(akar.textContent).toContain('toleransi Santai');
      expect(akar.textContent).toContain('Browser ini');
      expect(akar.querySelector('a[href*="open.spotify.com/track/trk1"]')).not.toBeNull();
      await klik(tombol(akar, 'Main'));
      expect(current.value).toEqual({ id: 'persiapanKetukan', params: { track: TRACK } });
    });

    it('dengan persiapan: status siap, Main ke Persiapan lagu dengan mode pemutar, ekspor tersedia', async () => {
      bukaDetail({ source: 'spotify', track: TRACK });
      const prep = { trackId: 'trk1', bpm: 118.24, source: 'ketuk' } as SpotifyPrep;
      const palsu = palsuSpotify(prep);
      const akar = await pasang(<DetailLagu />, palsu);
      await tunggu(() => akar.textContent?.includes('Persiapan ketukan: siap') ?? false);
      expect(akar.textContent).toContain('siap, 118,2 BPM dari ketukanmu');
      expect(adaTombol(akar, 'Ulangi persiapan')).toBe(true);
      await klik(tombol(akar, 'Ekspor paket chart'));
      expect(palsu.platform.shareText).toHaveBeenCalledTimes(1);
      await klik(tombol(akar, 'Main'));
      expect(current.value).toMatchObject({
        id: 'persiapanLagu',
        params: { request: { spotify: { mode: 'browser' } } },
      });
    });

    it('tanpa pemutar browser, Main membuka dialog perangkat dan melanjutkan setelah dipilih', async () => {
      bukaDetail({ source: 'spotify', track: TRACK });
      const prep = { trackId: 'trk1', bpm: 118, source: 'ketuk' } as SpotifyPrep;
      const palsu = palsuSpotify(prep, (p) => {
        p.spotify.canUseBrowserPlayer = () => false;
        p.spotify.devices = vi.fn(async () => [
          { id: 'd1', name: 'HP Rina', type: 'Smartphone', isActive: true, isRestricted: false },
          { id: 'd2', name: 'TV', type: 'TV', isActive: false, isRestricted: true },
        ]);
      });
      const akar = await pasang(<DetailLagu />, palsu);
      await tunggu(() => akar.textContent?.includes('Persiapan ketukan: siap') ?? false);
      expect(akar.textContent).toContain('Belum ada perangkat dipilih');
      await klik(tombol(akar, 'Main'));
      const dialog = document.querySelector('[role="dialog"]') as HTMLElement;
      await tunggu(() => dialog.textContent?.includes('HP Rina') ?? false);
      expect(dialog.textContent).toContain('Tidak bisa dikendalikan');
      expect(tombol(dialog, /TV/).getAttribute('aria-disabled')).toBe('true');
      expect(adaTombol(dialog, /Browser ini/)).toBe(false);
      await klik(tombol(dialog, /HP Rina/));
      expect(current.value).toMatchObject({
        id: 'persiapanLagu',
        params: { request: { spotify: { mode: 'connect', deviceId: 'd1' } } },
      });
      expect(document.querySelector('[role="dialog"]')).toBeNull();
    });

    it('dialog perangkat tanpa perangkat aktif menampilkan petunjuk dan Muat ulang membaca ulang', async () => {
      bukaDetail({ source: 'spotify', track: TRACK });
      const palsu = palsuSpotify(null);
      const akar = await pasang(<DetailLagu />, palsu);
      await tunggu(() => adaTombol(akar, 'Pilih perangkat'));
      await klik(tombol(akar, 'Pilih perangkat'));
      const dialog = document.querySelector('[role="dialog"]') as HTMLElement;
      await tunggu(
        () => dialog.textContent?.includes('Tidak ada perangkat Spotify yang aktif.') ?? false,
      );
      await klik(tombol(dialog, 'Muat ulang'));
      expect(palsu.spotify.devices).toHaveBeenCalledTimes(2);
      await klik(tombol(dialog, 'Buka Spotify'));
      expect(palsu.spotify.openSpotifyApp).toHaveBeenCalled();
    });

    it('belum tersambung: Main mengarah ke layar Sambungkan', async () => {
      bukaDetail({ source: 'spotify', track: TRACK });
      const akar = await pasang(
        <DetailLagu />,
        palsuSpotify(null, (p) => {
          p.spotify.connected = false;
        }),
      );
      await tunggu(() => akar.textContent?.includes('Spotify belum tersambung') ?? false);
      await klik(tombol(akar, 'Main'));
      expect(current.value?.id).toBe('spotifyHubungkan');
    });
  });
});

describe('Loadout', () => {
  it('pilihan hanya mengubah pratinjau dan Pakai menyimpan ke profil', async () => {
    const palsu = buatPalsu();
    bindStorage(palsu.services.storage);
    const akar = await pasang(<Loadout />, palsu);
    expect(akar.textContent).toContain('Sedang dipakai');
    expect(adaTombol(akar, 'Pakai Nara')).toBe(false);
    palsu.renderer.setScene.mockClear();
    await klik(tombol(akar, 'Bimo'));
    expect(profile.value?.loadout.characterId).toBe('nara');
    expect(palsu.renderer.setScene).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'loadout',
        loadout: { characterId: 'bimo', guitarId: 'komet' },
      }),
    );
    expect(akar.textContent).toContain('Semangat Baja');
    expect(akar.textContent).toContain('Perisai Kilat');
    await klik(tombol(akar, 'Pakai Bimo'));
    expect(palsu.storage.saveProfile).toHaveBeenCalledWith(
      expect.objectContaining({ loadout: { characterId: 'bimo', guitarId: 'komet' } }),
    );
    expect(profile.value?.loadout.characterId).toBe('bimo');
    expect(akar.textContent).toContain('Sedang dipakai');
  });

  it('tab Gitar menampilkan tiga bar stat dengan teks aksesibel dan menyimpan gitar', async () => {
    const palsu = buatPalsu();
    bindStorage(palsu.services.storage);
    const akar = await pasang(<Loadout />, palsu);
    await klik(tombol(akar, 'Gitar'));
    await klik(tombol(akar, 'Petir'));
    const stat = [...akar.querySelectorAll('.bar-stat')].map((e) => e.getAttribute('aria-label'));
    expect(stat).toEqual(['Daya 5 dari 5', 'Presisi 2 dari 5', 'Arus 2 dari 5']);
    expect(akar.querySelectorAll('.pip-isi').length).toBe(9);
    expect(akar.textContent).toContain('Daya: bonus skor.');
    await klik(tombol(akar, 'Pakai Petir'));
    expect(profile.value?.loadout).toEqual({ characterId: 'nara', guitarId: 'petir' });
  });

  it('galat menyimpan ditampilkan sebagai toast dan loadout lama tetap', async () => {
    const palsu = buatPalsu((p) => {
      p.storage.saveProfile.mockRejectedValue(
        new AppError('penyimpanan-penuh', 'Ruang penyimpanan di perangkat ini penuh.'),
      );
    });
    bindStorage(palsu.services.storage);
    const akar = await pasang(<Loadout />, palsu);
    await klik(tombol(akar, 'Zuzu'));
    await klik(tombol(akar, 'Pakai Zuzu'));
    expect(toasts.value[0]?.tone).toBe('galat');
    expect(profile.value?.loadout.characterId).toBe('nara');
  });
});

describe('MuatPermainan', () => {
  const simpanan = (ubah: Partial<SavedGame>): SavedGame => ({
    song: { source: 'bawaan', id: 'orbit-neon' },
    title: 'Orbit Neon',
    difficulty: 'sedang',
    laneCount: 4,
    loadout: { characterId: 'nara', guitarId: 'komet' },
    snapshot: {
      version: 1,
      t: 72,
      state: {},
      noteStatuses: ['menunggu'],
      assisted: false,
    } as never,
    savedAt: Date.now() - 5 * 60_000,
    ...ubah,
  });

  it('tanpa simpanan menampilkan status kosong dengan aksi ke pustaka', async () => {
    const akar = await pasang(<MuatPermainan />, buatPalsu());
    await tunggu(() => akar.textContent?.includes('Belum ada permainan tersimpan.') ?? false);
    await klik(tombol(akar, 'Pilih lagu'));
    expect(current.value?.id).toBe('pustaka');
  });

  it('daftar empat slot, ringkasan simpanan, dan Muat melanjutkan dengan snapshot', async () => {
    const data = simpanan({});
    const palsu = buatPalsu((p) => {
      p.storage.listSaves.mockResolvedValue([{ slot: 'otomatis', data }]);
    });
    const akar = await pasang(<MuatPermainan />, palsu);
    await tunggu(() => akar.querySelectorAll('.simpanan').length === 4);
    expect(akar.textContent).toContain('Orbit Neon . Sedang . 4 lajur');
    expect(akar.textContent).toContain('1.12 dari 1.30 . 5 menit lalu');
    expect(akar.querySelectorAll('.simpanan-kosong').length).toBe(3);
    await klik(tombol(akar, 'Muat simpanan Otomatis'));
    expect(current.value).toEqual({
      id: 'persiapanLagu',
      params: {
        request: {
          song: data.song,
          difficulty: 'sedang',
          laneCount: 4,
          loadout: data.loadout,
          resume: data.snapshot,
        },
      },
    });
  });

  it('lagu lokal yang hilang menampilkan galat dan menonaktifkan Muat', async () => {
    const palsu = buatPalsu((p) => {
      p.storage.listSaves.mockResolvedValue([
        { slot: 'slot-2', data: simpanan({ song: { source: 'lokal', id: 'x' }, title: 'Lagu X' }) },
      ]);
    });
    const akar = await pasang(<MuatPermainan />, palsu);
    await tunggu(() => akar.querySelector('.simpanan-galat') !== null);
    expect(akar.textContent).toContain(
      'Lagu Lagu X sudah tidak ada di perangkat ini. Simpanan ini tidak bisa dimuat.',
    );
    expect((tombol(akar, 'Muat simpanan Slot 2') as HTMLButtonElement).disabled).toBe(true);
  });

  it('simpanan Spotify saat belum tersambung menawarkan Sambungkan Spotify', async () => {
    const palsu = buatPalsu((p) => {
      p.storage.listSaves.mockResolvedValue([
        { slot: 'slot-1', data: simpanan({ song: { source: 'spotify', track: TRACK } }) },
      ]);
    });
    const akar = await pasang(<MuatPermainan />, palsu);
    await tunggu(() => akar.querySelector('.simpanan-galat') !== null);
    expect(akar.textContent).toContain(
      'Simpanan ini memakai lagu Spotify. Sambungkan Spotify dulu.',
    );
    await klik(tombol(akar, 'Sambungkan Spotify'));
    expect(current.value?.id).toBe('spotifyHubungkan');
  });

  it('simpanan rusak diberi tahu dan masih bisa dihapus', async () => {
    const palsu = buatPalsu((p) => {
      p.storage.listSaves.mockResolvedValue([
        { slot: 'slot-3', data: simpanan({ snapshot: undefined as never }) },
      ]);
    });
    const akar = await pasang(<MuatPermainan />, palsu);
    await tunggu(() => akar.querySelector('.simpanan-galat') !== null);
    expect(akar.textContent).toContain('Simpanan ini rusak dan tidak bisa dimuat.');
    await klik(tombol(akar, 'Hapus simpanan Slot 3'));
    const dialog = document.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog.textContent).toContain('Hapus simpanan di Slot 3?');
    await klik(tombol(dialog, 'Hapus'));
    expect(palsu.storage.deleteSave).toHaveBeenCalledWith('slot-3');
  });

  it('galat membaca simpanan menampilkan pesan dan Coba lagi', async () => {
    const palsu = buatPalsu((p) => {
      p.storage.listSaves.mockRejectedValueOnce(new Error('gagal')).mockResolvedValue([]);
    });
    const akar = await pasang(<MuatPermainan />, palsu);
    await tunggu(() => akar.querySelector('[role="alert"]') !== null);
    expect(akar.textContent).toContain('Simpanan tidak bisa dibaca dari perangkat ini.');
    await klik(tombol(akar, 'Coba lagi'));
    await tunggu(() => akar.textContent?.includes('Belum ada permainan tersimpan.') ?? false);
  });
});

describe('Tentang', () => {
  it('menampilkan kredit dan Kode sumber membuka GitHub lewat platform', async () => {
    const palsu = buatPalsu();
    const akar = await pasang(<Tentang />, palsu);
    expect(akar.textContent).toContain('Fantastic Beat v0.1.0 "Pratinjau Pertama"');
    expect(akar.textContent).toContain('Chakra Petch oleh Cadson Demak');
    expect(akar.textContent).toContain('Three.js');
    await klik(tombol(akar, 'Kode sumber di GitHub'));
    expect(palsu.platform.openExternal).toHaveBeenCalledWith(
      'https://github.com/ahmadngiliyun00/fantastic-beat',
    );
  });

  it('galat membuka tautan menjadi toast', async () => {
    const palsu = buatPalsu((p) => {
      p.platform.openExternal.mockRejectedValue(new Error('gagal'));
    });
    const akar = await pasang(<Tentang />, palsu);
    await klik(tombol(akar, 'Kode sumber di GitHub'));
    expect(toasts.value[0]?.text).toBe('Tautan tidak bisa dibuka. Coba lagi.');
  });
});
