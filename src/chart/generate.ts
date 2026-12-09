import { AppError } from '../core/errors';
import { createRng, seedFrom } from '../core/rng';
import type { Chart, ChartMeta, SongAnalysis } from '../core/types';
import { lowerIndex } from '../core/time';
import { holdDurations, trimHoldsBeforeSameLane } from './holds';
import { mapLanes, type LanePoint } from './laneMapper';
import {
  PROFILES,
  isDifficulty,
  isLaneCount,
  lanesAvailable,
  maxChordNotes,
  type DifficultyProfile,
} from './profiles';
import { buildGrid, containsTime, TIME_EPS } from './quantize';
import { percentile, selectNotes, sourceKindOf, type Candidate } from './select';
import { findViolations, measureDensity, pressTimes, type RuleCode } from './validate';

export type GenerateMeta = Omit<ChartMeta, 'origin' | 'seed'> & { seed?: number };

// Nada pertama paling cepat detik ke-1; lagu Spotify dan grid ketukan butuh lead-in 3 detik.
const START_SEC = 1;
const SPOTIFY_START_SEC = 3;
const ACCENT_PERCENTILE = 0.9;
const PITCH_LOW = 0.1;
const PITCH_HIGH = 0.9;
const MAX_REPAIR_ROUNDS = 64;
const DEFAULT_BEAT_SEC = 0.5;
const SLOW_TEMPO_MARGIN = 1.05;
const MAX_GRID_SCALE = 4;
const DIFFICULTY_NAME: Record<string, string> = {
  mudah: 'Mudah',
  sedang: 'Sedang',
  sulit: 'Sulit',
  ahli: 'Ahli',
};

interface ScoredNote {
  t: number;
  lane: number;
  dur: number;
  score: number;
}

function checkMeta(meta: GenerateMeta): void {
  if (!isDifficulty(meta.difficulty)) {
    throw new AppError(
      'tidak-dikenal',
      `Tingkat kesulitan "${String(meta.difficulty)}" tidak dikenal.`,
    );
  }
  if (!isLaneCount(meta.laneCount)) {
    throw new AppError('tidak-dikenal', 'Jumlah lajur harus 4 atau 5.');
  }
}

function medianBeatInterval(beats: readonly number[]): number {
  const gaps = beats.slice(1).map((t, i) => t - (beats[i] as number));
  return gaps.length > 0 ? percentile(gaps, 0.5) : DEFAULT_BEAT_SEC;
}

/**
 * Pada tempo lambat grid tingkat itu tidak bisa menampung target kepadatan minimal (misalnya
 * Ahli 60 BPM hanya 4 nada per detik di grid 1/16), jadi grid dihaluskan 2 kali seperti membaca
 * lagu dalam ketukan ganda. Tanpa ini V11 pasti gagal dan chart tidak bisa dibuat.
 */
export function scaleForTempo(
  profile: DifficultyProfile,
  beats: readonly number[],
): DifficultyProfile {
  const interval = medianBeatInterval(beats);
  const finest = profile.fillSubdivision ?? profile.subdivision;
  let scale = 1;
  while (
    (finest * scale) / interval < profile.density.min * SLOW_TEMPO_MARGIN &&
    scale < MAX_GRID_SCALE
  ) {
    scale *= 2;
  }
  if (scale === 1) return profile;
  return {
    ...profile,
    subdivision: profile.subdivision * scale,
    ...(profile.fillSubdivision !== undefined
      ? { fillSubdivision: profile.fillSubdivision * scale }
      : {}),
  };
}

/** Akor pada aksen kuat dengan batas frekuensi per tingkat (06 bagian 5.5). */
function chordSizes(
  chosen: readonly Candidate[],
  profile: DifficultyProfile,
  laneCount: 4 | 5,
  downbeats: readonly number[],
  sectionStarts: readonly number[],
): number[] {
  const sizes = chosen.map(() => 1);
  const maxNotes = maxChordNotes(profile, laneCount);
  if (maxNotes < 2 || chosen.length === 0) return sizes;
  const threshold = percentile(
    chosen.map((c) => c.score),
    ACCENT_PERCENTILE,
  );
  const beatAccents = profile.difficulty === 'sulit' || profile.difficulty === 'ahli';
  const strongPoint = (c: Candidate) => c.level === 'downbeat' || containsTime(sectionStarts, c.t);
  const accents = chosen
    .map((c, i) => ({ c, i }))
    .filter(({ c }) => c.score >= threshold - 1e-12)
    .filter(({ c }) => strongPoint(c) || (beatAccents && c.level === 'beat'))
    .sort((a, b) => b.c.score - a.c.score || a.c.tie - b.c.tie || a.c.t - b.c.t);

  const used = new Map<number, number>();
  for (const { c, i } of accents) {
    const bar = lowerIndex(downbeats, c.t + TIME_EPS);
    const bucket = Math.floor(bar / profile.chordRate.perBars);
    const count = used.get(bucket) ?? 0;
    if (count >= profile.chordRate.chords) continue;
    used.set(bucket, count + 1);
    sizes[i] = maxNotes === 3 && strongPoint(c) ? 3 : 2;
  }
  return sizes;
}

