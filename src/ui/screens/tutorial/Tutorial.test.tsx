// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppContextValue } from '../../../app/context';
import type { GameController } from '../../../app/GameController';
import { panggungGagal } from '../../../app/gameState';
import { current, reset, stack, triggerBack } from '../../../app/router';
import { resetSceneCache } from '../../../app/scene';
import { profile, settings, toasts } from '../../../app/state';
import {
  buatLayananPalsu,
  jalankanFrame,
  mainkanBagan,
  rencanaUji,
  type LayananPalsu,
} from '../../../app/tutorialTestkit';
import { DEFAULT_SETTINGS } from '../../../core/settings';
import type { Profile } from '../../../core/types';
import { Tutorial } from './Tutorial';

const PEMAIN: Profile = {
  name: 'Budi',
  createdAt: 1,
  loadout: { characterId: 'nara', guitarId: 'komet' },
  tutorialDone: false,
  photosensitivityAcknowledged: true,
};

let wadah: HTMLDivElement | null = null;
let palsu: LayananPalsu;
const kontrolUtama = { exit: vi.fn() };

async function tunggu(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
}

async function pasang(): Promise<HTMLElement> {
  wadah = document.createElement('div');
  document.body.append(wadah);
  const root = wadah;
  await act(async () => {
    render(
      <AppContextValue.Provider
        value={{
          services: palsu.services,
          controller: kontrolUtama as unknown as GameController,
        }}
      >
        <Tutorial />
      </AppContextValue.Provider>,
      root,
    );
  });
  await tunggu();
  return root;
}

function cari(akar: HTMLElement, teks: string): HTMLButtonElement | undefined {
  return [...akar.querySelectorAll('button')].find(
    (b) => b.textContent?.trim() === teks || b.getAttribute('aria-label') === teks,
  );
}

function tombol(akar: HTMLElement, teks: string): HTMLButtonElement {
  const b = cari(akar, teks);
  if (!b) throw new Error(`Tombol "${teks}" tidak ada.`);
  return b;
}

async function klik(b: HTMLElement): Promise<void> {
  await act(async () => {
    b.click();
  });
  await tunggu();
}

function layar(akar: HTMLElement): HTMLElement {
  return akar.querySelector('.layar-tutorial') as HTMLElement;
}

/** Memainkan langkah yang tampil sampai bagannya habis. */
async function mainkan(akar: HTMLElement, pemain = true): Promise<void> {
  const step = Number(layar(akar).dataset.langkah) as 1 | 2 | 3 | 4 | 5;
  await act(async () => {
    mainkanBagan(palsu, step, { pemain });
  });
  await tunggu();
}

async function keLangkah(akar: HTMLElement, tujuan: number): Promise<void> {
  while (Number(layar(akar).dataset.langkah) < tujuan) {
    if (Number(layar(akar).dataset.langkah) >= 3) await mainkan(akar);
    await klik(tombol(akar, 'Lanjut'));
  }
}

