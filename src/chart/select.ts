import type { Rng } from '../core/rng';
import type { EventLayer, MusicEvent, SongAnalysis } from '../core/types';
import { lowerIndex } from '../core/time';
import type { DifficultyProfile } from './profiles';
import { beatIntervalAt, snapToGrid, type GridLevel, type GridPoint } from './quantize';

export type SourceKind = 'komposisi' | 'analisis' | 'grid-ketuk';
type Band = 0 | 1 | 2 | 3;

/** Calon waktu tekan: gabungan semua peristiwa yang menempel ke satu titik grid. */
export interface Candidate {
  t: number;
  gridIndex: number;
  level: GridLevel;
  strength: number;
  score: number;
  /** Durasi peristiwa terpanjang, bahan hold. */
  dur: number;
  layers: EventLayer[];
  pitches: Partial<Record<'bass' | 'lead' | 'chord', number>>;
  band: Band;
  /** Kunci acak berbenih, hanya untuk memecah skor yang sama. */
  tie: number;
}

export interface SelectOptions {
  /** Waktu paling awal nada boleh muncul. */
  startLimit: number;
  endLimit: number;
  sourceKind: SourceKind;
  rng: Rng;
}

export const METRIC_WEIGHT: Readonly<Record<GridLevel, number>> = {
  downbeat: 1,
  beat: 0.85,
  half: 0.6,
  quarter: 0.4,
};
const PRIMARY = 1;
const SECONDARY = 0.8;
const BASS_CHANGE_BONUS = 0.15;
const STRONG_PERCENTILE = 0.75;
const WINDOW_BARS = 2;
const QUIET_ENERGY = 0.1;
const MAX_QUARTER_RUN = 2;
const PHRASE_GAP_BEATS = 2;

const DEFAULT_BAND: Readonly<Record<EventLayer, Band>> = {
  kick: 0,
  bass: 0,
  chord: 1,
  snare: 2,
  lead: 2,
  onset: 2,
  hat: 3,
};

export function percentile(values: readonly number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const pos = (sorted.length - 1) * p;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  const a = sorted[lo] as number;
  return a + ((sorted[hi] as number) - a) * (pos - lo);
}

function bandOf(e: MusicEvent): Band {
  return e.band ?? DEFAULT_BAND[e.layer];
}

/** Jenis sumber. Paket impor memakai jejak generator, lalu bentuk peristiwanya. */
export function sourceKindOf(analysis: SongAnalysis): SourceKind {
  if (analysis.origin !== 'impor') return analysis.origin;
  const name = analysis.generator.split('@')[0];
  if (name === 'komposisi' || name === 'analisis' || name === 'grid-ketuk') return name;
  return analysis.events.some((e) => e.layer === 'onset') ? 'analisis' : 'komposisi';
}

/** Sorotan lead: kekuatan persentil 75 ke atas atau nada tertinggi dalam frasanya. */
function leadHighlights(analysis: SongAnalysis): Set<number> {
  const leads = analysis.events.map((e, i) => ({ e, i })).filter(({ e }) => e.layer === 'lead');
  const threshold = percentile(
    leads.map(({ e }) => e.strength),
    STRONG_PERCENTILE,
  );
  const result = new Set<number>();
  let phrase: Array<{ e: MusicEvent; i: number }> = [];
  const closePhrase = () => {
    let best: { e: MusicEvent; i: number } | undefined;
    for (const item of phrase) {
      if (item.e.pitch !== undefined && (!best || item.e.pitch > (best.e.pitch as number))) {
        best = item;
      }
    }
    if (best) result.add(best.i);
    phrase = [];
  };
  const sectionStarts = analysis.sections.map((s) => s.t);
  for (const item of leads) {
    if (item.e.strength >= threshold) result.add(item.i);
    const prev = phrase[phrase.length - 1];
    if (prev) {
      const gap = PHRASE_GAP_BEATS * beatIntervalAt(analysis.beats, prev.e.t);
      const newSection =
        lowerIndex(sectionStarts, prev.e.t + 1e-9) !== lowerIndex(sectionStarts, item.e.t + 1e-9);
      if (item.e.t - prev.e.t >= gap || newSection) closePhrase();
    }
    phrase.push(item);
  }
  closePhrase();
  return result;
}