/** Persentil 10 dan 90 pitch per lapisan berpitch untuk penempatan register. */
function pitchRanges(
  analysis: SongAnalysis,
): Partial<Record<string, { low: number; high: number }>> {
  const byLayer = new Map<string, number[]>();
  for (const e of analysis.events) {
    if (e.pitch === undefined) continue;
    const list = byLayer.get(e.layer) ?? [];
    list.push(e.pitch);
    byLayer.set(e.layer, list);
  }
  const ranges: Partial<Record<string, { low: number; high: number }>> = {};
  for (const [layer, pitches] of byLayer) {
    ranges[layer] = { low: percentile(pitches, PITCH_LOW), high: percentile(pitches, PITCH_HIGH) };
  }
  return ranges;
}

/** Kontur yang diikuti: Ahli mendahulukan lead, tingkat lain mendahulukan bass. */
function contourOf(c: Candidate, profile: DifficultyProfile): LanePoint['contour'] {
  const order =
    profile.difficulty === 'ahli'
      ? (['lead', 'bass', 'chord'] as const)
      : (['bass', 'lead', 'chord'] as const);
  for (const key of order) {
    const pitch = c.pitches[key];
    if (pitch !== undefined) return { key, pitch };
  }
  return undefined;
}

function toChart(base: Omit<Chart, 'notes'>, notes: readonly ScoredNote[]): Chart {
  return {
    ...base,
    notes: notes.map((n, id) => ({ id, t: n.t, lane: n.lane, dur: n.dur })),
  };
}

function sortNotes(notes: ScoredNote[]): ScoredNote[] {
  return [...notes].sort((a, b) => a.t - b.t || a.lane - b.lane);
}

const HOLD_RULES: ReadonlySet<RuleCode> = new Set(['V05', 'V06', 'V07', 'V12']);
const DROP_RULES: ReadonlySet<RuleCode> = new Set(['V04', 'V08', 'V09', 'V10']);

/**
 * Memperbaiki pelanggaran (06 bagian 5.3 langkah 9). Jarak, jack, dan jumlah nada diperbaiki
 * dengan membuang nada berskor terendah; pelanggaran hold diperbaiki dengan mengubah hold
 * menjadi tap supaya waktu tekannya tetap ada.
 */
function repair(base: Omit<Chart, 'notes'>, input: ScoredNote[]): ScoredNote[] {
  let notes = sortNotes(input);
  for (let round = 0; round < MAX_REPAIR_ROUNDS; round++) {
    const violations = findViolations(toChart(base, notes));
    const drop = new Set<number>();
    const tap = new Set<number>();
    for (const v of violations) {
      if (v.notes.length === 0) continue;
      if (HOLD_RULES.has(v.code)) {
        const hold = v.notes.find((i) => (notes[i]?.dur ?? 0) > 0);
        if (hold !== undefined) tap.add(hold);
      } else if (DROP_RULES.has(v.code)) {
        if (v.notes.some((i) => drop.has(i))) continue;
        const lowest = v.notes.reduce((a, b) =>
          (notes[b]?.score ?? 0) < (notes[a]?.score ?? 0) ? b : a,
        );
        drop.add(lowest);
      }
    }
    if (drop.size === 0 && tap.size === 0) break;
    notes = notes.flatMap((n, i) => (drop.has(i) ? [] : [tap.has(i) ? { ...n, dur: 0 } : n]));
  }
  return notes;
}

