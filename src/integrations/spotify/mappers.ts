import type { Page, SpotifyDevice, SpotifyPlaylist, SpotifyTrack, SpotifyUser } from '../../core';

// Respons API dianggap tidak tepercaya: setiap field diperiksa tipenya sebelum dipakai.
type Raw = Record<string, unknown>;

function obj(v: unknown): Raw | null {
  return typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Raw) : null;
}

function str(v: unknown): string | null {
  return typeof v === 'string' ? v : null;
}

function num(v: unknown, fallback = 0): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

/** Spotify mengurutkan gambar dari yang terbesar. */
function firstImage(v: unknown): string | null {
  if (!Array.isArray(v)) return null;
  for (const item of v) {
    const url = str(obj(item)?.url);
    if (url !== null && url !== '') return url;
  }
  return null;
}

export function mapTrack(value: unknown): SpotifyTrack | null {
  const t = obj(value);
  if (t === null) return null;
  if (t.type !== undefined && t.type !== 'track') return null;
  if (t.is_local === true) return null;
  const id = str(t.id);
  const uri = str(t.uri);
  if (id === null || id === '' || uri === null) return null;
  const album = obj(t.album);
  const artists = Array.isArray(t.artists)
    ? t.artists.map((a) => str(obj(a)?.name)).filter((n): n is string => n !== null)
    : [];
  const restricted = obj(t.restrictions) !== null;
  return {
    id,
    uri,
    name: str(t.name) ?? '',
    artists,
    album: str(album?.name) ?? '',
    imageUrl: firstImage(album?.images),
    durationMs: num(t.duration_ms),
    isrc: str(obj(t.external_ids)?.isrc),
    isPlayable: restricted ? false : typeof t.is_playable === 'boolean' ? t.is_playable : null,
  };
}

/** Changelog Februari 2026 memindahkan isi playlist ke /items; field lama `track` tetap diterima. */
export function mapPlaylistItem(value: unknown): SpotifyTrack | null {
  const it = obj(value);
  if (it === null) return null;
  return mapTrack(it.item ?? it.track);
}

/** Item lagu disukai berbentuk { added_at, track }. */
export function mapSavedTrack(value: unknown): SpotifyTrack | null {
  return mapPlaylistItem(value);
}

export function mapPlaylist(value: unknown): SpotifyPlaylist | null {
  const p = obj(value);
  if (p === null) return null;
  const id = str(p.id);
  if (id === null || id === '') return null;
  const owner = obj(p.owner);
  const count = obj(p.tracks) ?? obj(p.items);
  return {
    id,
    name: str(p.name) ?? '',
    owner: str(owner?.display_name) ?? str(owner?.id) ?? '',
    imageUrl: firstImage(p.images),
    trackCount: num(count?.total),
  };
}

export function mapDevice(value: unknown): SpotifyDevice | null {
  const d = obj(value);
  const id = str(d?.id);
  if (d === null || id === null || id === '') return null;
  return {
    id,
    name: str(d.name) ?? '',
    type: str(d.type) ?? '',
    isActive: d.is_active === true,
    isRestricted: d.is_restricted === true,
  };
}

export function mapUser(value: unknown): SpotifyUser | null {
  const u = obj(value);
  const id = str(u?.id);
  if (u === null || id === null) return null;
  return {
    id,
    displayName: str(u.display_name) ?? id,
    // Kontrak src/core masih mewajibkan product; aplikasi Personal tidak menerimanya (05 bagian 2.5).
    product: str(u.product) ?? '',
    imageUrl: firstImage(u.images),
  };
}

export function mapPage<T>(value: unknown, mapItem: (v: unknown) => T | null): Page<T> {
  const p = obj(value);
  if (p === null) return { items: [], total: 0, offset: 0, limit: 0, hasNext: false };
  const items = Array.isArray(p.items)
    ? p.items.map(mapItem).filter((x): x is T => x !== null)
    : [];
  return {
    items,
    total: num(p.total, items.length),
    offset: num(p.offset),
    limit: num(p.limit, items.length),
    hasNext: typeof p.next === 'string' && p.next !== '',
  };
}

export function mapDevices(value: unknown): SpotifyDevice[] {
  const list = obj(value)?.devices;
  if (!Array.isArray(list)) return [];
  return list.map(mapDevice).filter((d): d is SpotifyDevice => d !== null);
}
