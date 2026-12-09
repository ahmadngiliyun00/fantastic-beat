import type { Difficulty, LaneCount } from '../core/types';

/** Profil satu tingkat kesulitan, sesuai tabel 06-PIPELINE-BEATMAP bagian 5.1. */
export interface DifficultyProfile {
  difficulty: Difficulty;
  /** Target nada per detik (akor dihitung satu waktu tekan). */
  density: { min: number; max: number };
  /** Jumlah lajur pertama yang boleh dipakai; null berarti semua. */
  maxLanes: number | null;
  /** Pembagi satu ketukan untuk grid utama: 1, 2, atau 4 (bisa dikali 2 pada tempo lambat). */
  subdivision: number;
  /** Pembagi grid isian (hanya Sulit). */
  fillSubdivision?: number;
  holdMinBeats: number;
  minGapSec: number;
  /** Jarak minimal dua nada berurutan di lajur yang sama. */
  jackGapSec: number;
  /** Batas frekuensi akor: sekian akor per jumlah birama. */
  chordRate: { chords: number; perBars: number };
  /** Mudah dan Sedang: tidak ada nada lain selama hold. */
  exclusiveHolds: boolean;
}

// Batas jack 1,25 kali jarak minimal: nada ulang di lajur sama butuh jari menekan ulang.
const JACK_FACTOR = 1.25;

function profile(p: Omit<DifficultyProfile, 'jackGapSec'>): DifficultyProfile {
  return { ...p, jackGapSec: p.minGapSec * JACK_FACTOR };
}

export const PROFILES: Readonly<Record<Difficulty, DifficultyProfile>> = {
  mudah: profile({
    difficulty: 'mudah',
    density: { min: 1.0, max: 1.8 },
    maxLanes: 3,
    subdivision: 1,
    holdMinBeats: 1.5,
    minGapSec: 0.35,
    chordRate: { chords: 0, perBars: 1 },
    exclusiveHolds: true,
  }),
  sedang: profile({
    difficulty: 'sedang',
    density: { min: 1.8, max: 3.2 },
    maxLanes: 4,
    subdivision: 2,
    holdMinBeats: 1,
    minGapSec: 0.2,
    chordRate: { chords: 1, perBars: 2 },
    exclusiveHolds: true,
  }),
  sulit: profile({
    difficulty: 'sulit',
    density: { min: 3.2, max: 5.0 },
    maxLanes: null,
    subdivision: 2,
    fillSubdivision: 4,
    holdMinBeats: 0.75,
    minGapSec: 0.12,
    chordRate: { chords: 1, perBars: 1 },
    exclusiveHolds: false,
  }),
  ahli: profile({
    difficulty: 'ahli',
    density: { min: 5.0, max: 8.0 },
    maxLanes: null,
    subdivision: 4,
    holdMinBeats: 0.5,
    minGapSec: 0.08,
    chordRate: { chords: 2, perBars: 1 },
    exclusiveHolds: false,
  }),
};

export function lanesAvailable(p: DifficultyProfile, laneCount: LaneCount): number {
  return p.maxLanes === null ? laneCount : Math.min(p.maxLanes, laneCount);
}

export function maxChordNotes(p: DifficultyProfile, laneCount: LaneCount): number {
  if (p.chordRate.chords === 0) return 1;
  // Tiga nada sekaligus hanya di Ahli 5 lajur, supaya jari tetap punya satu lajur bebas.
  return p.difficulty === 'ahli' && laneCount === 5 ? 3 : 2;
}

export function isDifficulty(value: unknown): value is Difficulty {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(PROFILES, value);
}

export function isLaneCount(value: unknown): value is LaneCount {
  return value === 4 || value === 5;
}
