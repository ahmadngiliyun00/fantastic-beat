import type { Page, SpotifyDevice, SpotifyPlaylist, SpotifyTrack, SpotifyUser } from '../../core';
import type { ApiClient } from './api';
import { LIBRARY_MAX_LIMIT, SEARCH_MAX_LIMIT } from './config';
import { spotifyError } from './errors';
import {
  mapDevices,
  mapPage,
  mapPlaylist,
  mapPlaylistItem,
  mapSavedTrack,
  mapTrack,
  mapUser,
} from './mappers';

export interface Library {
  me(): Promise<SpotifyUser>;
  likedTracks(offset: number, limit: number): Promise<Page<SpotifyTrack>>;
  playlists(offset: number, limit: number): Promise<Page<SpotifyPlaylist>>;
  playlistTracks(playlistId: string, offset: number, limit: number): Promise<Page<SpotifyTrack>>;
  search(query: string, offset: number, limit: number): Promise<Page<SpotifyTrack>>;
  devices(): Promise<SpotifyDevice[]>;
  /** Membuang cache pustaka, misalnya saat memutus sambungan. */
  clear(): void;
}

function clampInt(value: number, min: number, max: number): number {
  const n = Number.isFinite(value) ? Math.trunc(value) : min;
  return Math.min(max, Math.max(min, n));
}

const paging = (offset: number, limit: number, max: number) => ({
  offset: clampInt(offset, 0, Number.MAX_SAFE_INTEGER),
  limit: clampInt(limit, 1, max),
});

const EMPTY_PAGE = { items: [], total: 0, offset: 0, limit: 0, hasNext: false };

export function createLibrary(api: ApiClient): Library {
  // Cache sesi (05 bagian 2.15) supaya membuka tab berulang kali tidak menghabiskan kuota.
  const cache = new Map<string, Promise<unknown>>();

  function cached<T extends SpotifyTrack | SpotifyPlaylist>(
    key: string,
    load: () => Promise<Page<T>>,
  ): Promise<Page<T>> {
    const hit = cache.get(key) as Promise<Page<T>> | undefined;
    if (hit !== undefined) return hit;
    const promise = load();
    cache.set(key, promise);
    // Galat tidak disimpan agar percobaan berikutnya benar-benar meminta ulang.
    promise.catch(() => cache.delete(key));
    return promise;
  }

  return {
    async me() {
      const user = mapUser(await api.request('GET', '/me'));
      if (user === null) throw spotifyError('spotify-login');
      return user;
    },
    likedTracks(offset, limit) {
      const q = paging(offset, limit, LIBRARY_MAX_LIMIT);
      return cached(`liked:${q.offset}:${q.limit}`, async () =>
        mapPage(await api.request('GET', '/me/tracks', { query: q }), mapSavedTrack),
      );
    },
    playlists(offset, limit) {
      const q = paging(offset, limit, LIBRARY_MAX_LIMIT);
      return cached(`playlists:${q.offset}:${q.limit}`, async () =>
        mapPage(await api.request('GET', '/me/playlists', { query: q }), mapPlaylist),
      );
    },
    async playlistTracks(playlistId, offset, limit) {
      const q = paging(offset, limit, LIBRARY_MAX_LIMIT);
      const path = `/playlists/${encodeURIComponent(playlistId)}/items`;
      return mapPage(await api.request('GET', path, { query: q }), mapPlaylistItem);
    },
    async search(query, offset, limit) {
      const text = query.trim();
      if (text === '') return { ...EMPTY_PAGE, items: [] };
      const q = paging(offset, limit, SEARCH_MAX_LIMIT);
      const res = await api.request('GET', '/search', {
        query: { q: text, type: 'track', ...q },
      });
      const tracks =
        typeof res === 'object' && res !== null ? (res as Record<string, unknown>).tracks : null;
      return mapPage(tracks, mapTrack);
    },
    async devices() {
      return mapDevices(await api.request('GET', '/me/player/devices'));
    },
    clear() {
      cache.clear();
    },
  };
}
