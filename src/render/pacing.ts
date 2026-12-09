/** Toleransi jitter requestAnimationFrame, ms. */
const PACER_TOLERANCE_MS = 2;

export interface FramePacer {
  setCap(cap: 30 | 60 | 0): void;
  /** Dipanggil di setiap callback requestAnimationFrame. true bila frame ini perlu digambar. */
  shouldRender(nowMs: number): boolean;
}

/**
 * Pembatas FPS. Jadwal maju sebesar satu interval (bukan ke waktu sekarang) supaya rata-rata
 * tetap dekat batas pada layar 120 atau 144 Hz; bila tertinggal jauh, jadwal disetel ulang.
 */
export function createFramePacer(cap: 30 | 60 | 0 = 60): FramePacer {
  let interval = cap > 0 ? 1000 / cap : 0;
  let last = Number.NEGATIVE_INFINITY;

  return {
    setCap(next) {
      interval = next > 0 ? 1000 / next : 0;
      last = Number.NEGATIVE_INFINITY;
    },
    shouldRender(nowMs) {
      if (interval === 0) {
        last = nowMs;
        return true;
      }
      if (nowMs - last < interval - PACER_TOLERANCE_MS) return false;
      last = nowMs - last > interval * 2 ? nowMs : last + interval;
      return true;
    },
  };
}

export interface FpsCounter {
  tick(nowMs: number): void;
  fps(nowMs: number): number;
}

/** FPS dari jumlah frame yang benar-benar digambar dalam 1000 ms terakhir. */
export function createFpsCounter(): FpsCounter {
  let stamps: number[] = [];
  return {
    tick(nowMs) {
      stamps.push(nowMs);
      if (stamps.length > 400) stamps = stamps.filter((t) => nowMs - t < 1000);
    },
    fps(nowMs) {
      let n = 0;
      for (let i = stamps.length - 1; i >= 0 && nowMs - (stamps[i] as number) < 1000; i--) n++;
      return n;
    },
  };
}