type WeightFn = (e: MusicEvent, index: number) => number;

/** Bobot lapisan per tingkat dan sumber (06 bagian 5.2). 0 berarti bukan sumber tingkat itu. */
function weightFor(analysis: SongAnalysis, profile: DifficultyProfile, kind: SourceKind): WeightFn {
  if (kind === 'grid-ketuk') return () => PRIMARY;
  const d = profile.difficulty;

  if (kind === 'komposisi') {
    const highlights = d === 'sulit' ? leadHighlights(analysis) : new Set<number>();
    return (e, i) => {
      switch (d) {
        case 'mudah':
          return e.layer === 'kick' || e.layer === 'bass' ? PRIMARY : 0;
        case 'sedang':
          return e.layer === 'bass' ? PRIMARY : e.layer === 'snare' ? SECONDARY : 0;
        case 'sulit':
          if (e.layer === 'bass') return PRIMARY;
          if (e.layer === 'lead') return highlights.has(i) ? PRIMARY : 0;
          return e.layer === 'snare' ? SECONDARY : 0;
        case 'ahli':
          return e.layer === 'lead' ? PRIMARY : e.layer === 'bass' ? SECONDARY : 0;
      }
    };
  }

  // Analisis audio: selain bass, semua peristiwa diperlakukan sebagai onset per pita.
  const highBand = analysis.events.filter((e) => e.layer !== 'bass' && bandOf(e) >= 2);
  const strong = percentile(
    highBand.map((e) => e.strength),
    STRONG_PERCENTILE,
  );
  return (e) => {
    if (e.layer === 'bass') return d === 'ahli' ? SECONDARY : PRIMARY;
    const band = bandOf(e);
    switch (d) {
      case 'mudah':
        return band === 0 ? PRIMARY : 0;
      case 'sedang':
        return band === 1 || band === 2 ? SECONDARY : 0;
      case 'sulit':
        if (band >= 2 && e.strength >= strong) return PRIMARY;
        return band === 1 || band === 2 ? SECONDARY : 0;
      case 'ahli':
        return band >= 2 ? PRIMARY : 0;
    }
  };
}

function inWindow(t: number, opts: SelectOptions): boolean {
  return t >= opts.startLimit - 1e-9 && t < opts.endLimit;
}

/** Calon per titik grid dengan skor prioritas (06 bagian 5.2 dan 5.3 langkah 2 sampai 4). */
export function collectCandidates(
  analysis: SongAnalysis,
  profile: DifficultyProfile,
  grid: readonly GridPoint[],
  opts: SelectOptions,
): Candidate[] {
  const weight = weightFor(analysis, profile, opts.sourceKind);
  const times = grid.map((g) => g.t);
  const merged = new Map<number, Candidate & { bestStrength: number }>();
  let prevBassPitch: number | undefined;

  analysis.events.forEach((e, i) => {
    let bonus = 0;
    if (e.layer === 'bass' && e.pitch !== undefined) {
      if (prevBassPitch !== undefined && e.pitch !== prevBassPitch) bonus = BASS_CHANGE_BONUS;
      prevBassPitch = e.pitch;
    }
    const w = weight(e, i);
    if (w <= 0 || !inWindow(e.t, opts)) return;
    const gi = snapToGrid(grid, times, e.t);
    if (gi < 0) return;
    const point = grid[gi] as GridPoint;
    if (!inWindow(point.t, opts)) return;
    const score = e.strength * w * METRIC_WEIGHT[point.level] + bonus;
    const existing = merged.get(gi);
    const c = existing ?? {
      t: point.t,
      gridIndex: gi,
      level: point.level,
      strength: 0,
      score: 0,
      dur: 0,
      layers: [],
      pitches: {},
      band: bandOf(e),
      tie: 0,
      bestStrength: -1,
    };
    if (e.strength > c.bestStrength) {
      c.bestStrength = e.strength;
      c.band = bandOf(e);
    }
    c.strength = Math.max(c.strength, e.strength);
    c.score = Math.max(c.score, score);
    c.dur = Math.max(c.dur, e.dur);
    if (!c.layers.includes(e.layer)) c.layers.push(e.layer);
    const pitchKey =
      opts.sourceKind === 'analisis' ? (e.layer === 'bass' ? 'bass' : undefined) : e.layer;
    if (
      e.pitch !== undefined &&
      (pitchKey === 'bass' || pitchKey === 'lead' || pitchKey === 'chord') &&
      c.pitches[pitchKey] === undefined
    ) {
      c.pitches[pitchKey] = e.pitch;
    }
    merged.set(gi, c);
  });

  return [...merged.values()]
    .sort((a, b) => a.t - b.t)
    .map(({ bestStrength: _unused, ...c }) => ({ ...c, tie: opts.rng.next() }));
}

