import type { Rng } from '../core/rng';
import { clamp, lowerIndex } from '../core/time';
import { beatIntervalAt } from './quantize';
import { holdGapAt } from './holds';

/** Satu waktu tekan yang perlu diberi lajur. */
export interface LanePoint {
  t: number;
  /** Ada bila waktu tekan ini mengikuti kontur pitch sebuah lapisan (bass, lead, chord). */
  contour?: { key: string; pitch: number };
  /** Pita frekuensi untuk nada tanpa pitch. */
  band?: 0 | 1 | 2 | 3;
  /** Jumlah nada di waktu tekan ini (1 berarti bukan akor). */
  chordSize: number;
  /** Ujung hold nada utama, detik. Lajurnya terisi sampai celah 1/16 not sesudahnya. */
  holdEnd?: number;
}

export interface LaneContext {
  /** Jumlah lajur yang tersedia untuk tingkat ini (L). */
  lanes: number;
  jackGapSec: number;
  beats: readonly number[];
  sectionStarts: readonly number[];
  /** Persentil 10 dan 90 pitch per kunci kontur. */
  pitchRange: Partial<Record<string, { low: number; high: number }>>;
  rng: Rng;
}

const EPS = 1e-9;
// Frasa baru dimulai bila jarak dari nada sebelumnya minimal 2 ketukan (06 bagian 6.2 aturan 3).
const PHRASE_GAP_BEATS = 2;

function contourStep(delta: number): number {
  const size = Math.abs(delta);
  if (size === 0) return 0;
  return Math.sign(delta) * (size <= 4 ? 1 : 2);
}

function sectionIndex(sectionStarts: readonly number[], t: number): number {
  return lowerIndex(sectionStarts, t + EPS);
}

/** Membagi deret indeks frasa sampai setiap potongan muat di L lajur. */
function splitToFit(pitches: readonly number[], lanes: number): Array<[number, number]> {
  const chunks: Array<[number, number]> = [];
  const pending: Array<[number, number]> = [[0, pitches.length]];
  while (pending.length > 0) {
    const [from, to] = pending.pop() as [number, number];
    let pos = 0;
    let lo = 0;
    let hi = 0;
    let splitAt = -1;
    let biggest = -1;
    for (let i = from + 1; i < to; i++) {
      const delta = (pitches[i] as number) - (pitches[i - 1] as number);
      pos += contourStep(delta);
      lo = Math.min(lo, pos);
      hi = Math.max(hi, pos);
      if (Math.abs(delta) > biggest) {
        biggest = Math.abs(delta);
        splitAt = i;
      }
    }
    if (hi - lo <= lanes - 1 || splitAt < 0) {
      chunks.push([from, to]);
    } else {
      // Potongan kanan didorong lebih dulu agar potongan kiri diproses duluan.
      pending.push([splitAt, to], [from, splitAt]);
    }
  }
  return chunks.sort((a, b) => a[0] - b[0]);
}

/** Lajur kontur per titik berpitch, sebelum aturan jack (06 bagian 6.2 aturan 2 sampai 7). */
function contourLanes(points: readonly LanePoint[], ctx: LaneContext): Map<number, number> {
  const byKey = new Map<string, number[]>();
  points.forEach((p, i) => {
    if (!p.contour) return;
    const list = byKey.get(p.contour.key) ?? [];
    list.push(i);
    byKey.set(p.contour.key, list);
  });

  const result = new Map<number, number>();
  for (const [key, indices] of byKey) {
    const phrases: number[][] = [];
    let prevT = Number.NEGATIVE_INFINITY;
    for (const idx of indices) {
      const t = (points[idx] as LanePoint).t;
      const gap = PHRASE_GAP_BEATS * beatIntervalAt(ctx.beats, prevT);
      const newSection =
        sectionIndex(ctx.sectionStarts, t) !== sectionIndex(ctx.sectionStarts, prevT);
      if (phrases.length === 0 || t - prevT >= gap - EPS || newSection) phrases.push([]);
      (phrases[phrases.length - 1] as number[]).push(idx);
      prevT = t;
    }

    const range = ctx.pitchRange[key];
    for (const phrase of phrases) {
      const pitches = phrase.map((idx) => (points[idx] as LanePoint).contour?.pitch as number);
      for (const [from, to] of splitToFit(pitches, ctx.lanes)) {
        const positions = [0];
        for (let i = from + 1; i < to; i++) {
          const delta = (pitches[i] as number) - (pitches[i - 1] as number);
          positions.push((positions[positions.length - 1] as number) + contourStep(delta));
        }
        const minPos = Math.min(...positions);
        const maxPos = Math.max(...positions);
        const first = pitches[from] as number;
        const r =
          range && range.high > range.low
            ? clamp((first - range.low) / (range.high - range.low), 0, 1)
            : 0.5;
        const registerLane = Math.round(r * (ctx.lanes - 1));
        const startLane = clamp(registerLane, -minPos, ctx.lanes - 1 - maxPos);
        positions.forEach((pos, k) => result.set(phrase[from + k] as number, startLane + pos));
      }
    }
  }
  return result;
}

