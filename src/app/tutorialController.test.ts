// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '../core/errors';
import { DEFAULT_SETTINGS } from '../core/settings';
import type { Profile } from '../core/types';
import { hud, judgementPop, phase } from './gameState';
import { resetSceneCache } from './scene';
import { profile, settings, toasts } from './state';
import { createTutorialController, type TutorialController } from './tutorialController';
import {
  buatLayananPalsu,
  jalankanFrame,
  mainkanBagan,
  rencanaUji as rencana,
  tekanLajur,
  type LayananPalsu,
} from './tutorialTestkit';

const PEMAIN: Profile = {
  name: 'Budi',
  createdAt: 1,
  loadout: { characterId: 'nara', guitarId: 'komet' },
  tutorialDone: false,
  photosensitivityAcknowledged: true,
};

let palsu: LayananPalsu;
let kontrol: TutorialController;

const frame = (t: number): void => jalankanFrame(palsu, t);

/** Memutar langkah aktif sampai bagannya habis. true bila pemain memakai skill. */
async function mainkan(opsi: { pemain?: boolean; skill?: boolean } = {}): Promise<boolean> {
  const { step } = kontrol.state.value;
  if (step === 6) return false;
  const skillDipakai = mainkanBagan(palsu, step, opsi);
  await vi.advanceTimersByTimeAsync(5);
  return skillDipakai;
}

async function mulai(): Promise<void> {
  await kontrol.load();
  await vi.advanceTimersByTimeAsync(5);
}

async function lanjut(): Promise<void> {
  kontrol.send({ type: 'lanjut' });
  await vi.advanceTimersByTimeAsync(5);
}

