import { describe, expect, it } from 'vitest';
import { mapDevice, mapPage, mapPlaylist, mapPlaylistItem, mapTrack, mapUser } from './mappers';

const rawTrack = {
  type: 'track',
  id: 't1',
  uri: 'spotify:track:t1',
  name: 'Lagu',
  artists: [{ name: 'A' }, { name: 'B' }],
  album: {
    name: 'Album',
    images: [
      { url: 'https://i.scdn.co/besar', width: 640, height: 640 },
      { url: 'https://i.scdn.co/kecil', width: 64, height: 64 },
    ],
  },
  duration_ms: 201000,
  external_ids: { isrc: 'IDA012345678' },
  is_playable: true,
};

describe('mapTrack', () => {
  it('memetakan lagu lengkap ke SpotifyTrack', () => {
    expect(mapTrack(rawTrack)).toEqual({
      id: 't1',
      uri: 'spotify:track:t1',
      name: 'Lagu',
      artists: ['A', 'B'],
      album: 'Album',
      imageUrl: 'https://i.scdn.co/besar',
      durationMs: 201000,
      isrc: 'IDA012345678',
      isPlayable: true,
    });
  });

  it('field opsional yang hilang menjadi null', () => {
    const t = mapTrack({
      ...rawTrack,
      album: { name: 'X', images: [] },
      external_ids: {},
      is_playable: undefined,
    });
    expect(t?.imageUrl).toBeNull();
    expect(t?.isrc).toBeNull();
    expect(t?.isPlayable).toBeNull();
  });

  it('restrictions membuat lagu tidak bisa diputar', () => {
    expect(mapTrack({ ...rawTrack, restrictions: { reason: 'market' } })?.isPlayable).toBe(false);
  });

  it('episode, lagu lokal, dan objek rusak dibuang', () => {
    expect(mapTrack({ ...rawTrack, type: 'episode' })).toBeNull();
    expect(mapTrack({ ...rawTrack, is_local: true })).toBeNull();
    expect(mapTrack({ ...rawTrack, id: null })).toBeNull();
    expect(mapTrack(null)).toBeNull();
    expect(mapTrack('x')).toBeNull();
  });
});

describe('mapPlaylistItem', () => {
  it('menerima field item (Februari 2026) dan track (lama)', () => {
    expect(mapPlaylistItem({ item: rawTrack })?.id).toBe('t1');
    expect(mapPlaylistItem({ track: rawTrack })?.id).toBe('t1');
    expect(mapPlaylistItem({ track: null })).toBeNull();
  });
});

describe('mapPlaylist', () => {
  it('memetakan playlist dengan jumlah lagu dari tracks atau items', () => {
    const raw = {
      id: 'p1',
      name: 'Daftar',
      owner: { display_name: 'Ahmad', id: 'ahmad' },
      images: [{ url: 'https://i.scdn.co/p' }],
      tracks: { total: 12 },
    };
    expect(mapPlaylist(raw)).toEqual({
      id: 'p1',
      name: 'Daftar',
      owner: 'Ahmad',
      imageUrl: 'https://i.scdn.co/p',
      trackCount: 12,
    });
    const baru = {
      ...raw,
      tracks: undefined,
      items: { total: 3 },
      images: null,
      owner: { id: 'x' },
    };
    expect(mapPlaylist(baru)).toEqual({
      id: 'p1',
      name: 'Daftar',
      owner: 'x',
      imageUrl: null,
      trackCount: 3,
    });
    expect(mapPlaylist(null)).toBeNull();
  });
});

describe('mapDevice dan mapUser', () => {
  it('memetakan perangkat dan membuang yang tanpa id', () => {
    expect(
      mapDevice({
        id: 'd1',
        name: 'iPhone',
        type: 'Smartphone',
        is_active: true,
        is_restricted: false,
      }),
    ).toEqual({
      id: 'd1',
      name: 'iPhone',
      type: 'Smartphone',
      isActive: true,
      isRestricted: false,
    });
    expect(mapDevice({ id: null, name: 'x', type: 'y' })).toBeNull();
  });

  it('memetakan profil tanpa product karena aplikasi Personal tidak menerimanya', () => {
    expect(mapUser({ id: 'u', display_name: 'Ahmad', images: [{ url: 'https://i/u' }] })).toEqual({
      id: 'u',
      displayName: 'Ahmad',
      product: '',
      imageUrl: 'https://i/u',
    });
    expect(mapUser({ id: 'u', display_name: null, product: 'premium' })).toEqual({
      id: 'u',
      displayName: 'u',
      product: 'premium',
      imageUrl: null,
    });
  });
});

describe('mapPage', () => {
  it('memetakan paging dan membuang item yang tidak valid', () => {
    const page = mapPage(
      {
        items: [{ track: rawTrack }, { track: null }],
        total: 40,
        offset: 20,
        limit: 20,
        next: 'https://n',
      },
      mapPlaylistItem,
    );
    expect(page.items.map((t) => t.id)).toEqual(['t1']);
    expect(page).toMatchObject({ total: 40, offset: 20, limit: 20, hasNext: true });
  });

  it('respons rusak menjadi halaman kosong', () => {
    expect(mapPage(undefined, mapTrack)).toEqual({
      items: [],
      total: 0,
      offset: 0,
      limit: 0,
      hasNext: false,
    });
  });
});
