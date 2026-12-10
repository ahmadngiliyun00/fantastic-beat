// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS } from '../core/settings';
import type { StorageService } from '../core/services';
import type { Profile } from '../core/types';
import {
  PERINGATAN_KEY,
  bindStorage,
  dismissToast,
  peringatanSudahDibaca,
  profile,
  resolveReducedMotion,
  settings,
  showToast,
  tandaiPeringatanDibaca,
  toasts,
  updateSettings,
} from './state';

function fakeStorage(overrides: Partial<StorageService> = {}): StorageService {
  return {
    loadSettings: () => DEFAULT_SETTINGS,
    saveSettings: vi.fn(),
    saveProfile: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  } as unknown as StorageService;
}

beforeEach(() => {
  localStorage.clear();
  toasts.value = [];
  profile.value = null;
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('pengaturan', () => {
  it('bindStorage membaca pengaturan tersimpan', () => {
    const tersimpan = {
      ...DEFAULT_SETTINGS,
      gameplay: { ...DEFAULT_SETTINGS.gameplay, noteSpeed: 3 },
    };
    bindStorage(fakeStorage({ loadSettings: () => tersimpan }));
    expect(settings.value.gameplay.noteSpeed).toBe(3);
  });

  it('bindStorage memakai default bila pengaturan tidak terbaca', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    bindStorage(
      fakeStorage({
        loadSettings: () => {
          throw new Error('rusak');
        },
      }),
    );
    expect(settings.value).toEqual(DEFAULT_SETTINGS);
  });

  it('updateSettings mengubah signal dan menyimpan lewat storage', () => {
    const storage = fakeStorage();
    bindStorage(storage);
    updateSettings((s) => ({ ...s, audio: { ...s.audio, music: 0.3 } }));
    expect(settings.value.audio.music).toBe(0.3);
    expect(storage.saveSettings).toHaveBeenCalledWith(
      expect.objectContaining({ audio: expect.objectContaining({ music: 0.3 }) }),
    );
  });

  it('updateSettings menampilkan toast galat bila penyimpanan gagal, nilai tetap berlaku', () => {
    bindStorage(
      fakeStorage({
        saveSettings: () => {
          throw new Error('penuh');
        },
      }),
    );
    updateSettings((s) => ({ ...s, graphics: { ...s.graphics, flashes: false } }));
    expect(settings.value.graphics.flashes).toBe(false);
    expect(toasts.value[0]?.tone).toBe('galat');
  });
});

describe('toast', () => {
  it('hilang sendiri setelah waktunya dan galat bertahan lebih lama', () => {
    showToast('info');
    showToast('galat', 'galat');
    expect(toasts.value).toHaveLength(2);
    vi.advanceTimersByTime(3600);
    expect(toasts.value.map((t) => t.text)).toEqual(['galat']);
    vi.advanceTimersByTime(3000);
    expect(toasts.value).toHaveLength(0);
  });

  it('dismissToast menutup satu toast', () => {
    showToast('a');
    showToast('b');
    const id = toasts.value[0]?.id as number;
    dismissToast(id);
    expect(toasts.value.map((t) => t.text)).toEqual(['b']);
  });

  it('hanya menyimpan tiga toast terakhir', () => {
    for (const teks of ['1', '2', '3', '4']) showToast(teks);
    expect(toasts.value.map((t) => t.text)).toEqual(['2', '3', '4']);
  });
});

describe('peringatan fotosensitif', () => {
  const profilContoh: Profile = {
    name: 'Ayu',
    createdAt: 1,
    loadout: { characterId: 'nara', guitarId: 'komet' },
    tutorialDone: false,
    photosensitivityAcknowledged: false,
  };

  it('belum dibaca pada pembukaan pertama', () => {
    expect(peringatanSudahDibaca()).toBe(false);
  });

  it('tandai menyimpan penanda di localStorage walau profil belum ada', () => {
    bindStorage(fakeStorage());
    expect(tandaiPeringatanDibaca()).toBe(true);
    expect(localStorage.getItem(PERINGATAN_KEY)).toBe('1');
    expect(peringatanSudahDibaca()).toBe(true);
  });

  it('tandai juga memperbarui profil yang sudah ada', () => {
    const storage = fakeStorage();
    bindStorage(storage);
    profile.value = profilContoh;
    tandaiPeringatanDibaca();
    expect(profile.value?.photosensitivityAcknowledged).toBe(true);
    expect(storage.saveProfile).toHaveBeenCalled();
  });

  it('profil yang sudah menandai dianggap dibaca tanpa localStorage', () => {
    profile.value = { ...profilContoh, photosensitivityAcknowledged: true };
    expect(peringatanSudahDibaca()).toBe(true);
  });
});

describe('resolveReducedMotion', () => {
  it('Ya dan Tidak menang atas preferensi sistem', () => {
    expect(resolveReducedMotion('ya', false)).toBe(true);
    expect(resolveReducedMotion('tidak', true)).toBe(false);
  });

  it('Ikuti sistem memakai preferensi sistem', () => {
    expect(resolveReducedMotion('sistem', true)).toBe(true);
    expect(resolveReducedMotion('sistem', false)).toBe(false);
  });
});
