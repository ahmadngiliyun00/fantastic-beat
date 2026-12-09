import type { Judgement } from '../../core';

// Pembantu murni untuk T14: GameController memanggil push() tiap penilaian lalu meneruskan hasilnya
// ke SongPlayer.nudge(). Aturannya di 04-ARSITEKTUR.md bagian 4 (Sinkron adaptif).

export interface AdaptiveSyncOptions {
  windowSize: number;
  minSamples: number;
  thresholdMs: number;
  maxCorrectionMs: number;
}

export const DEFAULT_ADAPTIVE_SYNC: AdaptiveSyncOptions = {
  windowSize: 16,
  minSamples: 12,
  thresholdMs: 20,
  maxCorrectionMs: 40,
};

export interface AdaptiveSync {
  /**
   * Mencatat satu penilaian. Mengembalikan ms untuk SongPlayer.nudge() bila koreksi perlu,
   * atau null. Positif berarti pemain rata-rata terlambat, jadi waktu-lagu dimundurkan.
   */
  push(judgement: Judgement): number | null;
  size(): number;
  reset(): void;
}

export function createAdaptiveSync(options: Partial<AdaptiveSyncOptions> = {}): AdaptiveSync {
  const opt = { ...DEFAULT_ADAPTIVE_SYNC, ...options };
  let window: number[] = [];

  return {
    push(judgement) {
      if (judgement.kind === 'meleset' || !Number.isFinite(judgement.deltaMs)) return null;
      window = [...window, judgement.deltaMs].slice(-opt.windowSize);
      if (window.length < opt.minSamples) return null;
      const mean = window.reduce((sum, v) => sum + v, 0) / window.length;
      if (Math.abs(mean) <= opt.thresholdMs) return null;
      window = [];
      const correction = Math.min(Math.abs(mean) / 2, opt.maxCorrectionMs);
      return Math.sign(mean) * correction;
    },
    size: () => window.length,
    reset() {
      window = [];
    },
  };
}