beforeEach(() => {
  resetSceneCache();
  reset({ id: 'menuUtama', params: undefined }, { id: 'tutorial', params: undefined });
  profile.value = PEMAIN;
  settings.value = DEFAULT_SETTINGS;
  panggungGagal.value = false;
  toasts.value = [];
  kontrolUtama.exit.mockClear();
  palsu = buatLayananPalsu();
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

describe('status memuat, galat, dan tanpa grafis', () => {
  it('menampilkan progres dengan nama lagu, Batal, dan Lewati selama menyiapkan', async () => {
    palsu.songs.prepare.mockImplementationOnce(() => new Promise(() => undefined));
    const akar = await pasang();
    expect(akar.querySelector('h1')?.textContent).toBe('Menyiapkan tutorial');
    expect(akar.querySelector('[role="status"]')?.textContent).toContain(
      'Membuat audio Langkah Pertama',
    );
    expect(akar.querySelector('[role="progressbar"]')).not.toBeNull();
    expect(cari(akar, 'Lewati tutorial')).toBeDefined();
    await klik(tombol(akar, 'Batal'));
    expect(current.value?.id).toBe('menuUtama');
    expect(palsu.storage.saveProfile).not.toHaveBeenCalled();
  });

  it('galat memuat menampilkan pesan Indonesia dan Coba lagi memulai tutorial', async () => {
    palsu.songs.prepare.mockRejectedValueOnce(new Error('boom'));
    const akar = await pasang();
    expect(akar.querySelector('[role="alert"]')?.textContent).toContain('Ada yang tidak beres');
    await klik(tombol(akar, 'Coba lagi'));
    expect(layar(akar).dataset.langkah).toBe('1');
  });

  it('tanpa WebGL menjelaskan alasannya dan tetap bisa dilewati', async () => {
    panggungGagal.value = true;
    const akar = await pasang();
    expect(akar.querySelector('[role="alert"]')?.textContent).toContain('grafis 3D');
    await klik(tombol(akar, 'Lewati tutorial'));
    expect(profile.value?.tutorialDone).toBe(true);
    expect(current.value?.id).toBe('menuUtama');
  });
});

describe('langkah dan teks', () => {
  it('langkah 1 dan 2 memakai teks docs/03 dan menyebut tombol yang terpasang', async () => {
    const akar = await pasang();
    expect(kontrolUtama.exit).toHaveBeenCalled();
    expect(akar.textContent).toContain(
      'Ini jalur nada. Kristal datang dari kejauhan menuju gerbang.',
    );
    expect(akar.textContent).toContain('Langkah 1 dari 6');
    expect(akar.textContent).not.toContain('Tekan D');
    expect(cari(akar, 'Lewati tutorial')).toBeDefined();
    expect(cari(akar, 'Kembali')).toBeDefined();
    expect(cari(akar, 'Ulangi langkah')).toBeDefined();
    await klik(tombol(akar, 'Lanjut'));
    expect(akar.textContent).toContain('Ketuk saat kristal menyentuh gerbang.');
    expect(akar.textContent).toContain('Tekan D, F, J, atau K');
    const keycap = [...akar.querySelectorAll('.tutorial-keycap')].map((k) => k.textContent);
    expect(keycap).toEqual(['D', 'F', 'J', 'K']);
  });

  it('perangkat sentuh memakai petunjuk ketuk dan tangan bayangan saat bot menekan', async () => {
    palsu = buatLayananPalsu({ mobile: true });
    const akar = await pasang();
    await klik(tombol(akar, 'Lanjut'));
    expect(akar.textContent).toContain('Ketuk lajur di bawah garis gerbang.');
    expect(akar.querySelector('.tutorial-keycap')).toBeNull();
    expect(akar.querySelector('.tutorial-bayangan')).toBeNull();
    const nada = rencanaUji(2).chart.notes[0];
    if (!nada) throw new Error('Bagan kosong.');
    await act(async () => jalankanFrame(palsu, nada.t + 0.01));
    expect(akar.querySelector('.tutorial-bayangan')).not.toBeNull();
  });

  it('langkah 3 menyembunyikan tombol saat bermain; Jeda memunculkan Lanjutkan', async () => {
    const akar = await pasang();
    await keLangkah(akar, 3);
    expect(akar.textContent).toContain('Giliranmu. Ketuk 8 kristal berikutnya.');
    expect(akar.textContent).toContain('Kena 0 dari 8');
    expect(akar.querySelector('.tutorial-aksi')).toBeNull();
    await klik(tombol(akar, 'Jeda'));
    expect(layar(akar).dataset.fase).toBe('jeda');
    expect(akar.textContent).toContain('Dijeda');
    expect(cari(akar, 'Kembali')).toBeDefined();
    expect(cari(akar, 'Ulangi langkah')).toBeDefined();
    await klik(tombol(akar, 'Lanjutkan'));
    expect(layar(akar).dataset.fase).toBe('berjalan');
  });

  it('langkah 3 berhasil menampilkan "Bagus, lanjutkan" dan tombol Lanjut berfokus', async () => {
    const akar = await pasang();
    await keLangkah(akar, 3);
    await mainkan(akar);
    expect(akar.textContent).toContain('Bagus, lanjutkan');
    expect(document.activeElement).toBe(tombol(akar, 'Lanjut'));
  });

  it('langkah 3 tidak berhasil menawarkan Ulangi langkah tanpa Lanjut', async () => {
    const akar = await pasang();
    await keLangkah(akar, 3);
    await mainkan(akar, false);
    expect(akar.textContent).toContain('Belum cukup kena.');
    expect(cari(akar, 'Lanjut')).toBeUndefined();
    await klik(tombol(akar, 'Ulangi langkah'));
    expect(layar(akar).dataset.fase).toBe('berjalan');
    expect(layar(akar).dataset.langkah).toBe('3');
  });

  it('langkah 4 dan 5 memakai teks hold, pengali, dan tombol skill', async () => {
    const akar = await pasang();
    await keLangkah(akar, 4);
    expect(akar.textContent).toContain(
      'Kristal berekor: tekan saat kepalanya sampai, tahan sampai ekornya habis.',
    );
    await mainkan(akar);
    await klik(tombol(akar, 'Lanjut'));
    expect(akar.textContent).toContain(
      'Combo menaikkan pengali. Saat bola energi penuh, ketuk bola itu untuk memakai skill.',
    );
    expect(akar.textContent).toContain('Tekan Enter untuk memakai skill.');
  });
});

describe('Kembali, Lewati, dan selesai', () => {
  it('Kembali mundur satu langkah; di langkah 1 keluar tanpa menandai selesai', async () => {
    const akar = await pasang();
    await klik(tombol(akar, 'Lanjut'));
    await klik(tombol(akar, 'Kembali'));
    expect(layar(akar).dataset.langkah).toBe('1');
    await klik(tombol(akar, 'Kembali'));
    expect(current.value?.id).toBe('menuUtama');
    expect(palsu.storage.saveProfile).not.toHaveBeenCalled();
  });

  it('Escape saat bermain menjeda, lalu Escape lagi melanjutkan', async () => {
    const akar = await pasang();
    await keLangkah(akar, 3);
    await act(async () => void triggerBack());
    expect(layar(akar).dataset.fase).toBe('jeda');
    await act(async () => void triggerBack());
    expect(layar(akar).dataset.fase).toBe('berjalan');
  });

  it('Lewati meminta konfirmasi; Lanjutkan meneruskan langkah', async () => {
    const akar = await pasang();
    await klik(tombol(akar, 'Lewati tutorial'));
    const dialog = akar.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog.textContent).toContain('Lewati tutorial?');
    expect(dialog.textContent).toContain('Kamu bisa membukanya lagi dari menu.');
    expect(layar(akar).dataset.fase).toBe('jeda');
    await klik(tombol(dialog, 'Lanjutkan'));
    expect(akar.querySelector('[role="dialog"]')).toBeNull();
    expect(layar(akar).dataset.fase).toBe('berjalan');
    expect(palsu.storage.saveProfile).not.toHaveBeenCalled();
  });

  it('Lewati yang dikonfirmasi menyimpan tutorialDone dan kembali ke menu', async () => {
    const akar = await pasang();
    await klik(tombol(akar, 'Lewati tutorial'));
    await klik(tombol(akar.querySelector('[role="dialog"]') as HTMLElement, 'Lewati tutorial'));
    expect(palsu.storage.saveProfile).toHaveBeenCalledWith(
      expect.objectContaining({ tutorialDone: true }),
    );
    expect(current.value?.id).toBe('menuUtama');
  });

  it('langkah 6 membuka Detail lagu Orbit Neon tingkat Mudah', async () => {
    settings.value = {
      ...DEFAULT_SETTINGS,
      gameplay: { ...DEFAULT_SETTINGS.gameplay, difficulty: 'sulit' },
    };
    const akar = await pasang();
    await keLangkah(akar, 6);
    expect(akar.textContent).toContain('Kamu siap. Coba Orbit Neon di tingkat Mudah.');
    expect(akar.querySelector('.hud')).toBeNull();
    expect(profile.value?.tutorialDone).toBe(true);
    await klik(tombol(akar, 'Main Orbit Neon'));
    expect(stack.value.map((e) => e.id)).toEqual(['menuUtama', 'pustaka', 'detailLagu']);
    expect(current.value?.params).toEqual({ song: { source: 'bawaan', id: 'orbit-neon' } });
    expect(settings.value.gameplay.difficulty).toBe('mudah');
  });

  it('langkah 6: Ke menu membuka Menu utama', async () => {
    const akar = await pasang();
    await keLangkah(akar, 6);
    await klik(tombol(akar, 'Ke menu'));
    expect(stack.value.map((e) => e.id)).toEqual(['menuUtama']);
  });
});
