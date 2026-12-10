import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  SCREEN_IDS,
  arah,
  back,
  canGoBack,
  current,
  navigate,
  paramsOf,
  popTo,
  registerBack,
  replace,
  reset,
  stack,
  triggerBack,
} from './router';

beforeEach(() => {
  reset({ id: 'judul', params: undefined });
});

describe('router', () => {
  it('memuat semua layar dari docs/03 termasuk tutorial', () => {
    for (const id of [
      'peringatan',
      'judul',
      'profilBaru',
      'menuUtama',
      'pustaka',
      'detailLagu',
      'persiapanLagu',
      'permainan',
      'hasil',
      'loadout',
      'pengaturan',
      'kalibrasi',
      'spotifyHubungkan',
      'persiapanKetukan',
      'muatPermainan',
      'tentang',
      'tutorial',
    ]) {
      expect(SCREEN_IDS).toContain(id);
    }
  });

  it('navigate menambah tumpukan dan back mengurangi', () => {
    navigate('menuUtama');
    navigate('pustaka', { tab: 'lokal' });
    expect(current.value?.id).toBe('pustaka');
    expect(stack.value).toHaveLength(3);
    expect(back()).toBe(true);
    expect(current.value?.id).toBe('menuUtama');
    expect(arah.value).toBe('mundur');
  });

  it('back berhenti di dasar tumpukan', () => {
    expect(canGoBack()).toBe(false);
    expect(back()).toBe(false);
    expect(current.value?.id).toBe('judul');
  });

  it('replace mengganti layar teratas tanpa menambah riwayat', () => {
    navigate('persiapanLagu', {
      request: {
        song: { source: 'bawaan', id: 'x' },
        difficulty: 'mudah',
        laneCount: 4,
        loadout: { characterId: 'nara', guitarId: 'komet' },
      },
    });
    replace('permainan');
    expect(stack.value.map((e) => e.id)).toEqual(['judul', 'permainan']);
    expect(arah.value).toBe('maju');
  });

  it('paramsOf hanya mengembalikan parameter layar teratas', () => {
    navigate('detailLagu', { song: { source: 'bawaan', id: 'orbit-neon' } });
    expect(paramsOf('detailLagu')?.song).toEqual({ source: 'bawaan', id: 'orbit-neon' });
    expect(paramsOf('pustaka')).toBeUndefined();
  });

  it('popTo kembali ke layar terdekat dengan id itu', () => {
    reset(
      { id: 'menuUtama', params: undefined },
      { id: 'pustaka', params: undefined },
      { id: 'detailLagu', params: undefined },
      { id: 'permainan', params: undefined },
    );
    popTo('pustaka', []);
    expect(stack.value.map((e) => e.id)).toEqual(['menuUtama', 'pustaka']);
  });

  it('popTo memakai cadangan bila layar tidak ada di riwayat', () => {
    reset({ id: 'judul', params: undefined }, { id: 'permainan', params: undefined });
    popTo('pustaka', [
      { id: 'menuUtama', params: undefined },
      { id: 'pustaka', params: undefined },
    ]);
    expect(stack.value.map((e) => e.id)).toEqual(['menuUtama', 'pustaka']);
  });
});

describe('penangan Kembali', () => {
  it('menjalankan penangan yang didaftarkan paling akhir lebih dulu', () => {
    const layar = vi.fn();
    const dialog = vi.fn();
    const lepasLayar = registerBack(layar);
    const lepasDialog = registerBack(dialog);
    expect(triggerBack()).toBe(true);
    expect(dialog).toHaveBeenCalledTimes(1);
    expect(layar).not.toHaveBeenCalled();
    lepasDialog();
    triggerBack();
    expect(layar).toHaveBeenCalledTimes(1);
    lepasLayar();
  });

  it('mengembalikan false bila tidak ada penangan', () => {
    expect(triggerBack()).toBe(false);
  });
});
