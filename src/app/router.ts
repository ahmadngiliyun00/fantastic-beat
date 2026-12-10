import { computed, signal } from '@preact/signals';
import type { SongRef, SpotifyTrack } from '../core/types';
import type { PlayRequest } from './types';

/** Semua layar di docs/03-LAYAR-DAN-ALUR.md. Tutorial dikerjakan T15. */
export const SCREEN_IDS = [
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
] as const;
export type ScreenId = (typeof SCREEN_IDS)[number];

/** Parameter per layar. Layar yang tidak butuh parameter bernilai undefined. */
export interface ScreenParamsMap {
  peringatan: undefined;
  judul: undefined;
  profilBaru: undefined;
  menuUtama: undefined;
  pustaka: { tab?: string } | undefined;
  detailLagu: { song: SongRef } | undefined;
  persiapanLagu: { request: PlayRequest };
  permainan: undefined;
  hasil: undefined;
  loadout: undefined;
  pengaturan: { kategori?: string } | undefined;
  kalibrasi: undefined;
  spotifyHubungkan: undefined;
  persiapanKetukan: { track: SpotifyTrack } | undefined;
  muatPermainan: undefined;
  tentang: undefined;
  tutorial: undefined;
}

export type ScreenEntry<K extends ScreenId = ScreenId> = {
  [Id in K]: { id: Id; params: ScreenParamsMap[Id] };
}[K];

export type Arah = 'maju' | 'mundur';

/** Tumpukan layar. Elemen terakhir adalah layar yang tampil. */
export const stack = signal<ScreenEntry[]>([]);
export const current = computed<ScreenEntry | null>(
  () => stack.value[stack.value.length - 1] ?? null,
);
/** Arah transisi terakhir, dibaca CSS untuk menggeser layar masuk. */
export const arah = signal<Arah>('maju');

type ParamsArg<K extends ScreenId> = undefined extends ScreenParamsMap[K]
  ? [params?: ScreenParamsMap[K]]
  : [params: ScreenParamsMap[K]];

function entry<K extends ScreenId>(id: K, params: ScreenParamsMap[K]): ScreenEntry {
  return { id, params } as ScreenEntry;
}

export function navigate<K extends ScreenId>(id: K, ...args: ParamsArg<K>): void {
  arah.value = 'maju';
  stack.value = [...stack.value, entry(id, args[0] as ScreenParamsMap[K])];
}

/** Mengganti layar teratas tanpa menambah riwayat. */
export function replace<K extends ScreenId>(id: K, ...args: ParamsArg<K>): void {
  arah.value = 'maju';
  stack.value = [...stack.value.slice(0, -1), entry(id, args[0] as ScreenParamsMap[K])];
}

/** Mengosongkan riwayat lalu menampilkan layar-layar ini. */
export function reset(...entries: ScreenEntry[]): void {
  arah.value = 'maju';
  stack.value = [...entries];
}

export function canGoBack(): boolean {
  return stack.value.length > 1;
}

/** Kembali satu layar. false bila sudah di dasar tumpukan. */
export function back(): boolean {
  if (!canGoBack()) return false;
  arah.value = 'mundur';
  stack.value = stack.value.slice(0, -1);
  return true;
}

/**
 * Kembali ke layar terdekat dengan id ini. Bila tidak ada di riwayat (misalnya permainan dibuka
 * lewat kait uji), tumpukan diganti dengan cadangan.
 */
export function popTo(id: ScreenId, fallback: ScreenEntry[]): void {
  arah.value = 'mundur';
  const index = stack.value.map((e) => e.id).lastIndexOf(id);
  stack.value = index >= 0 ? stack.value.slice(0, index + 1) : [...fallback];
}

export function paramsOf<K extends ScreenId>(id: K): ScreenParamsMap[K] | undefined {
  const top = current.value;
  return top && top.id === id ? (top.params as ScreenParamsMap[K]) : undefined;
}

// Penangan Kembali: dialog dan layar mendaftar, yang terakhir didaftarkan dijalankan lebih dulu.
// Escape, tombol B, dan gestur kembali Android semuanya lewat triggerBack().
const backHandlers: Array<() => void> = [];

export function registerBack(handler: () => void): () => void {
  backHandlers.push(handler);
  return () => {
    const index = backHandlers.lastIndexOf(handler);
    if (index >= 0) backHandlers.splice(index, 1);
  };
}

/** true bila ada penangan yang menjalankan aksi Kembali. */
export function triggerBack(): boolean {
  const handler = backHandlers[backHandlers.length - 1];
  if (!handler) return false;
  handler();
  return true;
}
