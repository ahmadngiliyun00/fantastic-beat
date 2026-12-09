/**
 * Jarak minimal antarkilatan area besar. 350 ms menjamin paling banyak 3 kilatan dalam satu
 * detik mana pun (WCAG 2.3.1, DESIGN.md bagian Kilatan dan keamanan fotosensitif).
 */
export const FLASH_MIN_INTERVAL_MS = 350;

export interface FlashLimiter {
  /** true bila kilatan boleh dimulai sekarang; waktu kilatan langsung dicatat. */
  tryFlash(nowMs: number): boolean;
  /** Jumlah kilatan dalam 1000 ms terakhir. */
  countInLastSecond(nowMs: number): number;
  /** Jumlah terbanyak kilatan dalam satu jendela 1000 ms yang pernah teramati. */
  readonly maxPerSecond: number;
  readonly total: number;
}

export function createFlashLimiter(minIntervalMs: number = FLASH_MIN_INTERVAL_MS): FlashLimiter {
  let last = Number.NEGATIVE_INFINITY;
  let recent: number[] = [];
  let maxPerSecond = 0;
  let total = 0;

  function prune(nowMs: number): void {
    recent = recent.filter((t) => nowMs - t < 1000);
  }

  return {
    tryFlash(nowMs) {
      if (nowMs - last < minIntervalMs) return false;
      last = nowMs;
      total++;
      prune(nowMs);
      recent.push(nowMs);
      maxPerSecond = Math.max(maxPerSecond, recent.length);
      return true;
    },
    countInLastSecond(nowMs) {
      prune(nowMs);
      return recent.length;
    },
    get maxPerSecond() {
      return maxPerSecond;
    },
    get total() {
      return total;
    },
  };
}
