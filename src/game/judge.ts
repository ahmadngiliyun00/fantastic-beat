import type { JudgementKind, Tolerance } from '../core/types';

/** Lebar jendela dalam ms. Tiga pertama berlaku ke dua arah, `meleset` hanya ke arah cepat. */
export interface JudgementWindows {
  sempurna: number;
  bagus: number;
  oke: number;
  meleset: number;
}

export const TOLERANCE_WINDOWS: Readonly<Record<Tolerance, Readonly<JudgementWindows>>> = {
  ketat: { sempurna: 35, bagus: 70, oke: 105, meleset: 140 },
  normal: { sempurna: 50, bagus: 90, oke: 130, meleset: 170 },
  santai: { sempurna: 70, bagus: 120, oke: 170, meleset: 210 },
};

/** Jendela efektif = (jendela toleransi + bonus) x skala (02-DESAIN-GAME bagian 4.3). */
export function effectiveWindows(
  tolerance: Tolerance,
  bonusMs: number,
  scale = 1,
): JudgementWindows {
  const base = TOLERANCE_WINDOWS[tolerance];
  return {
    sempurna: (base.sempurna + bonusMs) * scale,
    bagus: (base.bagus + bonusMs) * scale,
    oke: (base.oke + bonusMs) * scale,
    meleset: (base.meleset + bonusMs) * scale,
  };
}

// Waktu-lagu berupa pecahan biner, jadi 2,05 - 2 bisa menjadi 50,0000000001 ms. Pembulatan ke
// sepersejuta ms membuat batas jendela inklusif dan hasil uji deterministik.
const DELTA_PRECISION = 1e6;

/** Selisih waktu tekan terhadap waktu nada dalam ms. Negatif berarti terlalu cepat. */
export function deltaMsBetween(pressT: number, noteT: number): number {
  return Math.round((pressT - noteT) * 1000 * DELTA_PRECISION) / DELTA_PRECISION;
}

/**
 * Penilaian untuk selisih tekan. `null` berarti tekanan tidak berhubungan dengan nada ini:
 * lebih cepat dari batas meleset, atau lebih lambat dari jendela oke (nada itu sudah terlewat).
 */
export function classifyDelta(deltaMs: number, w: JudgementWindows): JudgementKind | null {
  const abs = Math.abs(deltaMs);
  if (abs <= w.sempurna) return 'sempurna';
  if (abs <= w.bagus) return 'bagus';
  if (abs <= w.oke) return 'oke';
  if (deltaMs < 0 && abs <= w.meleset) return 'meleset';
  return null;
}

/** Nada yang belum ditekan dianggap terlewat setelah lewat lebih dari jendela oke. */
export function isLateMiss(lateMs: number, w: JudgementWindows): boolean {
  return lateMs > w.oke;
}
