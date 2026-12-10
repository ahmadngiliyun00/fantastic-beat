// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppContextValue } from '../../../app/context';
import type { GameController } from '../../../app/GameController';
import { current, reset } from '../../../app/router';
import { resetSceneCache } from '../../../app/scene';
import { bindStorage, settings, toasts } from '../../../app/state';
import { createChartService } from '../../../chart';
import { DEFAULT_SETTINGS } from '../../../core/settings';
import type { Services, SongPlayer } from '../../../core/services';
import type { SpotifyPrep, SpotifyTrack } from '../../../core/types';
import { Kalibrasi } from './Kalibrasi';
import { PersiapanKetukan } from './PersiapanKetukan';
import { perangkatDipilih } from './parts/perangkatSpotify';

const TRACK: SpotifyTrack = {
  id: 'trk1',
  uri: 'spotify:track:trk1',
  name: 'Lagu Uji',
  artists: ['Artis Uji'],
  album: 'Album',
  imageUrl: null,
  durationMs: 200000,
  isrc: null,
  isPlayable: true,
};

let wadah: HTMLElement | null = null;

function pasang(services: Services, vnode: preact.ComponentChild): HTMLElement {
  wadah = document.createElement('div');
  document.body.appendChild(wadah);
  const konteks = { services, controller: {} as GameController };
  act(() => {
    render(
      <AppContextValue.Provider value={konteks}>{vnode}</AppContextValue.Provider>,
      wadah as HTMLElement,
    );
  });
  return wadah;
}

function klikTeks(akar: HTMLElement, teks: string, selektor = 'button'): void {
  const el = [...akar.querySelectorAll<HTMLElement>(selektor)].find((e) =>
    e.textContent?.includes(teks),
  );
  if (!el) throw new Error(`Elemen "${teks}" tidak ditemukan`);
  act(() => el.click());
}

/** Ketukan dengan timeStamp tertentu, seperti event sentuh yang membawa waktu domain performance.now(). */
function ketuk(perfMs: number): void {
  const e = new KeyboardEvent('keydown', { code: 'Space', bubbles: true });
  Object.defineProperty(e, 'timeStamp', { value: perfMs });
  act(() => {
    window.dispatchEvent(e);
  });
}

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
  resetSceneCache();
  settings.value = DEFAULT_SETTINGS;
  toasts.value = [];
  perangkatDipilih.value = null;
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  if (wadah) {
    act(() => render(null, wadah as HTMLElement));
    wadah.remove();
    wadah = null;
  }
  document.body.innerHTML = '';
});

