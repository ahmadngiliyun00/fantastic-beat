// Estimator jam pemutar Spotify, mengikuti 04-ARSITEKTUR.md bagian 4. Audio Spotify tidak dibaca;
// yang dipakai hanya posisi yang dilaporkan pemutar dan waktu kirim serta terima di perangkat ini.

export interface ClockSample {
  /** performance.now() saat permintaan dikirim. */
  sendPerfMs: number;
  /** performance.now() saat jawaban diterima. */
  recvPerfMs: number;
  /** Posisi lagu yang dilaporkan pemutar, ms. */
  positionMs: number;
}

export type SampleResult = 'diterima' | 'rtt' | 'lompatan';

export interface ClockEstimatorOptions {
  windowSize: number;
  maxRttMs: number;
  maxJumpMs: number;
  /** Jumlah lompatan berturut yang saling sepakat sebelum dianggap seek sungguhan. */
  jumpConfirmations: number;
}

export const DEFAULT_CLOCK_OPTIONS: ClockEstimatorOptions = {
  windowSize: 7,
  maxRttMs: 600,
  maxJumpMs: 500,
  jumpConfirmations: 3,
};

export interface ClockEstimator {
  addSample(sample: ClockSample): SampleResult;
  /** Selisih waktu-lagu terhadap perfMs/1000 dalam detik, atau null bila belum ada sampel. */
  anchorSec(): number | null;
  sampleCount(): number;
  reset(): void;
}

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 === 1
    ? (sorted[mid] as number)
    : ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2;
}

export function createClockEstimator(options: Partial<ClockEstimatorOptions> = {}): ClockEstimator {
  const opt = { ...DEFAULT_CLOCK_OPTIONS, ...options };
  let offsets: number[] = [];
  let pendingJumps: number[] = [];

  const anchor = (): number | null => (offsets.length === 0 ? null : median(offsets));

  return {
    addSample(s) {
      if (s.recvPerfMs - s.sendPerfMs > opt.maxRttMs) return 'rtt';
      const midSec = (s.sendPerfMs + s.recvPerfMs) / 2000;
      const offset = s.positionMs / 1000 - midSec;
      const current = anchor();
      if (current !== null && Math.abs(offset - current) * 1000 > opt.maxJumpMs) {
        // Tanpa jalan keluar ini, seek dari luar game membuat semua sampel berikutnya terbuang.
        const agrees = pendingJumps.every((o) => Math.abs(o - offset) * 1000 <= opt.maxJumpMs);
        pendingJumps = agrees ? [...pendingJumps, offset] : [offset];
        if (pendingJumps.length < opt.jumpConfirmations) return 'lompatan';
        offsets = pendingJumps.slice(-opt.windowSize);
        pendingJumps = [];
        return 'diterima';
      }
      pendingJumps = [];
      offsets = [...offsets, offset].slice(-opt.windowSize);
      return 'diterima';
    },
    anchorSec: anchor,
    sampleCount: () => offsets.length,
    reset() {
      offsets = [];
      pendingJumps = [];
    },
  };
}

/** 250 ms selama 3 detik pertama untuk mengunci jangkar, lalu tiap 2 detik agar hemat kuota. */
export function pollIntervalMs(elapsedMs: number): number {
  return elapsedMs < 3000 ? 250 : 2000;
}

export interface PositionReading {
  positionMs: number;
  playing: boolean;
}

export type TimerHandle = ReturnType<typeof setTimeout> | number;

export interface PollingClockDeps {
  perfNow: () => number;
  setTimer: (cb: () => void, ms: number) => TimerHandle;
  clearTimer: (handle: TimerHandle) => void;
  /** Membaca posisi pemutar; null bila tidak ada lagu yang sedang dimuat. */
  readPosition: () => Promise<PositionReading | null>;
  audioOffsetMs: number;
}

export interface PollingClock {
  readonly playing: boolean;
  /** Memulai jam dari fromSec dan polling posisi. */
  start(fromSec: number): void;
  /** Menghentikan polling dan membekukan waktu-lagu (jeda). */
  freeze(): void;
  now(): number;
  toSongTime(perfMs: number): number;
  nudge(ms: number): void;
  stats(): { samples: number; rejected: number; polls: number };
  dispose(): void;
}

export function createPollingClock(deps: PollingClockDeps): PollingClock {
  const estimator = createClockEstimator();
  const offsetSec = deps.audioOffsetMs / 1000;
  let provisionalAnchor = 0;
  let nudgeMs = 0;
  let playing = false;
  let frozenAt = 0;
  let startedPerf = 0;
  let timer: TimerHandle | null = null;
  let busy = false;
  // Naik tiap start atau freeze supaya jawaban polling lama tidak masuk ke sesi baru.
  let generation = 0;
  let rejected = 0;
  let polls = 0;

  const anchor = (): number => estimator.anchorSec() ?? provisionalAnchor;

  function songTimeAt(perfMs: number): number {
    if (!playing) return frozenAt;
    return perfMs / 1000 + anchor() - offsetSec - nudgeMs / 1000;
  }

  function schedule(): void {
    const elapsed = deps.perfNow() - startedPerf;
    timer = deps.setTimer(tick, pollIntervalMs(elapsed));
  }

  function tick(): void {
    timer = null;
    if (!playing) return;
    schedule();
    if (busy) return;
    busy = true;
    polls += 1;
    const gen = generation;
    const send = deps.perfNow();
    deps
      .readPosition()
      .then((reading) => {
        const recv = deps.perfNow();
        if (gen !== generation || reading === null || !reading.playing) return;
        const result = estimator.addSample({
          sendPerfMs: send,
          recvPerfMs: recv,
          positionMs: reading.positionMs,
        });
        if (result !== 'diterima') rejected += 1;
      })
      // Galat polling tidak menghentikan permainan; jam berjalan dengan jangkar terakhir.
      .catch(() => undefined)
      .finally(() => {
        busy = false;
      });
  }

  function stopTimer(): void {
    if (timer !== null) deps.clearTimer(timer);
    timer = null;
  }

  return {
    get playing() {
      return playing;
    },
    start(fromSec) {
      stopTimer();
      generation += 1;
      estimator.reset();
      startedPerf = deps.perfNow();
      provisionalAnchor = fromSec - startedPerf / 1000;
      playing = true;
      schedule();
    },
    freeze() {
      frozenAt = songTimeAt(deps.perfNow());
      playing = false;
      generation += 1;
      stopTimer();
    },
    now: () => songTimeAt(deps.perfNow()),
    toSongTime: songTimeAt,
    nudge(ms) {
      nudgeMs += ms;
    },
    stats: () => ({ samples: estimator.sampleCount(), rejected, polls }),
    dispose() {
      playing = false;
      generation += 1;
      stopTimer();
    },
  };
}
