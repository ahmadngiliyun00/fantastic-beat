// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppContextValue } from '../../../app/context';
import type { GameController } from '../../../app/GameController';
import { current, reset } from '../../../app/router';
import { resetSceneCache } from '../../../app/scene';
import { bindStorage, profile, settings, toasts } from '../../../app/state';
import { DEFAULT_SETTINGS } from '../../../core/settings';
import type { Services } from '../../../core/services';
import { Pengaturan } from './Pengaturan';
import { kategoriTerbuka } from './parts/navigasi';
import { SpotifyHubungkan } from './SpotifyHubungkan';

interface Palsu {
  services: Services;
  saveSettings: ReturnType<typeof vi.fn>;
  shareText: ReturnType<typeof vi.fn>;
  clearAll: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
  connect: ReturnType<typeof vi.fn>;
}

function buatLayanan(opsi: { dikonfigurasi?: boolean } = {}): Palsu {
  const saveSettings = vi.fn();
  const shareText = vi.fn(async () => undefined);
  const clearAll = vi.fn(async () => undefined);
  const disconnect = vi.fn();
  const connect = vi.fn(async () => undefined);
  const services = {
    platform: {
      native: false,
      mobile: false,
      os: 'web',
      shareText,
      openExternal: vi.fn(async () => undefined),
    },
    storage: {
      loadSettings: () => DEFAULT_SETTINGS,
      saveSettings,
      saveProfile: vi.fn(async () => undefined),
      listLocalSongs: async () => [{}, {}],
      listSaves: async () => [{}],
      exportAll: async () =>
        JSON.stringify({ format: 'fantastic-beat-cadangan', spotifyPrep: [{}] }),
      importAll: vi.fn(async () => undefined),
      clearAll,
    },
    audio: { playSfx: vi.fn() },
    input: { captureNextKey: () => new Promise(() => undefined) },
    renderer: { setScene: vi.fn() },
    spotify: {
      configured: opsi.dikonfigurasi ?? true,
      connected: false,
      user: () => null,
      connect,
      disconnect,
      devices: async () => [],
      canUseBrowserPlayer: () => false,
      openSpotifyApp: vi.fn(async () => undefined),
    },
  } as unknown as Services;
  return { services, saveSettings, shareText, clearAll, disconnect, connect };
}

let wadah: HTMLElement | null = null;

function pasang(palsu: Palsu, vnode: preact.ComponentChild): HTMLElement {
  wadah = document.createElement('div');
  document.body.appendChild(wadah);
  const konteks = { services: palsu.services, controller: {} as GameController };
  act(() => {
    render(
      <AppContextValue.Provider value={konteks}>{vnode}</AppContextValue.Provider>,
      wadah as HTMLElement,
    );
  });
  return wadah;
}

async function tunggu(): Promise<void> {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
}

function klikTeks(akar: HTMLElement, teks: string, selektor = 'button'): void {
  const el = [...akar.querySelectorAll<HTMLElement>(selektor)].find((e) =>
    e.textContent?.includes(teks),
  );
  if (!el) throw new Error(`Elemen "${teks}" tidak ditemukan`);
  act(() => el.click());
}

