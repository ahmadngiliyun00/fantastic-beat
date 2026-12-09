import type { MusicEvent } from '../../core/types';
import type { BassNote } from './yin';

export interface EventInput {
  fps: number;
  /** Koreksi lag yang ditambahkan ke waktu tengah bingkai (detik). */
  lagSec: number;
  /** Periode ketukan (detik), untuk batas durasi 4 ketukan dan ambang 1/4 ketukan. */
  periodSec: number;
  /** Indeks bingkai onset per pita, urut naik. */
  onsets: number[][];
  /** Kekuatan onset ternormalisasi O_b per pita per bingkai. */
  strength: Float32Array[];
  /** Amplitudo pita per bingkai, untuk durasi peristiwa. */
  energy: Float32Array[];
  /** Kerataan spektrum pita rendah-tengah dan tengah per bingkai. */
  flatness: Float32Array;
  bassNotes: BassNote[];
}

type Band = 0 | 1 | 2 | 3;

interface BandOnset {
  band: Band;
  frame: number;
  strength: number;
}

/** Onset antarpita dalam jarak ini dianggap satu bunyi. */
const GROUP_SEC = 0.025;
/** Onset pita penuh: keempat pita hadir dan masing-masing minimal sekuat ini. */
const FULL_BAND_MIN_STRENGTH = 0.3;
/** Di atas kerataan ini onset pita rendah-tengah atau tengah dianggap berisik (snare). */
const NOISY_FLATNESS = 0.5;
/** Bingkai sesudah onset yang ikut diperiksa kerataannya, karena bingkai onset masih bercampur. */
const FLATNESS_LOOKAHEAD = 2;
/** Onset pita rendah sedekat ini dengan awal nada bass adalah petikan nada itu, bukan kick. */
const BASS_MATCH_SEC = 0.05;
/**
 * Onset yang lebih lemah dari 25 persen onset terkuat di kelompoknya dianggap bocoran bunyi
 * itu ke pita tetangga (misalnya derau hi-hat di pita tengah), bukan bunyi tersendiri.
 */
const SPILL_RATIO = 0.25;
const DECAY_RATIO = 0.5;
const MAX_DUR_BEATS = 4;
const MIN_DUR_BEATS = 0.25;

/**
 * Menggolongkan onset per pita menjadi lapisan peristiwa. Pita bukan pengenal instrumen
 * (06 bagian 4.2), jadi aturan ini hanya kecenderungan: pita rendah tanpa nada stabil
 * menjadi kick, pita rendah-tengah dan tengah yang berisik menjadi snare, pita tinggi
 * menjadi hat, onset kuat di semua pita menjadi onset, sisanya onset berpita.
 */
export function buildEvents(input: EventInput): MusicEvent[] {
  const events: MusicEvent[] = [];
  const timeOf = (frame: number): number => Math.max(0, frame / input.fps + input.lagSec);

  for (const note of input.bassNotes) {
    events.push({
      t: note.t,
      dur: note.dur,
      layer: 'bass',
      strength: clampStrength(note.strength),
      pitch: note.pitch,
      band: 0,
    });
  }

  for (const rawGroup of groupOnsets(input)) {
    const group = withoutSpill(rawGroup);
    const byBand = new Map<Band, BandOnset>();
    for (const o of group) byBand.set(o.band, o);
    const low = byBand.get(0);
    const mids = [byBand.get(1), byBand.get(2)].filter((o): o is BandOnset => o !== undefined);
    const noisy = mids.some((o) => flatnessAt(input, o.frame) >= NOISY_FLATNESS);

    // Hantaman bernada di semua pita (misalnya akor penuh) menjadi satu onset.
    if (!noisy && byBand.size === 4 && group.every((o) => o.strength >= FULL_BAND_MIN_STRENGTH)) {
      const strongest = maxBy(group, (o) => o.strength);
      const first = Math.min(...group.map((o) => o.frame));
      events.push({
        t: timeOf(first),
        dur: duration(input, strongest.band, first),
        layer: 'onset',
        strength: clampStrength(strongest.strength),
        band: strongest.band,
      });
      continue;
    }

    const strongestMid = mids.length > 0 ? maxBy(mids, (o) => o.strength) : null;
    // Derau snare juga mengisi pita rendah; kick hanya bila pita rendah yang dominan.
    const lowIsKick =
      low !== undefined &&
      !isBassPluck(input, timeOf(low.frame)) &&
      !(noisy && strongestMid !== null && strongestMid.strength > low.strength);
    if (low && lowIsKick) {
      events.push({
        t: timeOf(low.frame),
        dur: 0,
        layer: 'kick',
        strength: clampStrength(low.strength),
        band: 0,
      });
    }
    // Onset tengah yang bernada di samping onset pita rendah adalah bagian kick atau nada bass.
    if (strongestMid && (noisy || !low)) {
      const first = Math.min(...mids.map((o) => o.frame));
      events.push({
        t: timeOf(first),
        dur: noisy ? 0 : duration(input, strongestMid.band, strongestMid.frame),
        layer: noisy ? 'snare' : 'onset',
        strength: clampStrength(strongestMid.strength),
        band: strongestMid.band,
      });
    }
    const high = byBand.get(3);
    if (high) {
      events.push({
        t: timeOf(high.frame),
        dur: 0,
        layer: 'hat',
        strength: clampStrength(high.strength),
        band: 3,
      });
    }
  }

  return events.sort((a, b) => a.t - b.t || layerOrder(a) - layerOrder(b));
}

