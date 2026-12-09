import type { Chart, ChartNote } from '../core/types';
import { lowerIndex } from '../core/time';
import { PROFILES, isDifficulty, maxChordNotes, isLaneCount } from './profiles';
import { beatIntervalAt, containsTime, TIME_EPS } from './quantize';
import { holdGapAt, holdMinSecAt } from './holds';

export type RuleCode =
  | 'V01'
  | 'V02'
  | 'V03'
  | 'V04'
  | 'V05'
  | 'V06'
  | 'V07'
  | 'V08'
  | 'V09'
  | 'V10'
  | 'V11'
  | 'V12'
  | 'V13'
  | 'V14';

/** Satu pelanggaran. notes berisi indeks nada yang terlibat, dipakai generator untuk perbaikan. */
export interface Violation {
  code: RuleCode;
  notes: number[];
  message: string;
}

// Lead-in lagu Spotify: tidak bisa dimulai dari waktu negatif (04-ARSITEKTUR bagian 4).
export const SPOTIFY_LEAD_IN_SEC = 3;
const DENSITY_TOLERANCE = 0.1;
const MAX_GAP_BARS = 4;

function sec(value: number): string {
  return value.toFixed(3).replace('.', ',');
}

function num(value: number, digits = 2): string {
  return value.toFixed(digits).replace('.', ',');
}

function noteLabel(n: ChartNote, index: number): string {
  return `nada ${index} (${sec(n.t)} s)`;
}

function isAscending(values: readonly number[], strict: boolean): boolean {
  for (let i = 1; i < values.length; i++) {
    const a = values[i - 1] as number;
    const b = values[i] as number;
    if (strict ? !(b > a) : !(b >= a)) return false;
  }
  return true;
}

/** Ketukan per birama dari jarak dua downbeat pertama di beats, default 4. */
function beatsPerBarOf(chart: Chart): number {
  const [d0, d1] = chart.downbeats;
  if (d0 === undefined || d1 === undefined) return 4;
  const count = lowerIndex(chart.beats, d1 + TIME_EPS) - lowerIndex(chart.beats, d0 + TIME_EPS);
  return count > 0 ? count : 4;
}

/** Waktu tekan unik (akor dihitung satu), urut naik. notes harus urut menurut t. */
export function pressTimes(notes: readonly ChartNote[]): number[] {
  const times: number[] = [];
  for (const n of notes) {
    const last = times[times.length - 1];
    if (last === undefined || n.t - last >= TIME_EPS) times.push(n.t);
  }
  return times;
}

/**
 * Kepadatan rentang aktif (06 bagian 5.1): jumlah waktu tekan dibagi panjang rentang dari nada
 * pertama sampai terakhir, dikurangi jeda tanpa nada yang lebih panjang dari 4 birama.
 */
export function measureDensity(chart: Chart): number {
  const times = pressTimes(chart.notes);
  if (times.length < 2) return 0;
  const barBeats = beatsPerBarOf(chart);
  let span = 0;
  for (let i = 1; i < times.length; i++) {
    const prev = times[i - 1] as number;
    const gap = (times[i] as number) - prev;
    const maxGap = MAX_GAP_BARS * barBeats * beatIntervalAt(chart.beats, prev);
    if (gap <= maxGap + 1e-9) span += gap;
  }
  return span > 0 ? times.length / span : 0;
}

function checkStructure(chart: Chart, out: Violation[]): void {
  const push = (message: string) => out.push({ code: 'V13', notes: [], message: `V13 ${message}` });
  if (!isAscending(chart.beats, true)) push('beats tidak urut naik');
  if (!isAscending(chart.downbeats, true)) push('downbeats tidak urut naik');
  if (
    !isAscending(
      chart.sections.map((s) => s.t),
      true,
    )
  )
    push('sections tidak urut naik');
  const stray = chart.downbeats.find((d) => !containsTime(chart.beats, d));
  if (stray !== undefined) push(`downbeat ${sec(stray)} s tidak ada di beats`);
  if (chart.energy.length !== chart.beats.length) {
    push(`panjang energy ${chart.energy.length}, seharusnya ${chart.beats.length}`);
  }
  const badEnergy = chart.energy.findIndex((e) => !(e >= 0 && e <= 1));
  if (badEnergy >= 0) push(`energy[${badEnergy}] di luar 0 sampai 1`);
}