describe('Kalibrasi', () => {
  function layananKalibrasi(klik: number[]) {
    const stop = vi.fn();
    const metronome = { start: vi.fn(), stop, clickTimesPerfMs: () => klik };
    const services = {
      audio: { unlock: vi.fn(async () => undefined), createMetronome: () => metronome },
      storage: { saveSettings: vi.fn(), loadSettings: () => DEFAULT_SETTINGS },
      renderer: { setScene: vi.fn() },
    } as unknown as Services;
    return { services, metronome, stop };
  }

  it('langkah 1 sampai 2: mengukur offset dari 16 ketukan lalu menyimpan kedua offset', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const klik = Array.from({ length: 24 }, (_, i) => 1000 + i * 600);
    const { services, metronome, stop } = layananKalibrasi(klik);
    bindStorage(services.storage);
    reset({ id: 'pengaturan', params: undefined }, { id: 'kalibrasi', params: undefined });
    const el = pasang(services, <Kalibrasi />);

    expect(el.textContent).toContain('Abaikan 4 klik pertama.');
    klikTeks(el, 'Mulai');
    await act(async () => {
      await Promise.resolve();
    });
    expect(metronome.start).toHaveBeenCalledWith(100);
    expect(el.textContent).toContain('Ketukan 0 dari 16');

    // Ketukan pada 4 klik pertama diabaikan, 16 berikutnya dihitung dengan selisih +20 ms.
    for (let i = 0; i < 4; i++) ketuk((klik[i] as number) + 20);
    expect(el.textContent).toContain('Ketukan 0 dari 16');
    for (let i = 4; i < 20; i++) ketuk((klik[i] as number) + 20);
    expect(el.textContent).toContain('Ketukan 16 dari 16');

    await act(async () => {
      vi.advanceTimersByTime(800);
    });
    expect(el.textContent).toContain('Offset audio: +20 ms');
    expect(stop).toHaveBeenCalled();

    klikTeks(el, 'Lanjut ke langkah 2');
    expect(el.textContent).toContain('2 dari 2');
    const slider = el.querySelector<HTMLInputElement>('input[type="range"]') as HTMLInputElement;
    act(() => {
      slider.value = '-35';
      slider.dispatchEvent(new Event('input', { bubbles: true }));
    });
    klikTeks(el, 'Simpan');
    expect(settings.value.audio.audioOffsetMs).toBe(20);
    expect(settings.value.audio.visualOffsetMs).toBe(-35);
    expect(current.value?.id).toBe('pengaturan');
  });

  it('Batal keluar tanpa mengubah offset lama dan menghentikan metronom', async () => {
    const { services, stop } = layananKalibrasi([1000]);
    bindStorage(services.storage);
    settings.value = {
      ...DEFAULT_SETTINGS,
      audio: { ...DEFAULT_SETTINGS.audio, audioOffsetMs: 12 },
    };
    reset({ id: 'pengaturan', params: undefined }, { id: 'kalibrasi', params: undefined });
    const el = pasang(services, <Kalibrasi />);
    klikTeks(el, 'Mulai');
    await act(async () => {
      await Promise.resolve();
    });
    klikTeks(el, 'Batal');
    expect(stop).toHaveBeenCalled();
    expect(settings.value.audio.audioOffsetMs).toBe(12);
    expect(current.value?.id).toBe('pengaturan');
  });

  it('galat audio tampil dengan tombol Coba lagi', async () => {
    const { services } = layananKalibrasi([]);
    (services.audio.unlock as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('terkunci'),
    );
    const el = pasang(services, <Kalibrasi />);
    klikTeks(el, 'Mulai');
    await act(async () => {
      await Promise.resolve();
    });
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Suara belum menyala');
    expect(el.textContent).toContain('Coba lagi');
  });
});