const LAYER_ORDER: Record<MusicEvent['layer'], number> = {
  kick: 0,
  bass: 1,
  snare: 2,
  onset: 3,
  hat: 4,
  lead: 5,
  chord: 6,
};

function layerOrder(e: MusicEvent): number {
  return LAYER_ORDER[e.layer];
}

/** Mengelompokkan onset semua pita yang berjarak paling lama 25 ms dari onset pertama kelompok. */
function groupOnsets(input: EventInput): BandOnset[][] {
  const all: BandOnset[] = [];
  input.onsets.forEach((frames, band) => {
    for (const frame of frames) {
      all.push({ band: band as Band, frame, strength: input.strength[band]?.[frame] ?? 0 });
    }
  });
  all.sort((a, b) => a.frame - b.frame || a.band - b.band);

  const maxGap = Math.round(GROUP_SEC * input.fps);
  const groups: BandOnset[][] = [];
  let current: BandOnset[] = [];
  for (const onset of all) {
    const first = current[0];
    const sameBand = current.some((o) => o.band === onset.band);
    if (first && (onset.frame - first.frame > maxGap || sameBand)) {
      groups.push(current);
      current = [];
    }
    current.push(onset);
  }
  if (current.length > 0) groups.push(current);
  return groups;
}

function withoutSpill(group: readonly BandOnset[]): BandOnset[] {
  const strongest = Math.max(...group.map((o) => o.strength));
  return group.filter((o) => o.strength >= SPILL_RATIO * strongest);
}

function isBassPluck(input: EventInput, t: number): boolean {
  return input.bassNotes.some((note) => Math.abs(note.t - t) <= BASS_MATCH_SEC);
}

function flatnessAt(input: EventInput, frame: number): number {
  let max = 0;
  const to = Math.min(input.flatness.length - 1, frame + FLATNESS_LOOKAHEAD);
  for (let f = frame; f <= to; f++) max = Math.max(max, input.flatness[f] as number);
  return max;
}

/**
 * Energi pita diikuti sejak onset sampai turun di bawah 50 persen puncaknya atau sampai onset
 * berikutnya di pita itu, maksimal 4 ketukan. Di bawah 1/4 ketukan ditulis 0 (perkusif).
 */
function duration(input: EventInput, band: Band, frame: number): number {
  const energy = input.energy[band];
  if (!energy) return 0;
  const nextOnset = input.onsets[band]?.find((f) => f > frame) ?? energy.length;
  const limit = Math.min(
    nextOnset,
    energy.length,
    frame + Math.round(MAX_DUR_BEATS * input.periodSec * input.fps),
  );
  let peak = energy[frame] as number;
  let end = frame + 1;
  for (; end < limit; end++) {
    const value = energy[end] as number;
    if (value < DECAY_RATIO * peak) break;
    peak = Math.max(peak, value);
  }
  const dur = (end - frame) / input.fps;
  return dur < MIN_DUR_BEATS * input.periodSec ? 0 : dur;
}

/**
 * Dipotong ke 0 sampai 1 dan dibulatkan 3 desimal: kekuatan berasal dari Float32Array,
 * dan pembulatan menghapus ekor presisi tunggal yang hanya membesarkan JSON tersimpan.
 */
function clampStrength(value: number): number {
  return Math.round(Math.min(1, Math.max(0, value)) * 1000) / 1000;
}

function maxBy<T>(items: readonly T[], score: (item: T) => number): T {
  let best = items[0] as T;
  for (const item of items) if (score(item) > score(best)) best = item;
  return best;
}
