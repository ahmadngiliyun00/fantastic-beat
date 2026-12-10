import { signal } from '@preact/signals';
import {
  HUD_AWAL,
  type CheerPop,
  type GamePhase,
  type HudState,
  type JudgementPop,
  type NowPlaying,
  type PlayResult,
} from './types';

// Signals keadaan permainan. GameController menulis, layar Permainan dan Hasil membaca.

export const phase = signal<GamePhase>('kosong');
export const hud = signal<HudState>(HUD_AWAL);
export const judgementPop = signal<JudgementPop | null>(null);
export const cheerPop = signal<CheerPop | null>(null);
export const nowPlaying = signal<NowPlaying | null>(null);
/** 3, 2, 1 selama hitung mundur, null di luar itu. */
export const countdown = signal<number | null>(null);
export const banner = signal<'siap' | 'sinkron' | null>(null);
/** Pesan di menu jeda, misalnya saat pemutar Spotify berhenti dari luar. */
export const pauseNotice = signal<string | null>(null);
export const hasCheckpoint = signal(false);
/** Naik tiap checkpoint baru supaya label Checkpoint tampil sekilas. */
export const checkpointTick = signal(0);
export const failInfo = signal<{ at: number; total: number } | null>(null);
export const result = signal<PlayResult | null>(null);
export const autoplayBlocked = signal(false);
export const fps = signal(0);
/** true bila WebGL tidak tersedia, jadi permainan tidak bisa dimulai. */
export const panggungGagal = signal(false);
/** Nama skill karakter aktif untuk label bola energi. */
export const skillName = signal('');
/** true saat dialog di dalam menu jeda terbuka, supaya tombol jeda tidak melanjutkan permainan. */
export const jedaDialogOpen = signal(false);

export function resetGameView(): void {
  phase.value = 'kosong';
  hud.value = HUD_AWAL;
  judgementPop.value = null;
  cheerPop.value = null;
  countdown.value = null;
  banner.value = null;
  pauseNotice.value = null;
  hasCheckpoint.value = false;
  failInfo.value = null;
  autoplayBlocked.value = false;
  jedaDialogOpen.value = false;
}
