import type { Difficulty, Grade, JudgementKind } from '../core/types';

// Angka di berkas ini berasal dari docs/02-DESAIN-GAME.md bagian 3, 5, 7, dan 8.

export const START_LIFE = 60;
export const MAX_LIFE = 100;
export const MAX_ENERGY = 100;
export const MAX_MULTIPLIER = 4;
export const HOLD_TICK_SEC = 0.1;
export const HOLD_TICK_POINTS = 10;
export const HOLD_RELEASE_GRACE_MS = 150;
export const FINISH_DELAY_SEC = 1;
export const COMBO_BREAK_MIN = 10;

const COMBO_ENERGY_STEP = 25;
const COMBO_ENERGY_BONUS = 5;
const MISS_LIFE_BASE = 8;

export const BASE_POINTS: Readonly<Record<JudgementKind, number>> = {
  sempurna: 100,
  bagus: 70,
  oke: 40,
  meleset: 0,
};

// Bobot akurasi dalam persen agar penjumlahan tetap bilangan bulat; 0,7 x 3 dalam pecahan biner
// menghasilkan 2,0999..., yang bisa menjatuhkan peringkat tepat di ambang.
const ACCURACY_WEIGHT_PCT: Readonly<Record<JudgementKind, number>> = {
  sempurna: 100,
  bagus: 70,
  oke: 40,
  meleset: 0,
};

const ENERGY_GAIN: Readonly<Record<JudgementKind, number>> = {
  sempurna: 2,
  bagus: 1,
  oke: 0.5,
  meleset: 0,
};

const LIFE_GAIN: Readonly<Record<JudgementKind, number>> = {
  sempurna: 2,
  bagus: 1.5,
  oke: 0.5,
  meleset: 0,
};

export const DIFFICULTY_LIFE_FACTOR: Readonly<Record<Difficulty, number>> = {
  mudah: 0.5,
  sedang: 0.75,
  sulit: 1,
  ahli: 1.25,
};

const GRADE_THRESHOLDS: ReadonlyArray<readonly [Grade, number]> = [
  ['S', 0.95],
  ['A', 0.9],
  ['B', 0.8],
  ['C', 0.7],
];

function safeStep(step: number): number {
  return Number.isFinite(step) && step >= 1 ? Math.floor(step) : 1;
}

/** Pembulatan ke bilangan bulat terdekat setelah membuang galat pecahan biner (12,75 tetap 13). */
function roundPoints(value: number): number {
  return Math.round(Math.round(value * 1e6) / 1e6);
}

export function multiplierFor(combo: number, step: number): number {
  return Math.min(MAX_MULTIPLIER, 1 + Math.floor(combo / safeStep(step)));
}

/** 0 sampai 1 menuju tingkat pengali berikutnya; 1 bila sudah maksimum. */
export function multiplierProgressFor(combo: number, step: number): number {
  if (multiplierFor(combo, step) >= MAX_MULTIPLIER) return 1;
  const s = safeStep(step);
  return (combo % s) / s;
}

export function notePoints(
  kind: JudgementKind,
  multiplier: number,
  scoreMultiplier: number,
  skillMultiplier: number,
): number {
  return roundPoints(BASE_POINTS[kind] * multiplier * scoreMultiplier * skillMultiplier);
}

export function holdTickPoints(
  multiplier: number,
  scoreMultiplier: number,
  holdScoreMultiplier: number,
  skillMultiplier: number,
): number {
  return roundPoints(
    HOLD_TICK_POINTS * multiplier * scoreMultiplier * holdScoreMultiplier * skillMultiplier,
  );
}

/** Jumlah tick untuk hold penuh. Epsilon mencegah 0,3 / 0,1 = 2,999... menjadi 2. */
export function holdTickCount(durSec: number): number {
  if (!(durSec > 0)) return 0;
  return Math.floor(durSec / HOLD_TICK_SEC + 1e-6);
}

/** Tambahan energi untuk satu penilaian; `comboAfter` adalah combo setelah nada ini dihitung. */
export function energyGainFor(
  kind: JudgementKind,
  comboAfter: number,
  energyGainMultiplier: number,
): number {
  const bonus =
    kind !== 'meleset' && comboAfter > 0 && comboAfter % COMBO_ENERGY_STEP === 0
      ? COMBO_ENERGY_BONUS
      : 0;
  return (ENERGY_GAIN[kind] + bonus) * energyGainMultiplier;
}

export function lifeGainFor(kind: JudgementKind): number {
  return LIFE_GAIN[kind];
}

export function missLifeLoss(difficulty: Difficulty, missLifeDrainMultiplier: number): number {
  return MISS_LIFE_BASE * DIFFICULTY_LIFE_FACTOR[difficulty] * missLifeDrainMultiplier;
}

export function isComboMilestone(combo: number): boolean {
  if (combo === 10 || combo === 25 || combo === 50) return true;
  return combo >= 100 && combo % 100 === 0;
}

export function accuracyOf(counts: Readonly<Record<JudgementKind, number>>): number {
  const judged = counts.sempurna + counts.bagus + counts.oke + counts.meleset;
  if (judged === 0) return 1;
  const weighted =
    counts.sempurna * ACCURACY_WEIGHT_PCT.sempurna +
    counts.bagus * ACCURACY_WEIGHT_PCT.bagus +
    counts.oke * ACCURACY_WEIGHT_PCT.oke;
  return weighted / (judged * 100);
}

export function gradeFor(accuracy: number, failed: boolean): Grade {
  if (failed) return 'gagal';
  for (const [grade, min] of GRADE_THRESHOLDS) {
    if (accuracy >= min) return grade;
  }
  return 'D';
}
