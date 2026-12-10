import { signal } from '@preact/signals';
import { DEFAULT_SETTINGS, type Settings } from '../core/settings';
import type { StorageService } from '../core/services';
import type { Profile, SongRef } from '../core/types';
import { pesanGalat } from '../ui/teks';
import type { PlayRequest } from './types';

// Keadaan aplikasi yang dipakai lintas layar. Keadaan permainan ada di gameState.ts.

let storage: StorageService | null = null;

/** Menghubungkan state ke penyimpanan dan membaca pengaturan. Dipanggil sekali saat mulai. */
export function bindStorage(service: StorageService): void {
  storage = service;
  try {
    settings.value = service.loadSettings();
  } catch (error) {
    // Pengaturan rusak tidak boleh menghentikan aplikasi; default dipakai.
    console.error('Pengaturan tidak terbaca', error);
    settings.value = DEFAULT_SETTINGS;
  }
}

export const settings = signal<Settings>(DEFAULT_SETTINGS);

/** Mengganti pengaturan dan menyimpannya. Perubahan langsung berlaku di seluruh aplikasi. */
export function updateSettings(change: (current: Settings) => Settings): void {
  const next = change(settings.value);
  settings.value = next;
  try {
    storage?.saveSettings(next);
  } catch (error) {
    showToast(pesanGalat(error), 'galat');
  }
}

export const profile = signal<Profile | null>(null);
/** true setelah profil selesai dibaca dari penyimpanan, ada atau tidak. */
export const profileLoaded = signal(false);

export async function saveProfile(next: Profile): Promise<void> {
  if (!storage) throw new Error('Penyimpanan belum siap.');
  await storage.saveProfile(next);
  profile.value = next;
}

// Penanda peringatan fotosensitif disimpan terpisah karena profil belum ada saat layar ini tampil.
export const PERINGATAN_KEY = 'fb.peringatan.v1';

export function peringatanSudahDibaca(): boolean {
  if (profile.value?.photosensitivityAcknowledged) return true;
  try {
    return localStorage.getItem(PERINGATAN_KEY) === '1';
  } catch {
    return false;
  }
}

/** false bila penanda gagal disimpan; pilihan tetap berlaku untuk sesi ini. */
export function tandaiPeringatanDibaca(): boolean {
  let ok = true;
  try {
    localStorage.setItem(PERINGATAN_KEY, '1');
  } catch {
    ok = false;
  }
  const current = profile.value;
  if (current && !current.photosensitivityAcknowledged) {
    const next = { ...current, photosensitivityAcknowledged: true };
    profile.value = next;
    storage?.saveProfile(next).catch(() => undefined);
  }
  return ok;
}

// Pilihan yang dibawa antarlayar.
export const selectedSong = signal<SongRef | null>(null);
export const lastRequest = signal<PlayRequest | null>(null);
export const libraryTab = signal<string>('bawaan');
export const settingsCategory = signal<string>('permainan');

export type ToastTone = 'info' | 'galat';
export interface ToastItem {
  id: number;
  text: string;
  tone: ToastTone;
}

export const toasts = signal<ToastItem[]>([]);
let toastId = 0;
const TOAST_MS: Record<ToastTone, number> = { info: 3500, galat: 6000 };

export function showToast(text: string, tone: ToastTone = 'info'): void {
  toastId += 1;
  const id = toastId;
  toasts.value = [...toasts.value.slice(-2), { id, text, tone }];
  setTimeout(() => dismissToast(id), TOAST_MS[tone]);
}

export function dismissToast(id: number): void {
  toasts.value = toasts.value.filter((t) => t.id !== id);
}

/** Kurangi gerakan: pengaturan Ya atau Tidak menang atas preferensi sistem. */
export function resolveReducedMotion(
  value: Settings['graphics']['reducedMotion'],
  systemPrefers: boolean,
): boolean {
  if (value === 'ya') return true;
  if (value === 'tidak') return false;
  return systemPrefers;
}

export function systemPrefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Permintaan main dari kait uji ?mulai=..., dijalankan sekali setelah layar Judul. */
export const hookRequest = signal<PlayRequest | null>(null);
/** true setelah login Spotify selesai lewat redirect; Judul lalu mengarahkan ke tab Spotify. */
export const kembaliDariSpotify = signal(false);