interface Window {
  start: number;
  end: number;
  energy: number;
}

/** Jendela 2 birama dari downbeat, dipotong ke rentang nada yang diizinkan. */
function buildWindows(analysis: SongAnalysis, opts: SelectOptions): Window[] {
  const bounds = [opts.startLimit];
  analysis.downbeats.forEach((d, i) => {
    if (i % WINDOW_BARS === 0 && d > opts.startLimit && d < opts.endLimit) bounds.push(d);
  });
  bounds.push(opts.endLimit);
  const windows: Window[] = [];
  for (let i = 0; i + 1 < bounds.length; i++) {
    const start = bounds[i] as number;
    const end = bounds[i + 1] as number;
    if (end - start <= 1e-9) continue;
    windows.push({ start, end, energy: windowEnergy(analysis, start, end) });
  }
  return windows;
}

function windowEnergy(analysis: SongAnalysis, start: number, end: number): number {
  const { beats, energy } = analysis;
  if (beats.length === 0 || energy.length === 0) return 0.5;
  let sum = 0;
  let count = 0;
  for (let i = Math.max(0, lowerIndex(beats, start - 1e-9)); i < beats.length; i++) {
    const t = beats[i] as number;
    if (t >= end) break;
    if (t >= start - 1e-9) {
      sum += energy[i] ?? 0;
      count++;
    }
  }
  if (count > 0) return Math.min(1, Math.max(0, sum / count));
  const nearest = Math.max(0, lowerIndex(beats, start));
  return Math.min(1, Math.max(0, energy[nearest] ?? 0.5));
}

function byPriority(a: Candidate, b: Candidate): number {
  return b.score - a.score || a.tie - b.tie || a.t - b.t;
}

/** Daftar terpilih urut menurut t, dengan pemeriksaan jarak minimal ke tetangga. */
class Selection {
  readonly items: Candidate[] = [];

  constructor(private readonly minGap: number) {}

  private position(t: number): number {
    let lo = 0;
    let hi = this.items.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if ((this.items[mid] as Candidate).t < t) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }

  fits(t: number): boolean {
    const i = this.position(t);
    const next = this.items[i];
    const prev = this.items[i - 1];
    if (next && next.t - t < this.minGap - 1e-9) return false;
    return !(prev && t - prev.t < this.minGap - 1e-9);
  }

  /** Panjang deret isian seperempat ketukan bila c disisipkan. */
  quarterRun(t: number): number {
    const i = this.position(t);
    let run = 1;
    for (let k = i - 1; k >= 0 && this.items[k]?.level === 'quarter'; k--) run++;
    for (let k = i; k < this.items.length && this.items[k]?.level === 'quarter'; k++) run++;
    return run;
  }

  add(c: Candidate): void {
    this.items.splice(this.position(c.t), 0, c);
  }
}