describe('PersiapanKetukan', () => {
  function layananKetukan() {
    let t = 0;
    const player = {
      kind: 'spotify-connect',
      syncQuality: 'perkiraan',
      durationSec: 200,
      playing: true,
      now: () => 0,
      // Waktu-lagu palsu: ketukan ke-n jatuh tepat di n * 0,5 detik (120 BPM) dengan awal 1,5 detik.
      toSongTime: () => 1.5 + 0.5 * t++,
      play: vi.fn(async () => undefined),
      pause: vi.fn(async () => undefined),
      stop: vi.fn(async () => undefined),
      setRate: vi.fn(),
      nudge: vi.fn(),
      onEnded: () => () => undefined,
      dispose: vi.fn(),
    } as unknown as SongPlayer;
    const putSpotifyPrep = vi.fn(async (_p: SpotifyPrep) => undefined);
    const services = {
      spotify: {
        configured: true,
        connected: true,
        canUseBrowserPlayer: () => true,
        createPlayer: vi.fn(async () => player),
        devices: async () => [],
        openSpotifyApp: vi.fn(),
      },
      storage: { putSpotifyPrep },
      charts: createChartService(),
      platform: { pickAudioFile: vi.fn(async () => null) },
      audio: {},
      analysis: {},
      renderer: { setScene: vi.fn() },
    } as unknown as Services;
    return { services, player, putSpotifyPrep };
  }

  function bukaDenganLagu(services: Services): HTMLElement {
    reset(
      { id: 'detailLagu', params: undefined },
      { id: 'persiapanKetukan', params: { track: TRACK } },
    );
    return pasang(services, <PersiapanKetukan />);
  }

  it('tanpa lagu terpilih menampilkan status kosong dengan jalan ke pustaka', () => {
    const { services } = layananKetukan();
    reset({ id: 'persiapanKetukan', params: undefined });
    const el = pasang(services, <PersiapanKetukan />);
    expect(el.textContent).toContain('Belum ada lagu Spotify yang dipilih');
    klikTeks(el, 'Pilih lagu di pustaka');
    expect(current.value?.id).toBe('pustaka');
  });

  it('Simpan nonaktif sampai 8 ketukan, lalu menyimpan SpotifyPrep dari ketukan', async () => {
    const { services, putSpotifyPrep } = layananKetukan();
    bindStorage(services.storage as never);
    const el = bukaDenganLagu(services);
    const simpan = (): HTMLButtonElement =>
      [...el.querySelectorAll<HTMLButtonElement>('button')].find(
        (b) => b.textContent === 'Simpan',
      ) as HTMLButtonElement;

    expect(simpan().disabled).toBe(true);
    expect(el.textContent).toContain('Butuh 8 ketukan lagi.');

    klikTeks(el, 'Putar dan mulai');
    await act(async () => {
      await Promise.resolve();
    });
    for (let i = 0; i < 7; i++) ketuk(1000 + i);
    expect(el.textContent).toContain('Butuh 1 ketukan lagi.');
    expect(simpan().disabled).toBe(true);
    ketuk(2000);
    expect(simpan().disabled).toBe(false);
    expect(el.textContent).toContain('120,0');
    expect(el.textContent).toContain('Stabil');

    klikTeks(el, 'Simpan');
    await act(async () => {
      await Promise.resolve();
    });
    expect(putSpotifyPrep).toHaveBeenCalledTimes(1);
    const prep = putSpotifyPrep.mock.calls[0]?.[0] as SpotifyPrep;
    expect(prep).toMatchObject({ trackId: 'trk1', source: 'ketuk', beatsPerBar: 4 });
    expect(prep.bpm).toBeCloseTo(120, 1);
    expect(prep.firstBeatSec).toBeCloseTo(1.5, 2);
    expect(current.value?.id).toBe('detailLagu');
  });

  it('Masukkan BPM sendiri: BPM di luar rentang ditolak dan Simpan butuh 4 ketukan', async () => {
    const { services, putSpotifyPrep } = layananKetukan();
    bindStorage(services.storage as never);
    const el = bukaDenganLagu(services);
    klikTeks(el, 'Masukkan BPM sendiri');
    const isian = el.querySelector<HTMLInputElement>('input.isian') as HTMLInputElement;
    act(() => {
      isian.value = '300';
      isian.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(el.textContent).toContain('BPM harus antara 40 dan 250.');
    act(() => {
      isian.value = '120';
      isian.dispatchEvent(new Event('input', { bubbles: true }));
    });
    klikTeks(el, 'Putar dan mulai');
    await act(async () => {
      await Promise.resolve();
    });
    for (let i = 0; i < 4; i++) ketuk(1000 + i);
    klikTeks(el, 'Simpan');
    await act(async () => {
      await Promise.resolve();
    });
    const prep = putSpotifyPrep.mock.calls[0]?.[0] as SpotifyPrep;
    expect(prep).toMatchObject({ source: 'manual', bpm: 120 });
  });

  it('ketukan belum stabil meminta konfirmasi sebelum menyimpan', async () => {
    const { services, putSpotifyPrep, player } = layananKetukan();
    bindStorage(services.storage as never);
    // Selang acak 0,3 sampai 0,7 detik membuat simpangan di atas 30 ms.
    const selang = [0.31, 0.72, 0.4, 0.66, 0.35, 0.7, 0.33, 0.68, 0.45];
    let waktu = 1;
    let i = 0;
    (player as unknown as { toSongTime: () => number }).toSongTime = () => {
      waktu += selang[i++ % selang.length] as number;
      return waktu;
    };
    const el = bukaDenganLagu(services);
    klikTeks(el, 'Putar dan mulai');
    await act(async () => {
      await Promise.resolve();
    });
    for (let n = 0; n < 9; n++) ketuk(1000 + n);
    expect(el.textContent).toContain('Belum stabil');
    klikTeks(el, 'Simpan');
    expect(document.body.textContent).toContain('Ketukanmu belum stabil');
    expect(putSpotifyPrep).not.toHaveBeenCalled();
    klikTeks(document.body, 'Simpan', '[role="dialog"] button');
    await act(async () => {
      await Promise.resolve();
    });
    expect(putSpotifyPrep).toHaveBeenCalledTimes(1);
  });

  it('galat tanpa perangkat membuka dialog Pilih perangkat', async () => {
    const { services } = layananKetukan();
    const { AppError } = await import('../../../core/errors');
    (services.spotify.createPlayer as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new AppError('spotify-tanpa-perangkat', 'Tidak ada perangkat Spotify yang aktif.'),
    );
    const el = bukaDenganLagu(services);
    klikTeks(el, 'Putar dan mulai');
    await act(async () => {
      await Promise.resolve();
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(document.body.querySelector('[role="dialog"]')?.textContent).toContain('Putar di mana?');
    expect(document.body.textContent).toContain('Tidak ada perangkat Spotify yang aktif.');
  });
});