/** Lajur kontur nada berikutnya dari kunci yang sama, untuk arah pindah saat jack. */
function nextContourLane(
  points: readonly LanePoint[],
  original: Map<number, number>,
  index: number,
): number | undefined {
  const key = points[index]?.contour?.key;
  for (let i = index + 1; i < points.length; i++) {
    if (points[i]?.contour?.key === key) return original.get(i);
  }
  return undefined;
}

/**
 * Memberi lajur ke setiap waktu tekan, mengikuti 06-PIPELINE-BEATMAP bagian 6.
 * Elemen hasil berisi lajur nada utama lebih dulu, lalu nada akor. Array kosong berarti
 * waktu tekan itu dibuang karena semua lajur yang mungkin melanggar batas jack.
 * points harus urut menurut t dan paling banyak satu titik per waktu.
 */
export function mapLanes(points: readonly LanePoint[], ctx: LaneContext): number[][] {
  const lastLaneT = new Map<number, number>();
  const busyUntil = new Map<number, number>();
  const chordMemo = new Map<string, number>();
  const recentPitchless: number[] = [];
  const original = contourLanes(points, ctx);
  const maxLane = ctx.lanes - 1;
  const center = maxLane / 2;

  const free = (lane: number, t: number): boolean => {
    if (lane < 0 || lane > maxLane) return false;
    const last = lastLaneT.get(lane);
    if (last !== undefined && t - last < ctx.jackGapSec - EPS) return false;
    return t >= (busyUntil.get(lane) ?? Number.NEGATIVE_INFINITY) - EPS;
  };
  const towardCenter = (lane: number): number => (lane > center ? -1 : 1);

  return points.map((p, index) => {
    let primary: number | undefined;
    if (p.contour) {
      let lane = original.get(index) as number;
      if (p.contour.key === 'chord') {
        // Akor sama di satu bagian selalu memakai lajur yang sama (06 bagian 5.5).
        const memoKey = `${sectionIndex(ctx.sectionStarts, p.t)}:${p.contour.pitch}`;
        const memo = chordMemo.get(memoKey);
        if (memo === undefined) chordMemo.set(memoKey, lane);
        else lane = memo;
      }
      if (free(lane, p.t)) {
        primary = lane;
      } else {
        const next = nextContourLane(points, original, index);
        const dir = next === undefined || next === lane ? towardCenter(lane) : next > lane ? -1 : 1;
        const moved = lane + dir >= 0 && lane + dir <= maxLane ? lane + dir : lane - dir;
        if (free(moved, p.t)) primary = moved;
      }
    } else {
      const band = p.band ?? 1;
      const tendency = Math.round((band / 3) * maxLane);
      const roll = ctx.rng.next();
      const g = roll < 0.25 ? -1 : roll < 0.75 ? 0 : 1;
      const last3 = recentPitchless.slice(-3);
      // Tiga nada tanpa pitch di lajur yang sama: lajur itu tidak dipakai lagi agar tidak monoton.
      const banned = last3.length === 3 && last3.every((l) => l === last3[0]) ? last3[0] : -1;
      const options = [tendency + g, tendency, tendency + 1, tendency - 1].map((l) =>
        clamp(l, 0, maxLane),
      );
      primary = options.find((l) => l !== banned && free(l, p.t));
      if (primary !== undefined) recentPitchless.push(primary);
    }
    if (primary === undefined) return [];

    const lanes = [primary];
    if (p.chordSize > 1) {
      const dir = towardCenter(primary);
      const second = primary + dir >= 0 && primary + dir <= maxLane ? primary + dir : primary - dir;
      const candidates = [second, primary - (second - primary), second + (second - primary)];
      for (const lane of candidates) {
        if (lanes.length >= p.chordSize) break;
        if (lanes.includes(lane) || !free(lane, p.t)) continue;
        const all = [...lanes, lane];
        // Nada akor harus bersebelahan.
        if (Math.max(...all) - Math.min(...all) !== all.length - 1) continue;
        lanes.push(lane);
      }
    }

    for (const lane of lanes) lastLaneT.set(lane, p.t);
    if (p.holdEnd !== undefined && p.holdEnd > p.t) {
      busyUntil.set(primary, p.holdEnd + holdGapAt(ctx.beats, p.holdEnd));
    }
    return lanes;
  });
}