/** Kekuatan gabungan semua peristiwa per titik grid, untuk langkah isi kekurangan. */
function combinedStrength(
  analysis: SongAnalysis,
  grid: readonly GridPoint[],
): Map<number, { strength: number; band: Band }> {
  const times = grid.map((g) => g.t);
  const result = new Map<number, { strength: number; band: Band; best: number }>();
  for (const e of analysis.events) {
    const gi = snapToGrid(grid, times, e.t);
    if (gi < 0) continue;
    const entry = result.get(gi) ?? { strength: 0, band: bandOf(e), best: -1 };
    entry.strength += e.strength;
    if (e.strength > entry.best) {
      entry.best = e.strength;
      entry.band = bandOf(e);
    }
    result.set(gi, entry);
  }
  return result;
}

/**
 * Memilih waktu tekan: penipisan per jendela 2 birama ke target kepadatan, aturan isian Sulit,
 * lalu isi kekurangan untuk sumber selain komposisi (06 bagian 5.3 langkah 5 dan 6).
 */
export function selectNotes(
  analysis: SongAnalysis,
  profile: DifficultyProfile,
  grid: readonly GridPoint[],
  opts: SelectOptions,
): Candidate[] {
  const candidates = collectCandidates(analysis, profile, grid, opts);
  const selection = new Selection(profile.minGapSec);
  const fillQuarters = profile.fillSubdivision !== undefined;
  const quarterMin = percentile(
    candidates.map((c) => c.score),
    STRONG_PERCENTILE,
  );
  const { min, max } = profile.density;
  const strengths = opts.sourceKind === 'komposisi' ? null : combinedStrength(analysis, grid);
  let carry = 0;
  let cursor = 0;

  for (const w of buildWindows(analysis, opts)) {
    const duration = w.end - w.start;
    const target = (min + (max - min) * w.energy) * duration + carry;
    const count = Math.round(target);
    carry = target - count;

    const pool: Candidate[] = [];
    while (cursor < candidates.length && (candidates[cursor] as Candidate).t < w.end) {
      const c = candidates[cursor] as Candidate;
      if (c.t >= w.start - 1e-9) pool.push(c);
      cursor++;
    }
    pool.sort(byPriority);

    const minCount = Math.ceil(min * duration - 1e-9);
    let picked = 0;
    const pick = (limit: number, quarterFloor: number) => {
      for (const c of pool) {
        if (picked >= limit) break;
        if (fillQuarters && c.level === 'quarter') {
          if (c.score < quarterFloor || selection.quarterRun(c.t) > MAX_QUARTER_RUN) continue;
        }
        if (!selection.fits(c.t)) continue;
        selection.add(c);
        picked++;
      }
    };
    pick(count, quarterMin);
    // Pada tempo lambat grid 1/8 tidak cukup untuk target minimal Sulit, jadi syarat persentil
    // isian 1/16 dilonggarkan; batas dua berturut-turut tetap berlaku.
    if (fillQuarters && picked < minCount) pick(minCount, Number.NEGATIVE_INFINITY);

    if (strengths && w.energy >= QUIET_ENERGY) {
      const need = minCount - picked;
      if (need > 0) fillWindow(selection, grid, strengths, w, need, opts.rng);
    }
  }
  return selection.items;
}

function fillWindow(
  selection: Selection,
  grid: readonly GridPoint[],
  strengths: Map<number, { strength: number; band: Band }>,
  w: Window,
  need: number,
  rng: Rng,
): void {
  const pool: Candidate[] = [];
  grid.forEach((g, gi) => {
    if (g.t < w.start - 1e-9 || g.t >= w.end) return;
    if (g.level !== 'beat' && g.level !== 'downbeat') return;
    const s = strengths.get(gi);
    pool.push({
      t: g.t,
      gridIndex: gi,
      level: g.level,
      strength: Math.min(1, s?.strength ?? 0),
      score: (s?.strength ?? 0) * METRIC_WEIGHT[g.level],
      dur: 0,
      layers: ['onset'],
      pitches: {},
      band: s?.band ?? 1,
      tie: 0,
    });
  });
  for (const c of pool) c.tie = rng.next();
  pool.sort(byPriority);
  let added = 0;
  for (const c of pool) {
    if (added >= need) break;
    if (!selection.fits(c.t)) continue;
    selection.add(c);
    added++;
  }
}
