import type { QualityLevel } from '../core/types';

export interface QualityPreset {
  /** Batas atas devicePixelRatio. */
  pixelRatioCap: number;
  stars: number;
  /** Kapasitas pool serpih kena (6 serpih per kena). */
  particles: number;
  spires: number;
  audience: number;
  clouds: number;
  /** Bloom pascaproses hanya di kualitas tinggi (DESIGN.md, anggaran glow). */
  bloom: boolean;
  sphereSegments: number;
}

export const QUALITY_PRESETS: Readonly<Record<QualityLevel, QualityPreset>> = {
  rendah: {
    pixelRatioCap: 1,
    stars: 300,
    particles: 36,
    spires: 24,
    audience: 40,
    clouds: 18,
    bloom: false,
    sphereSegments: 16,
  },
  sedang: {
    pixelRatioCap: 1.5,
    stars: 800,
    particles: 72,
    spires: 48,
    audience: 80,
    clouds: 32,
    bloom: false,
    sphereSegments: 24,
  },
  tinggi: {
    pixelRatioCap: 2,
    stars: 1600,
    particles: 144,
    spires: 80,
    audience: 140,
    clouds: 56,
    bloom: true,
    sphereSegments: 40,
  },
};

const ORDER: readonly QualityLevel[] = ['rendah', 'sedang', 'tinggi'];

export function effectivePixelRatio(devicePixelRatio: number, level: QualityLevel): number {
  const dpr = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
  return Math.min(dpr, QUALITY_PRESETS[level].pixelRatioCap);
}

export function lowerQuality(level: QualityLevel): QualityLevel {
  return ORDER[Math.max(0, ORDER.indexOf(level) - 1)] as QualityLevel;
}

export function higherQuality(level: QualityLevel): QualityLevel {
  return ORDER[Math.min(ORDER.length - 1, ORDER.indexOf(level) + 1)] as QualityLevel;
}

export const AUTO_START: QualityLevel = 'sedang';
export const AUTO_DOWN_MS = 20;
export const AUTO_DOWN_WINDOW_MS = 2000;
export const AUTO_UP_MS = 12;
export const AUTO_UP_WINDOW_MS = 5000;
/** Jeda lebih panjang dari ini (tab tersembunyi, aplikasi di latar) bukan ukuran kinerja. */
export const AUTO_GAP_MS = 250;
/**
 * Setelah turun, tingkat yang ditinggalkan baru boleh dicoba lagi setelah jeda ini. Tanpanya
 * perangkat yang hanya kuat di tingkat bawah akan berayun turun naik setiap beberapa detik.
 */
export const AUTO_UP_COOLDOWN_MS = 30000;

export interface AutoQuality {
  readonly level: QualityLevel;
  /** Memasukkan satu waktu frame. Mengembalikan tingkat baru bila berubah, selain itu null. */
  sample(nowMs: number, frameMs: number): QualityLevel | null;
  /** Mulai ulang pengamatan, misalnya setelah scene dibangun ulang. */
  reset(nowMs: number, level?: QualityLevel): void;
}

/**
 * Kualitas otomatis: turun satu tingkat bila rata-rata frame di atas 20 ms selama 2 detik,
 * naik satu tingkat bila rata-rata di bawah 12 ms selama 5 detik. Jendela dimulai ulang
 * setiap kali tingkat berubah supaya satu kejadian tidak dihitung dua kali.
 */
export function createAutoQuality(initial: QualityLevel = AUTO_START): AutoQuality {
  let level = initial;
  let windowStart = Number.NaN;
  let droppedFrom: QualityLevel | null = null;
  let droppedAt = Number.NEGATIVE_INFINITY;
  let times: number[] = [];
  let costs: number[] = [];

  function averageSince(fromMs: number): number {
    let sum = 0;
    let count = 0;
    for (let i = times.length - 1; i >= 0 && (times[i] as number) >= fromMs; i--) {
      sum += costs[i] as number;
      count++;
    }
    return count === 0 ? Number.NaN : sum / count;
  }

  function restart(nowMs: number): void {
    windowStart = nowMs;
    times = [];
    costs = [];
  }

  return {
    get level() {
      return level;
    },
    sample(nowMs, frameMs) {
      if (Number.isNaN(windowStart)) restart(nowMs);
      if (!(frameMs > 0) || frameMs > AUTO_GAP_MS) {
        restart(nowMs);
        return null;
      }
      times.push(nowMs);
      costs.push(frameMs);
      // Sampel lebih tua dari jendela terpanjang dibuang bertahap supaya tidak menyalin array tiap frame.
      if (times.length > 1200) {
        const cutoff = nowMs - AUTO_UP_WINDOW_MS;
        let drop = 0;
        while (drop < times.length && (times[drop] as number) < cutoff) drop++;
        times = times.slice(drop);
        costs = costs.slice(drop);
      }

      const elapsed = nowMs - windowStart;
      if (level !== 'rendah' && elapsed >= AUTO_DOWN_WINDOW_MS) {
        const avg = averageSince(nowMs - AUTO_DOWN_WINDOW_MS);
        if (avg > AUTO_DOWN_MS) {
          droppedFrom = level;
          droppedAt = nowMs;
          level = lowerQuality(level);
          restart(nowMs);
          return level;
        }
      }
      const target = higherQuality(level);
      const coolingDown = target === droppedFrom && nowMs - droppedAt < AUTO_UP_COOLDOWN_MS;
      if (level !== 'tinggi' && !coolingDown && elapsed >= AUTO_UP_WINDOW_MS) {
        const avg = averageSince(nowMs - AUTO_UP_WINDOW_MS);
        if (avg < AUTO_UP_MS) {
          level = target;
          restart(nowMs);
          return level;
        }
      }
      return null;
    },
    reset(nowMs, next) {
      if (next) level = next;
      droppedFrom = null;
      restart(nowMs);
    },
  };
}

/**
 * Biaya satu frame untuk kualitas otomatis. Interval rAF terkunci ke vsync, sehingga frame yang
 * tepat waktu selalu tampak 16,7 ms di layar 60 Hz dan tidak pernah bisa memenuhi syarat naik
 * (di bawah 12 ms). Karena itu frame tepat waktu diukur dari kerja CPU, sedangkan frame yang
 * melewatkan vsync diukur dari jarak antar-rAF yang memang mencerminkan beban GPU.
 */
export function frameCostMs(rafDeltaMs: number, workMs: number, vsyncMs: number): number {
  if (rafDeltaMs <= vsyncMs * 1.25) return Math.max(0, workMs);
  return rafDeltaMs;
}

const VSYNC_SAMPLES = 120;

export interface VsyncEstimator {
  sample(rafDeltaMs: number): void;
  readonly intervalMs: number;
}

/** Interval vsync diperkirakan dari interval rAF terkecil di 120 frame terakhir. */
export function createVsyncEstimator(): VsyncEstimator {
  const samples: number[] = [];
  let interval = 1000 / 60;
  return {
    sample(rafDeltaMs) {
      if (!(rafDeltaMs > 1) || !Number.isFinite(rafDeltaMs)) return;
      samples.push(rafDeltaMs);
      if (samples.length > VSYNC_SAMPLES) samples.shift();
      interval = Math.min(...samples);
    },
    get intervalMs() {
      return interval;
    },
  };
}
