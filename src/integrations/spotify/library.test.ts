import { describe, expect, it } from 'vitest';
import { createApiClient } from './api';
import { createLibrary } from './library';
import { createFakeFetch, json } from './testing';

const track = (id: string) => ({
  type: 'track',
  id,
  uri: `spotify:track:${id}`,
  name: id,
  artists: [{ name: 'A' }],
  album: { name: 'Al', images: [] },
  duration_ms: 1000,
});

function setup() {
  const fake = createFakeFetch();
  const api = createApiClient({
    auth: { getAccessToken: () => Promise.resolve('T'), refresh: () => Promise.resolve('T') },
    fetch: fake.fetch,
    sleep: () => Promise.resolve(),
  });
  return { fake, library: createLibrary(api) };
}

const pathOf = (url: string | undefined) => {
  const u = new URL(url ?? '');
  return u.pathname.replace('/v1', '') + u.search;
};

describe('pustaka Spotify', () => {
  it('lagu disukai memakai paging dan disimpan di memori', async () => {
    const { fake, library } = setup();
    fake.queue(
      json(200, {
        items: [{ added_at: 'x', track: track('a') }],
        total: 1,
        offset: 0,
        limit: 20,
        next: null,
      }),
    );
    const page = await library.likedTracks(0, 20);
    expect(page.items.map((t) => t.id)).toEqual(['a']);
    expect(page.hasNext).toBe(false);
    expect(pathOf(fake.requests[0]?.url)).toBe('/me/tracks?offset=0&limit=20');
    await library.likedTracks(0, 20);
    expect(fake.requests).toHaveLength(1);
    library.clear();
    await library.likedTracks(0, 20);
    expect(fake.requests).toHaveLength(2);
  });

  it('limit dibatasi 1 sampai 50 dan offset tidak negatif', async () => {
    const { fake, library } = setup();
    fake.queue(json(200, { items: [], total: 0, offset: 0, limit: 50, next: null }));
    await library.playlists(-5, 500);
    expect(pathOf(fake.requests[0]?.url)).toBe('/me/playlists?offset=0&limit=50');
    await library.likedTracks(0, 0);
    expect(pathOf(fake.requests[1]?.url)).toBe('/me/tracks?offset=0&limit=1');
  });

  it('playlist dipetakan dan disimpan di memori', async () => {
    const { fake, library } = setup();
    fake.queue(
      json(200, {
        items: [
          { id: 'p', name: 'P', owner: { display_name: 'O' }, images: [], tracks: { total: 2 } },
        ],
        total: 1,
        offset: 0,
        limit: 20,
        next: null,
      }),
    );
    const page = await library.playlists(0, 20);
    expect(page.items).toEqual([{ id: 'p', name: 'P', owner: 'O', imageUrl: null, trackCount: 2 }]);
    await library.playlists(0, 20);
    expect(fake.requests).toHaveLength(1);
  });

  it('isi playlist memakai endpoint /items dengan id yang di-encode', async () => {
    const { fake, library } = setup();
    fake.queue(
      json(200, { items: [{ item: track('b') }], total: 30, offset: 10, limit: 10, next: 'n' }),
    );
    const page = await library.playlistTracks('a/b', 10, 10);
    expect(pathOf(fake.requests[0]?.url)).toBe('/playlists/a%2Fb/items?offset=10&limit=10');
    expect(page).toMatchObject({ total: 30, offset: 10, limit: 10, hasNext: true });
    expect(page.items[0]?.id).toBe('b');
  });

  it('cari lagu dengan limit maksimal 10 dan query kosong tanpa permintaan', async () => {
    const { fake, library } = setup();
    expect(await library.search('   ', 0, 10)).toEqual({
      items: [],
      total: 0,
      offset: 0,
      limit: 0,
      hasNext: false,
    });
    expect(fake.requests).toHaveLength(0);
    fake.queue(
      json(200, { tracks: { items: [track('c')], total: 1, offset: 0, limit: 10, next: null } }),
    );
    const page = await library.search(' lagu/tari? ', 0, 50);
    expect(pathOf(fake.requests[0]?.url)).toBe(
      '/search?q=lagu%2Ftari%3F&type=track&offset=0&limit=10',
    );
    expect(page.items[0]?.id).toBe('c');
  });

  it('perangkat dipetakan tanpa disimpan di memori', async () => {
    const { fake, library } = setup();
    fake.queue(
      json(200, {
        devices: [
          { id: 'd', name: 'HP', type: 'Smartphone', is_active: true, is_restricted: false },
          { id: null, name: 'x', type: 'y' },
        ],
      }),
    );
    expect(await library.devices()).toEqual([
      { id: 'd', name: 'HP', type: 'Smartphone', isActive: true, isRestricted: false },
    ]);
    await library.devices();
    expect(fake.requests).toHaveLength(2);
    expect(pathOf(fake.requests[0]?.url)).toBe('/me/player/devices');
  });

  it('profil dibaca dari /me', async () => {
    const { fake, library } = setup();
    fake.queue(json(200, { id: 'u', display_name: 'Ahmad', images: [] }));
    expect(await library.me()).toEqual({
      id: 'u',
      displayName: 'Ahmad',
      product: '',
      imageUrl: null,
    });
  });
});