/** Membuang waktu tekan berskor terendah sampai kepadatan tidak melewati batas atas. */
function capDensity(base: Omit<Chart, 'notes'>, input: ScoredNote[], max: number): ScoredNote[] {
  let notes = input;
  let chart = toChart(base, notes);
  while (measureDensity(chart) > max) {
    const times = pressTimes(chart.notes);
    if (times.length <= 2) break;
    // Waktu tekan pertama dan terakhir dipertahankan agar rentang aktif tidak menyusut.
    const inner = new Set(times.slice(1, -1).map((t) => t.toFixed(6)));
    let worst: ScoredNote | undefined;
    for (const n of notes) {
      if (!inner.has(n.t.toFixed(6))) continue;
      if (!worst || n.score < worst.score) worst = n;
    }
    if (!worst) break;
    const removeT = worst.t;
    notes = notes.filter((n) => Math.abs(n.t - removeT) >= TIME_EPS);
    chart = toChart(base, notes);
  }
  return notes;
}

/** Membuat chart deterministik dari SongAnalysis (06-PIPELINE-BEATMAP bagian 5 dan 6). */
export function generateChart(analysis: SongAnalysis, meta: GenerateMeta): Chart {
  checkMeta(meta);
  const profile = scaleForTempo(PROFILES[meta.difficulty], analysis.beats);
  const seed = meta.seed ?? seedFrom(meta.songId, meta.difficulty, meta.laneCount);
  const rng = createRng(seed);
  const sourceKind = sourceKindOf(analysis);
  const lateStart = meta.songId.startsWith('spotify:') || sourceKind === 'grid-ketuk';
  const startLimit = lateStart ? SPOTIFY_START_SEC : START_SEC;
  const endLimit = Math.min(meta.durationSec, analysis.durationSec);
  const sectionStarts = analysis.sections.map((s) => s.t);

  const grid = buildGrid(
    analysis.beats,
    analysis.downbeats,
    profile.fillSubdivision ?? profile.subdivision,
    endLimit,
  );
  const chosen = selectNotes(analysis, profile, grid, { startLimit, endLimit, sourceKind, rng });

  const holds = holdDurations(
    chosen.map((c) => ({ t: c.t, dur: c.dur })),
    {
      beats: analysis.beats,
      gridTimes: grid.map((g) => g.t),
      sectionStarts,
      endLimit,
      holdMinBeats: profile.holdMinBeats,
      blockOtherLanes: profile.exclusiveHolds,
    },
  );
  const sizes = chordSizes(chosen, profile, meta.laneCount, analysis.downbeats, sectionStarts);
  const points: LanePoint[] = chosen.map((c, i) => {
    const dur = holds[i] as number;
    const contour = contourOf(c, profile);
    return {
      t: c.t,
      band: c.band,
      chordSize: sizes[i] as number,
      ...(contour ? { contour } : {}),
      ...(dur > 0 ? { holdEnd: c.t + dur } : {}),
    };
  });
  const lanes = mapLanes(points, {
    lanes: lanesAvailable(profile, meta.laneCount),
    jackGapSec: profile.jackGapSec,
    beats: analysis.beats,
    sectionStarts,
    pitchRange: pitchRanges(analysis),
    rng,
  });

  const notes: ScoredNote[] = [];
  chosen.forEach((c, i) => {
    (lanes[i] as number[]).forEach((lane, k) => {
      // Nada tambahan akor sedikit lebih rendah agar dibuang lebih dulu saat perbaikan.
      notes.push({
        t: c.t,
        lane,
        dur: k === 0 ? (holds[i] as number) : 0,
        score: c.score - k * 1e-3,
      });
    });
  });
  const sorted = sortNotes(notes);
  const trimmed = trimHoldsBeforeSameLane(sorted, analysis.beats, profile.holdMinBeats);
  const withHolds = sorted.map((n, i) => ({ ...n, dur: trimmed[i] as number }));

  const base: Omit<Chart, 'notes'> = {
    meta: {
      songId: meta.songId,
      title: meta.title,
      artist: meta.artist,
      durationSec: meta.durationSec,
      difficulty: meta.difficulty,
      laneCount: meta.laneCount,
      origin: analysis.origin,
      seed,
    },
    sections: analysis.sections.map((s) => ({ t: s.t, label: s.label })),
    beats: [...analysis.beats],
    downbeats: [...analysis.downbeats],
    energy: [...analysis.energy],
  };
  const repaired = capDensity(base, repair(base, withHolds), profile.density.max);
  const chart = toChart(base, repaired);
  const remaining = findViolations(chart);
  if (remaining.length > 0) {
    throw new AppError(
      'analisis-gagal',
      `Chart ${DIFFICULTY_NAME[meta.difficulty]} tidak bisa dibuat dari lagu ini. Coba tingkat lain atau siapkan ulang lagunya.`,
      { cause: remaining.map((v) => v.message) },
    );
  }
  return chart;
}