/** happy-dom berukuran 1024 x 768 sehingga rasio lanskap; tes memilih orientasinya sendiri. */
function aturLanskap(lanskap: boolean): void {
  vi.stubGlobal('matchMedia', (kueri: string) => ({
    matches: lanskap && kueri.includes('min-aspect-ratio'),
    media: kueri,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

beforeEach(() => {
  aturLanskap(false);
  resetSceneCache();
  settings.value = DEFAULT_SETTINGS;
  profile.value = null;
  toasts.value = [];
  kategoriTerbuka.value = null;
  reset({ id: 'menuUtama', params: undefined }, { id: 'pengaturan', params: undefined });
});

afterEach(() => {
  vi.unstubAllGlobals();
  if (wadah) {
    act(() => render(null, wadah as HTMLElement));
    wadah.remove();
    wadah = null;
  }
  document.body.innerHTML = '';
});

describe('Pengaturan', () => {
  it('potret: menampilkan daftar tujuh kategori sebagai navigasi', () => {
    const palsu = buatLayanan();
    const el = pasang(palsu, <Pengaturan />);
    const item = [...el.querySelectorAll('nav button')].map((b) => b.textContent?.trim());
    expect(item).toEqual([
      'Permainan',
      'Kontrol',
      'Audio',
      'Grafis',
      'Tampilan',
      'Akun dan Koneksi',
      'Data',
    ]);
    expect(el.querySelector('h1')?.textContent).toBe('Pengaturan');
  });

  it('lanskap: daftar kategori dan isi tampil berdampingan dengan Permainan terpilih', () => {
    aturLanskap(true);
    const palsu = buatLayanan();
    const el = pasang(palsu, <Pengaturan />);
    expect(el.querySelector('.pg-lanskap nav')).not.toBeNull();
    expect(el.querySelector('nav [aria-current="page"]')?.textContent?.trim()).toBe('Permainan');
    expect(el.textContent).toContain('Kecepatan nada');
    klikTeks(el, 'Audio', 'nav button');
    expect(el.querySelector('nav [aria-current="page"]')?.textContent?.trim()).toBe('Audio');
    expect(el.textContent).toContain('Volume musik');
  });

  it('memilih kategori membuka halamannya dan Kembali kembali ke daftar', () => {
    const palsu = buatLayanan();
    const el = pasang(palsu, <Pengaturan />);
    klikTeks(el, 'Grafis', 'nav button');
    expect(el.querySelector('h1')?.textContent).toBe('Grafis');
    expect(el.querySelector('nav')).toBeNull();
    klikTeks(el, 'Pengaturan', 'header button');
    expect(el.querySelector('nav')).not.toBeNull();
  });

  it('mengubah sakelar langsung berlaku dan disimpan', () => {
    const palsu = buatLayanan();
    bindStorage(palsu.services.storage);
    const el = pasang(palsu, <Pengaturan />);
    klikTeks(el, 'Grafis', 'nav button');
    expect(settings.value.graphics.showFps).toBe(false);
    klikTeks(el, 'Tampilkan FPS', '[role="switch"]');
    expect(settings.value.graphics.showFps).toBe(true);
    expect(palsu.saveSettings).toHaveBeenCalledTimes(1);
  });

  it('pilihan segmen mengubah toleransi dan keterangan jendelanya', () => {
    const palsu = buatLayanan();
    bindStorage(palsu.services.storage);
    const el = pasang(palsu, <Pengaturan />);
    klikTeks(el, 'Permainan', 'nav button');
    expect(el.textContent).toContain('Jendela Sempurna 50 ms');
    klikTeks(el, 'Santai', '[role="radio"]');
    expect(settings.value.gameplay.tolerance).toBe('santai');
    expect(el.textContent).toContain('Jendela Sempurna 70 ms');
  });

  it('Kontrol: menampilkan tombol bawaan dan pesan gamepad kosong', () => {
    const palsu = buatLayanan();
    const el = pasang(palsu, <Pengaturan />);
    klikTeks(el, 'Kontrol', 'nav button');
    expect(el.textContent).toContain('Belum ada gamepad tersambung.');
    const baris = [...el.querySelectorAll('.pg-tombol-baris')].map((b) =>
      b.getAttribute('aria-label'),
    );
    expect(baris[0]).toBe('Ubah tombol Lajur 1, sekarang D');
    // Tanpa gamepad semua baris gamepad nonaktif, jadi tidak ada kontrol yang tampak hidup tanpa efek.
    const gamepad = [...el.querySelectorAll<HTMLButtonElement>('.pg-tombol-baris')].filter((b) =>
      b.getAttribute('aria-label')?.includes('LT'),
    );
    expect(gamepad.every((b) => b.disabled)).toBe(true);
  });

  it('Kontrol: Kembalikan ke bawaan meminta konfirmasi lalu memulihkan tombol', () => {
    const palsu = buatLayanan();
    bindStorage(palsu.services.storage);
    settings.value = {
      ...DEFAULT_SETTINGS,
      controls: { ...DEFAULT_SETTINGS.controls, lanes4: ['KeyQ', 'KeyW', 'KeyE', 'KeyR'] },
    };
    const el = pasang(palsu, <Pengaturan />);
    klikTeks(el, 'Kontrol', 'nav button');
    klikTeks(el, 'Kembalikan ke bawaan');
    expect(document.body.textContent).toContain('Kembalikan semua tombol ke bawaan?');
    klikTeks(document.body, 'Kembalikan', '[role="dialog"] button');
    expect(settings.value.controls.lanes4).toEqual(DEFAULT_SETTINGS.controls.lanes4);
  });

  it('Akun: tanpa Spotify tersambung ada tombol Sambungkan dan layanan lain berstatus Segera hadir', () => {
    const palsu = buatLayanan();
    const el = pasang(palsu, <Pengaturan />);
    klikTeks(el, 'Akun dan Koneksi', 'nav button');
    expect(el.textContent).toContain('Spotify belum tersambung.');
    expect(el.textContent).toContain('Tentang risiko Spotify');
    const segera = [...el.querySelectorAll('[aria-disabled="true"]')].map((e) => e.textContent);
    expect(segera.some((t) => t?.includes('YouTube Music'))).toBe(true);
    expect(segera.some((t) => t?.includes('Masuk dengan Google'))).toBe(true);
    expect(segera.some((t) => t?.includes('Masuk dengan GitHub'))).toBe(true);
    klikTeks(el, 'Sambungkan Spotify');
    expect(current.value?.id).toBe('spotifyHubungkan');
  });

  it('Akun: Client ID tidak sah menampilkan galat dan tidak disimpan', () => {
    const palsu = buatLayanan();
    bindStorage(palsu.services.storage);
    const el = pasang(palsu, <Pengaturan />);
    klikTeks(el, 'Akun dan Koneksi', 'nav button');
    const isian = el.querySelector<HTMLInputElement>(
      'input#' + CSS.escape(labelId(el, 'Client ID')),
    );
    expect(isian).not.toBeNull();
    act(() => {
      (isian as HTMLInputElement).value = 'abc def!';
      (isian as HTMLInputElement).dispatchEvent(new Event('input', { bubbles: true }));
    });
    act(() => {
      (isian as HTMLInputElement).dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
      );
    });
    expect(el.textContent).toContain('Client ID hanya berisi huruf dan angka');
    expect(settings.value.spotify.clientIdOverride).toBe('');
  });

  it('Data: ringkasan memuat angka nyata lalu ekspor memanggil shareText dengan nama berkas bertanggal', async () => {
    const palsu = buatLayanan();
    const el = pasang(palsu, <Pengaturan />);
    klikTeks(el, 'Data', 'nav button');
    await tunggu();
    expect(el.textContent).toContain('Lagu lokal: 2 . Simpanan: 1 . Persiapan Spotify: 1');
    klikTeks(el, 'Ekspor cadangan');
    await tunggu();
    expect(palsu.shareText).toHaveBeenCalledTimes(1);
    const [nama, isi] = palsu.shareText.mock.calls[0] as [string, string];
    expect(nama).toMatch(/^fantastic-beat-cadangan-\d{4}-\d{2}-\d{2}\.json$/);
    expect(isi).toContain('fantastic-beat-cadangan');
  });

  it('Data: Hapus semua data meminta konfirmasi, Batal tidak menghapus, Hapus kembali ke Peringatan', async () => {
    const palsu = buatLayanan();
    const el = pasang(palsu, <Pengaturan />);
    klikTeks(el, 'Data', 'nav button');
    await tunggu();
    klikTeks(el, 'Hapus semua data');
    expect(document.body.textContent).toContain('Ini tidak bisa dibatalkan.');
    klikTeks(document.body, 'Batal', '[role="dialog"] button');
    expect(palsu.clearAll).not.toHaveBeenCalled();
    klikTeks(el, 'Hapus semua data');
    klikTeks(document.body, 'Hapus semua data', '[role="dialog"] button');
    await tunggu();
    expect(palsu.clearAll).toHaveBeenCalledTimes(1);
    expect(palsu.disconnect).toHaveBeenCalledTimes(1);
    expect(current.value?.id).toBe('peringatan');
  });
});

function labelId(akar: HTMLElement, teks: string): string {
  const label = [...akar.querySelectorAll('label')].find((l) => l.textContent === teks);
  if (!label) throw new Error(`Label ${teks} tidak ada`);
  return label.getAttribute('for') ?? '';
}

describe('SpotifyHubungkan', () => {
  it('menampilkan catatan risiko dan tombol Sambungkan yang memanggil spotify.connect', async () => {
    const palsu = buatLayanan();
    const el = pasang(palsu, <SpotifyHubungkan />);
    expect(el.textContent).toContain('Main dengan lagu Spotify-mu');
    expect(el.textContent).toContain('Tentang risiko Spotify');
    klikTeks(el, 'Saya mengerti, sambungkan Spotify');
    await tunggu();
    expect(palsu.connect).toHaveBeenCalledTimes(1);
  });

  it('Spotify belum diatur: tombol utama langsung membawa ke Akun dan Koneksi', () => {
    const palsu = buatLayanan({ dikonfigurasi: false });
    const el = pasang(palsu, <SpotifyHubungkan />);
    const buttons = [...el.querySelectorAll<HTMLButtonElement>('button')];
    // Tidak ada tombol Sambungkan yang mati; tombol utama berpindah ke pengisian Client ID.
    expect(buttons.some((b) => b.textContent?.includes('Saya mengerti'))).toBe(false);
    expect(el.textContent).toContain('Isi Client ID di Pengaturan > Akun dan Koneksi.');
    klikTeks(el, 'Isi Client ID di Akun dan Koneksi');
    expect(current.value?.id).toBe('pengaturan');
  });

  it('galat dari connect tampil dengan tombol Coba lagi', async () => {
    const palsu = buatLayanan();
    palsu.connect.mockRejectedValueOnce(new Error('x'));
    const el = pasang(palsu, <SpotifyHubungkan />);
    klikTeks(el, 'Saya mengerti, sambungkan Spotify');
    await tunggu();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Ada yang tidak beres');
    expect(el.textContent).toContain('Coba lagi');
  });
});
