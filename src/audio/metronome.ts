import type { Metronome } from '../core/services';
import { contextToPerfMs, type OutputStamp } from './clock';

export interface MetronomeDeps {
  currentTime(): number;
  perfNow(): number;
  stamp(): OutputStamp;
  /** Membunyikan satu klik pada waktu konteks `when`. */
  click(when: number, accent: boolean): void;
  setTimer(cb: () => void, ms: number): unknown;
  clearTimer(handle: unknown): void;
}

// Penjadwal "lihat ke depan": timer JS tidak tepat, jadi klik dijadwalkan di jam audio
// sedikit lebih awal dari waktunya.
const LOOKAHEAD_SEC = 0.2;
const TIMER_MS = 25;
const FIRST_CLICK_DELAY_SEC = 0.3;
const MAX_HISTORY = 512;
const MIN_BPM = 30;
const MAX_BPM = 300;

export function createMetronomeCore(deps: MetronomeDeps): Metronome {
  let handle: unknown = null;
  let clicksCtx: number[] = [];
  let next = 0;
  let index = 0;
  let period = 0.5;

  const schedule = (): void => {
    const horizon = deps.currentTime() + LOOKAHEAD_SEC;
    while (next < horizon) {
      deps.click(next, index % 4 === 0);
      clicksCtx.push(next);
      if (clicksCtx.length > MAX_HISTORY) clicksCtx = clicksCtx.slice(-MAX_HISTORY);
      index++;
      next += period;
    }
  };

  const stop = (): void => {
    if (handle === null) return;
    deps.clearTimer(handle);
    handle = null;
  };

  return {
    start(bpm) {
      stop();
      period = 60 / Math.min(MAX_BPM, Math.max(MIN_BPM, bpm));
      clicksCtx = [];
      index = 0;
      next = deps.currentTime() + FIRST_CLICK_DELAY_SEC;
      schedule();
      handle = deps.setTimer(schedule, TIMER_MS);
    },
    stop,
    clickTimesPerfMs() {
      const stamp = deps.stamp();
      const now = deps.perfNow();
      return clicksCtx.map((t) => contextToPerfMs(stamp, t)).filter((t) => t <= now);
    },
  };
}