function checkFinite(chart: Chart, out: Violation[]): boolean {
  const push = (message: string) => out.push({ code: 'V14', notes: [], message: `V14 ${message}` });
  const { meta } = chart;
  let ok = true;
  if (!isLaneCount(meta.laneCount)) {
    push(`laneCount ${String(meta.laneCount)} harus 4 atau 5`);
    ok = false;
  }
  if (!isDifficulty(meta.difficulty)) {
    push(`difficulty "${String(meta.difficulty)}" tidak dikenal`);
    ok = false;
  }
  if (!Number.isFinite(meta.durationSec)) {
    push('durationSec tidak berhingga');
    ok = false;
  }
  chart.notes.forEach((n, i) => {
    if (![n.t, n.lane, n.dur].every(Number.isFinite)) {
      out.push({ code: 'V14', notes: [i], message: `V14 nada ${i}: angka tidak berhingga` });
      ok = false;
    }
  });
  const lists: Array<[string, readonly number[]]> = [
    ['beats', chart.beats],
    ['downbeats', chart.downbeats],
    ['energy', chart.energy],
    ['sections', chart.sections.map((s) => s.t)],
  ];
  for (const [name, values] of lists) {
    if (!values.every(Number.isFinite)) {
      push(`${name} berisi angka tidak berhingga`);
      ok = false;
    }
  }
  return ok;
}

/** Semua pelanggaran aturan main (06-PIPELINE-BEATMAP bagian 7) dalam bentuk terstruktur. */
export function findViolations(chart: Chart): Violation[] {
  const out: Violation[] = [];
  const finiteViolations: Violation[] = [];
  const finite = checkFinite(chart, finiteViolations);
  const notes = chart.notes;
  const { meta } = chart;
  const profile = isDifficulty(meta.difficulty) ? PROFILES[meta.difficulty] : undefined;
  const noteMsg = (code: RuleCode, indices: number[], index: number, text: string) =>
    out.push({
      code,
      notes: indices,
      message: `${code} ${noteLabel(notes[index] as ChartNote, index)}: ${text}`,
    });

  // V01
  notes.forEach((n, i) => {
    if (n.id !== i) noteMsg('V01', [i], i, `id ${n.id}, seharusnya ${i}`);
    const prev = notes[i - 1];
    if (prev && (n.t < prev.t || (n.t === prev.t && n.lane < prev.lane))) {
      noteMsg('V01', [i - 1, i], i, 'tidak urut menurut t lalu lane');
    }
  });

  // V02 dan V03
  const laneLimit = Number.isFinite(meta.laneCount) ? meta.laneCount : 0;
  const levelLimit = profile?.maxLanes ?? laneLimit;
  const earliest = meta.songId.startsWith('spotify:') ? SPOTIFY_LEAD_IN_SEC : 0;
  notes.forEach((n, i) => {
    if (!Number.isInteger(n.lane) || n.lane < 0 || n.lane >= laneLimit) {
      noteMsg('V02', [i], i, `lajur ${n.lane} di luar 0 sampai ${laneLimit - 1}`);
    } else if (n.lane >= levelLimit) {
      noteMsg('V02', [i], i, `lajur ${n.lane} melewati batas tingkat ${levelLimit - 1}`);
    }
    if (n.t < earliest - 1e-9) {
      noteMsg('V03', [i], i, `mulai sebelum ${sec(earliest)} s`);
    }
    if (n.t + n.dur > meta.durationSec + 1e-9) {
      noteMsg('V03', [i], i, `berakhir setelah durasi lagu ${sec(meta.durationSec)} s`);
    }
  });

  // V04 dan V09: per lajur
  const lastInLane = new Map<number, number>();
  notes.forEach((n, i) => {
    const prevIndex = lastInLane.get(n.lane);
    if (prevIndex !== undefined) {
      const gap = n.t - (notes[prevIndex] as ChartNote).t;
      if (gap < TIME_EPS) {
        noteMsg('V04', [prevIndex, i], i, `bertumpuk dengan nada ${prevIndex} di lajur ${n.lane}`);
      } else if (profile && gap < profile.jackGapSec - TIME_EPS) {
        noteMsg(
          'V09',
          [prevIndex, i],
          i,
          `jarak ${sec(gap)} s ke nada sebelumnya di lajur ${n.lane}, minimal ${sec(profile.jackGapSec)} s`,
        );
      }
    }
    lastInLane.set(n.lane, i);
  });

  if (profile && finite) {
    checkHolds(chart, profile.holdMinBeats, profile.exclusiveHolds, noteMsg);
    checkPresses(chart, profile, noteMsg, out);
  }

  checkStructure(chart, out);
  out.push(...finiteViolations);
  return out;
}