async function keLangkah(step: 2 | 3 | 4 | 5 | 6): Promise<void> {
  await mulai();
  while (kontrol.state.value.step < step) {
    const sebelum = kontrol.state.value.step;
    if (sebelum >= 3) await mainkan({ pemain: true });
    await lanjut();
    // Tanpa penjaga ini, langkah yang tidak lulus membuat tes berputar selamanya.
    if (kontrol.state.value.step === sebelum) throw new Error(`Langkah ${sebelum} tidak lulus.`);
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  resetSceneCache();
  profile.value = PEMAIN;
  settings.value = DEFAULT_SETTINGS;
  toasts.value = [];
  palsu = buatLayananPalsu();
  kontrol = createTutorialController(palsu.services);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  kontrol.dispose();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('memuat lagu tutorial', () => {
  it('merender Langkah Pertama, melaporkan progres, lalu memulai langkah 1 dengan scene permainan', async () => {
    expect(kontrol.state.value.phase).toBe('memuat');
    await mulai();
    expect(palsu.songs.prepare).toHaveBeenCalledWith('langkah-pertama', expect.any(Function));
    expect(kontrol.progress.value).toBe(1);
    expect(kontrol.state.value).toMatchObject({ step: 1, phase: 'berjalan' });
    const spek = palsu.renderer.setScene.mock.calls.at(-1)?.[0];
    expect(spek).toMatchObject({ kind: 'permainan', stage: 'orbit-neon' });
    expect(spek.chart.meta.laneCount).toBe(4);
    expect(palsu.pemutar.play).toHaveBeenCalledTimes(1);
    expect(palsu.platform.keepAwake).toHaveBeenLastCalledWith(true);
    expect(palsu.renderer.frame()).not.toBeNull();
  });

  it('galat saat merender menampilkan pesan Indonesia dan Coba lagi memulai dari langkah 1', async () => {
    palsu.songs.prepare.mockRejectedValueOnce(
      new AppError('tidak-dikenal', 'Lagu bawaan ini tidak ditemukan. Pilih lagu lain.'),
    );
    await mulai();
    expect(kontrol.state.value.phase).toBe('galat');
    expect(kontrol.error.value).toBe('Lagu bawaan ini tidak ditemukan. Pilih lagu lain.');
    await mulai();
    expect(kontrol.error.value).toBeNull();
    expect(kontrol.state.value).toMatchObject({ step: 1, phase: 'berjalan' });
  });

  it('galat tak dikenal diganti pesan umum, bukan teks mentah', async () => {
    palsu.songs.prepare.mockRejectedValueOnce(new Error('boom'));
    await mulai();
    expect(kontrol.error.value).not.toContain('boom');
    expect(kontrol.error.value).toContain('Ada yang tidak beres');
  });
});

describe('langkah menonton', () => {
  it('langkah 1: bot menekan senyap tanpa penilaian di HUD, lalu lulus saat bagan habis', async () => {
    await mulai();
    frame((rencana(1).chart.notes[0]?.t ?? 0) + 0.01);
    expect(judgementPop.value).toBeNull();
    expect(hud.value).toMatchObject({ score: 0, combo: 0 });
    expect(palsu.renderer.setLanePressed).not.toHaveBeenCalledWith(0, true);
    expect(palsu.input.setMode).toHaveBeenLastCalledWith('menu');
    await mainkan();
    expect(kontrol.state.value.phase).toBe('lulus');
    expect(kontrol.stats.value.hits).toBe(0);
  });

  it('langkah 2: tombol menyala saat bot menekan dan padam setelahnya', async () => {
    await keLangkah(2);
    const pertama = rencana(2).chart.notes[0];
    if (!pertama) throw new Error('Bagan kosong.');
    frame(pertama.t + 0.01);
    expect(kontrol.lit.value[pertama.lane]).toBe(true);
    expect(kontrol.botMenekan.value).toBe(true);
    expect(palsu.renderer.setLanePressed).toHaveBeenCalledWith(pertama.lane, true);
    expect(judgementPop.value?.kind).toBe('sempurna');
    frame(pertama.t + 0.2);
    expect(kontrol.lit.value[pertama.lane]).toBe(false);
    expect(kontrol.botMenekan.value).toBe(false);
  });
});

describe('langkah mencoba', () => {
  it('langkah 3 memakai mode permainan dan lulus bila pemain menekan delapan nada', async () => {
    await keLangkah(3);
    expect(palsu.input.setMode).toHaveBeenLastCalledWith('permainan');
    expect(phase.value).toBe('bermain');
    await mainkan({ pemain: true });
    expect(kontrol.stats.value.hits).toBe(8);
    expect(kontrol.state.value.phase).toBe('lulus');
    expect(phase.value).toBe('kosong');
    expect(palsu.input.setMode).toHaveBeenLastCalledWith('menu');
  });

  it('langkah 3 tanpa tekanan menjadi belumLulus dan Ulangi langkah memutar ulang bagan', async () => {
    await keLangkah(3);
    const putarSebelum = vi.mocked(palsu.pemutar.play).mock.calls.length;
    await mainkan();
    expect(kontrol.state.value.phase).toBe('belumLulus');
    expect(kontrol.stats.value.misses).toBe(8);
    kontrol.send({ type: 'ulangi' });
    await vi.advanceTimersByTimeAsync(5);
    expect(kontrol.state.value).toMatchObject({ step: 3, phase: 'berjalan' });
    expect(kontrol.stats.value).toEqual({
      hits: 0,
      misses: 0,
      holdsCompleted: 0,
      skillUsed: false,
    });
    expect(vi.mocked(palsu.pemutar.play).mock.calls.length).toBe(putarSebelum + 1);
  });

  it('langkah 4 mengabaikan tekanan pemain selama demonstrasi hold milik bot', async () => {
    await keLangkah(4);
    const demo = rencana(4).chart.notes[0];
    if (!demo) throw new Error('Bagan kosong.');
    frame(demo.t - 0.5);
    tekanLajur(palsu, demo.lane, demo.t - 0.5);
    expect(kontrol.lit.value[demo.lane]).toBe(false);
  });

  it('langkah 4 lulus bila hold pemain ditahan sampai ekor', async () => {
    await keLangkah(4);
    await mainkan({ pemain: true });
    expect(kontrol.stats.value.holdsCompleted).toBe(2);
    expect(kontrol.state.value.phase).toBe('lulus');
  });

  it('langkah 5: skill dipakai dari tombol skill setelah energi penuh', async () => {
    await keLangkah(5);
    expect(await mainkan({ pemain: true })).toBe(true);
    expect(kontrol.stats.value.skillUsed).toBe(true);
    expect(kontrol.state.value.phase).toBe('lulus');
  });

  it('langkah 5 tanpa memakai skill belum lulus dan bola energi tidak lagi tampil siap', async () => {
    await keLangkah(5);
    await mainkan({ pemain: true, skill: false });
    expect(kontrol.state.value.phase).toBe('belumLulus');
    expect(hud.value.skillReady).toBe(false);
    // Lagu masih berjalan setelah langkah selesai; bola tidak boleh menyala lagi.
    frame(rencana(5).endSec + 1);
    expect(hud.value.energy).toBe(100);
    expect(hud.value.skillReady).toBe(false);
  });
});

describe('jeda, dialog, dan latar belakang', () => {
  it('jeda membekukan waktu dan menghentikan pemutar; lanjut memutar dari titik yang sama', async () => {
    await keLangkah(2);
    const t = (rencana(2).chart.notes[0]?.t ?? 0) + 0.3;
    frame(t);
    kontrol.pause();
    expect(kontrol.state.value.phase).toBe('jeda');
    expect(palsu.pemutar.pause).toHaveBeenCalled();
    const putar = vi.mocked(palsu.pemutar.play).mock.calls.length;
    kontrol.resume();
    expect(kontrol.state.value.phase).toBe('berjalan');
    expect(vi.mocked(palsu.pemutar.play).mock.calls.length).toBe(putar + 1);
    expect(vi.mocked(palsu.pemutar.play).mock.calls.at(-1)?.[0]).toBeCloseTo(t, 5);
  });

  it('aksi jeda dari input menjeda saat berjalan dan melanjutkan saat jeda', async () => {
    await mulai();
    palsu.input.kirim({ type: 'action', action: 'jeda', perfMs: 0, source: 'keyboard' });
    expect(kontrol.state.value.phase).toBe('jeda');
    // Gamepad tetap dibaca saat jeda supaya tombol Lanjutkan bisa ditekan.
    palsu.input.pollGamepads.mockClear();
    frame(1);
    expect(palsu.input.pollGamepads).toHaveBeenCalled();
    palsu.input.kirim({ type: 'action', action: 'jeda', perfMs: 0, source: 'keyboard' });
    expect(kontrol.state.value.phase).toBe('berjalan');
  });

  it('dialog menahan langkah: dijeda saat dibuka, jeda dari input diabaikan, lanjut saat ditutup', async () => {
    await mulai();
    kontrol.tahan(true);
    expect(kontrol.state.value.phase).toBe('jeda');
    palsu.input.kirim({ type: 'action', action: 'jeda', perfMs: 0, source: 'keyboard' });
    expect(kontrol.state.value.phase).toBe('jeda');
    kontrol.tahan(false);
    expect(kontrol.state.value.phase).toBe('berjalan');
  });

  it('dialog yang dibuka saat memuat membuat langkah 1 langsung terjeda', async () => {
    kontrol.tahan(true);
    await mulai();
    expect(kontrol.state.value).toMatchObject({ step: 1, phase: 'jeda' });
    kontrol.tahan(false);
    expect(kontrol.state.value.phase).toBe('berjalan');
  });

  it('dialog yang ditutup tidak melanjutkan langkah yang dijeda pemain sendiri', async () => {
    await mulai();
    kontrol.pause();
    kontrol.tahan(true);
    kontrol.tahan(false);
    expect(kontrol.state.value.phase).toBe('jeda');
  });

  it('pindah ke latar belakang menjeda bila jeda otomatis aktif', async () => {
    await mulai();
    palsu.platform.keBelakang();
    expect(kontrol.state.value.phase).toBe('jeda');
  });

  it('jeda otomatis mati: latar belakang tidak menjeda', async () => {
    settings.value = {
      ...DEFAULT_SETTINGS,
      gameplay: { ...DEFAULT_SETTINGS.gameplay, autoPause: false },
    };
    await mulai();
    palsu.platform.keBelakang();
    expect(kontrol.state.value.phase).toBe('berjalan');
  });

  it('latar belakang setelah langkah selesai menghentikan lagu', async () => {
    await mulai();
    await mainkan();
    vi.mocked(palsu.pemutar.pause).mockClear();
    palsu.platform.keBelakang();
    expect(palsu.pemutar.pause).toHaveBeenCalled();
    expect(kontrol.state.value.phase).toBe('lulus');
  });
});

describe('selesai dan lewati', () => {
  it('menyelesaikan enam langkah menyimpan tutorialDone lewat storage.saveProfile', async () => {
    await keLangkah(5);
    expect(profile.value?.tutorialDone).toBe(false);
    expect(palsu.storage.saveProfile).not.toHaveBeenCalled();
    await mainkan({ pemain: true });
    await lanjut();
    expect(kontrol.state.value).toMatchObject({ step: 6, phase: 'selesai' });
    expect(palsu.storage.saveProfile).toHaveBeenCalledTimes(1);
    expect(palsu.storage.saveProfile).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Budi', tutorialDone: true }),
    );
    expect(profile.value?.tutorialDone).toBe(true);
    const spek = palsu.renderer.setScene.mock.calls.at(-1)?.[0];
    expect(spek).toMatchObject({ kind: 'menu', mood: 'hasil' });
    // Penyedia frame yang mengembalikan null: renderer kembali ke animasi menu.
    palsu.input.pollGamepads.mockClear();
    expect(palsu.renderer.frame()?.(0)).toBeNull();
    expect(palsu.input.pollGamepads).toHaveBeenCalled();
    // Keluar dari langkah 6 tidak boleh meninggalkan penyedia frame di renderer.
    kontrol.dispose();
    expect(palsu.renderer.frame()).toBeNull();
  });

  it('tandaiSelesai tidak menyimpan dua kali dan melewatkan profil yang sudah selesai', async () => {
    expect(await kontrol.tandaiSelesai()).toBe(true);
    expect(await kontrol.tandaiSelesai()).toBe(true);
    expect(palsu.storage.saveProfile).toHaveBeenCalledTimes(1);
    profile.value = { ...PEMAIN, tutorialDone: true };
    palsu.storage.saveProfile.mockClear();
    const lain = createTutorialController(palsu.services);
    expect(await lain.tandaiSelesai()).toBe(true);
    expect(palsu.storage.saveProfile).not.toHaveBeenCalled();
    lain.dispose();
  });

  it('galat penyimpanan memberi toast Indonesia dan tidak menandai selesai', async () => {
    palsu.storage.saveProfile.mockRejectedValueOnce(
      new AppError('penyimpanan-penuh', 'Ruang penyimpanan di perangkat ini penuh.'),
    );
    expect(await kontrol.tandaiSelesai()).toBe(false);
    expect(profile.value?.tutorialDone).toBe(false);
    expect(toasts.value[0]?.text).toContain('belum tersimpan');
    // Percobaan berikutnya tetap bisa menyimpan.
    expect(await kontrol.tandaiSelesai()).toBe(true);
    expect(profile.value?.tutorialDone).toBe(true);
  });

  it('tanpa profil (kait uji) tidak ada yang disimpan dan tidak galat', async () => {
    profile.value = null;
    expect(await kontrol.tandaiSelesai()).toBe(true);
    expect(palsu.storage.saveProfile).not.toHaveBeenCalled();
  });

  it('dispose menghentikan musik, melepas frame provider, dan mengosongkan tampilan permainan', async () => {
    await mulai();
    kontrol.dispose();
    expect(palsu.pemutar.stop).toHaveBeenCalled();
    expect(palsu.pemutar.dispose).toHaveBeenCalled();
    expect(palsu.renderer.frame()).toBeNull();
    expect(palsu.platform.keepAwake).toHaveBeenLastCalledWith(false);
    expect(phase.value).toBe('kosong');
    expect(palsu.input.setMode).toHaveBeenLastCalledWith('menu');
    kontrol.send({ type: 'lanjut' });
    expect(kontrol.state.value.phase).toBe('berjalan');
  });
});
