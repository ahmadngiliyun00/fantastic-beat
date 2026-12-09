import { AppError } from '../core/errors';
import { createRng } from '../core/rng';
import type { EventLayer, MusicEvent, Section, SongAnalysis } from '../core/types';

export interface GridInput {
  durationSec: number;
  bpm: number;
  firstBeatSec: number;
  beatsPerBar: number;
  seed: number;
}

export const GRID_GENERATOR = 'grid-ketuk@1';

const MIN_BPM = 30;
const MAX_BPM = 300;
const BARS_PER_SECTION = 8;
const PATTERN_BARS = 2;
const SUBDIVISION = 4;
// Tanpa audio tidak ada informasi energi; nilai tengah 0,6 diberi variasi kecil per bagian.
const BASE_ENERGY = 0.6;
const VARIATION = 0.1;

interface Hit {
  layer: EventLayer;
  band: 0 | 1 | 2 | 3;
  strength: number;
}

/** Pola metrik sintetis untuk posisi seperenambelas q di ketukan ke-beatInBar (06 bagian 8.4). */
function hitAt(beatInBar: number, q: number, beatsPerBar: number): Hit {
  if (q === 2) return { layer: 'hat', band: 3, strength: 0.5 };
  if (q !== 0) return { layer: 'hat', band: 3, strength: 0.3 };
  if (beatInBar === 0) return { layer: 'kick', band: 0, strength: 1 };
  if (beatsPerBar === 4) {
    return beatInBar === 2
      ? { layer: 'kick', band: 0, strength: 0.8 }
      : { layer: 'snare', band: 2, strength: 0.8 };
  }
  return { layer: 'snare', band: 2, strength: 0.7 };
}

function mod(a: number, n: number): number {
  return ((a % n) + n) % n;
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function invalid(message: string): AppError {
  return new AppError('analisis-gagal', message);
}

function checkInput(input: GridInput): void {
  const { durationSec, bpm, firstBeatSec, beatsPerBar, seed } = input;
  if (!Number.isFinite(durationSec) || durationSec <= 0) {
    throw invalid('Durasi lagu tidak sah, jadi grid ketukan tidak bisa dibuat.');
  }
  if (!Number.isFinite(bpm) || bpm < MIN_BPM || bpm > MAX_BPM) {
    throw invalid(`Tempo harus di antara ${MIN_BPM} dan ${MAX_BPM} BPM. Coba ketuk ulang.`);
  }
  if (!Number.isFinite(firstBeatSec)) {
    throw invalid('Posisi ketukan pertama tidak sah. Coba ketuk ulang.');
  }
  if (!Number.isInteger(beatsPerBar) || beatsPerBar < 1 || beatsPerBar > 16) {
    throw invalid('Jumlah ketukan per birama harus bilangan bulat 1 sampai 16.');
  }
  if (!Number.isFinite(seed)) throw invalid('Benih grid tidak sah.');
}

/**
 * Analisis grid ketukan untuk lagu Spotify (06-PIPELINE-BEATMAP bagian 8.4). Isinya pola metrik
 * sintetis, bukan isi lagu, karena audio Spotify tidak boleh dianalisis.
 */
export function analysisFromGrid(input: GridInput): SongAnalysis {
  checkInput(input);
  const { durationSec, bpm, firstBeatSec, beatsPerBar } = input;
  const period = 60 / bpm;
  const kStart = Math.ceil(-firstBeatSec / period - 1e-9);
  const kEnd = Math.ceil((durationSec - firstBeatSec) / period - 1e-9) - 1;
  // Ketukan pertama pemain (k = 0) adalah hitungan satu, jadi downbeat di k kelipatan beatsPerBar.
  const kFirstDownbeat = kStart + mod(-kStart, beatsPerBar);
  const beatsPerSection = BARS_PER_SECTION * beatsPerBar;
  const sectionOf = (k: number) => Math.max(0, Math.floor((k - kFirstDownbeat) / beatsPerSection));

  const rng = createRng(input.seed);
  const patternSize = PATTERN_BARS * beatsPerBar * SUBDIVISION;
  const lastSection = sectionOf(kEnd);
  const patterns: number[][] = [];
  const sectionEnergy: number[] = [];
  for (let s = 0; s <= lastSection; s++) {
    sectionEnergy.push(clamp01(BASE_ENERGY + (rng.next() * 2 - 1) * VARIATION));
    patterns.push(Array.from({ length: patternSize }, () => (rng.next() * 2 - 1) * VARIATION));
  }

  const beats: number[] = [];
  const downbeats: number[] = [];
  const energy: number[] = [];
  const events: MusicEvent[] = [];
  const sections: Section[] = [{ t: 0, label: 'Bagian 1' }];
  const lastDownbeatOfSection = new Map<number, number>();

  for (let k = kStart; k <= kEnd; k++) {
    const t = firstBeatSec + k * period;
    if (t < 0 || t >= durationSec) continue;
    const section = sectionOf(k);
    const beatInBar = mod(k, beatsPerBar);
    beats.push(t);
    energy.push(sectionEnergy[section] as number);
    if (beatInBar === 0) {
      downbeats.push(t);
      if (k > kFirstDownbeat && mod(k - kFirstDownbeat, beatsPerSection) === 0) {
        sections.push({ t, label: `Bagian ${section + 1}` });
      }
      lastDownbeatOfSection.set(section, t);
    }
    const pattern = patterns[section] as number[];
    const slotBase = mod(k - kFirstDownbeat, PATTERN_BARS * beatsPerBar) * SUBDIVISION;
    for (let q = 0; q < SUBDIVISION; q++) {
      const tq = t + (q * period) / SUBDIVISION;
      if (tq >= durationSec) break;
      const hit = hitAt(beatInBar, q, beatsPerBar);
      const strength = clamp01(hit.strength + (pattern[slotBase + q] as number));
      events.push({ t: tq, dur: 0, layer: hit.layer, strength, band: hit.band });
    }
  }

  // Awal birama terakhir tiap bagian mendapat calon hold 2 ketukan.
  for (const t of lastDownbeatOfSection.values()) {
    events.push({ t, dur: 2 * period, layer: 'onset', strength: 0.9, band: 1 });
  }
  events.sort((a, b) => a.t - b.t || (a.band ?? 0) - (b.band ?? 0));

  return {
    version: 1,
    durationSec,
    tempo: [{ t: 0, bpm }],
    beats,
    downbeats,
    beatsPerBar,
    sections,
    events,
    energy,
    origin: 'grid-ketuk',
    generator: GRID_GENERATOR,
  };
}