type NoteMsg = (code: RuleCode, indices: number[], index: number, text: string) => void;

function checkHolds(
  chart: Chart,
  holdMinBeats: number,
  exclusive: boolean,
  noteMsg: NoteMsg,
): void {
  const { notes, beats } = chart;
  const sectionTimes = chart.sections.map((s) => s.t);
  notes.forEach((n, i) => {
    if (n.dur === 0) return;
    const end = n.t + n.dur;
    const minSec = holdMinSecAt(beats, n.t, holdMinBeats);
    if (n.dur < minSec - TIME_EPS) {
      noteMsg('V05', [i], i, `hold ${sec(n.dur)} s, minimal ${sec(minSec)} s`);
    }
    if (sectionTimes.some((s) => s > n.t + TIME_EPS && s < end - TIME_EPS)) {
      noteMsg('V12', [i], i, 'ujung hold melewati awal bagian');
    }
    for (let j = i + 1; j < notes.length; j++) {
      const other = notes[j] as ChartNote;
      if (other.t > end + 1) break;
      if (other.lane === n.lane) {
        const gap = holdGapAt(beats, other.t);
        if (other.t < end + gap - TIME_EPS) {
          noteMsg('V06', [i, j], j, `terlalu dekat dengan ujung hold nada ${i} di lajur ${n.lane}`);
        }
        break;
      }
    }
    if (!exclusive) return;
    for (let j = i + 1; j < notes.length; j++) {
      const other = notes[j] as ChartNote;
      if (other.t > end + TIME_EPS) break;
      if (other.lane !== n.lane && other.t > n.t + TIME_EPS) {
        noteMsg('V07', [i, j], j, `muncul selama hold nada ${i}`);
      }
    }
  });
}

function checkPresses(
  chart: Chart,
  profile: (typeof PROFILES)[keyof typeof PROFILES],
  noteMsg: NoteMsg,
  out: Violation[],
): void {
  const { notes, meta } = chart;
  const maxNotes = maxChordNotes(profile, meta.laneCount);
  let groupStart = 0;
  let prevGroup: number[] | null = null;
  for (let i = 0; i <= notes.length; i++) {
    const n = notes[i];
    const start = notes[groupStart] as ChartNote | undefined;
    if (n && start && n.t - start.t < TIME_EPS) continue;
    if (start) {
      const group = Array.from({ length: i - groupStart }, (_, k) => groupStart + k);
      if (group.length > maxNotes) {
        noteMsg('V10', group, groupStart, `${group.length} nada sekaligus, maksimal ${maxNotes}`);
      }
      if (prevGroup) {
        const prevT = (notes[prevGroup[0] as number] as ChartNote).t;
        const gap = start.t - prevT;
        if (gap < profile.minGapSec - TIME_EPS) {
          noteMsg(
            'V08',
            [...prevGroup, ...group],
            groupStart,
            `jarak ${sec(gap)} s ke waktu tekan sebelumnya, minimal ${sec(profile.minGapSec)} s`,
          );
        }
      }
      prevGroup = group;
    }
    groupStart = i;
  }

  const density = measureDensity(chart);
  const { min, max } = profile.density;
  if (density < min * (1 - DENSITY_TOLERANCE) || density > max * (1 + DENSITY_TOLERANCE)) {
    out.push({
      code: 'V11',
      notes: [],
      message: `V11 kepadatan ${num(density)} nada per detik di luar target ${num(min)} sampai ${num(max)} (toleransi 10%)`,
    });
  }
}

/** Daftar pesan pelanggaran. Kosong berarti chart sah. */
export function validateChart(chart: Chart): string[] {
  return findViolations(chart).map((v) => v.message);
}
