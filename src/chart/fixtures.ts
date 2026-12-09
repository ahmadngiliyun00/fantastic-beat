import type { MusicEvent, Section, SongAnalysis } from '../core/types';
import { createRng } from '../core/rng';

// Berkas ini hanya dipakai tes. Ia tidak diimpor kode aplikasi, jadi tidak ikut bundel.

export interface FixtureOptions {
  bpm?: number;
  bars?: number;
  /** Waktu ketukan pertama, detik. */
  offsetSec?: number;
}

const BASS_SHAPES: readonly (readonly number[])[] = [
  [40, 40, 43, 45, 47, 45, 43, 40],
  [45, 45, 48, 50, 52, 50, 48, 45],
  [38, 38, 41, 43, 45, 43, 41, 38],
  [43, 43, 47, 50, 55, 50, 47, 43],
];
const LEAD_ARPEGGIO: readonly number[] = [0, 4, 7, 12, 7, 4, 0, -5];
const SECTION_ENERGY: readonly number[] = [0.4, 0.7, 0.9, 0.6];

/**
 * Analisis lagu komposisi sintetis 4/4: kick, snare, hat 1/8, bass 1/8 berpitch, lead 1/16.
 * Peristiwanya cukup padat untuk semua tingkat, seperti syarat komposisi di 06 bagian 3.
 */
export function makeCompositionAnalysis(opts: FixtureOptions = {}): SongAnalysis {
  const bpm = opts.bpm ?? 120;
  const bars = opts.bars ?? 32;
  const offset = opts.offsetSec ?? 0.5;
  const beatSec = 60 / bpm;
  const totalBeats = bars * 4;
  const rng = createRng(1234);

  const beats: number[] = [];
  const downbeats: number[] = [];
  const energy: number[] = [];
  const events: MusicEvent[] = [];
  const sections: Section[] = [{ t: 0, label: 'Bagian 1' }];

  for (let k = 0; k < totalBeats; k++) {
    const t = offset + k * beatSec;
    const bar = Math.floor(k / 4);
    const pos = k % 4;
    const section = Math.floor(bar / 8);
    beats.push(t);
    if (pos === 0) downbeats.push(t);
    if (pos === 0 && bar > 0 && bar % 8 === 0) {
      sections.push({ t, label: `Bagian ${section + 1}` });
    }
    energy.push(SECTION_ENERGY[section % SECTION_ENERGY.length] as number);

    if (pos === 0 || pos === 2) {
      events.push({ t, dur: 0, layer: 'kick', strength: pos === 0 ? 1 : 0.85, band: 0 });
    } else {
      events.push({ t, dur: 0, layer: 'snare', strength: 0.9, band: 2 });
    }
    const shape = BASS_SHAPES[bar % BASS_SHAPES.length] as readonly number[];
    for (let half = 0; half < 2; half++) {
      const th = t + (half * beatSec) / 2;
      events.push({ t: th, dur: 0, layer: 'hat', strength: half === 0 ? 0.4 : 0.3, band: 3 });
      const pitch = shape[pos * 2 + half] as number;
      const longNote = pos === 0 && half === 0;
      events.push({
        t: th,
        dur: longNote ? beatSec * 1.8 : beatSec * 0.45,
        layer: 'bass',
        strength: half === 0 ? 0.9 : 0.7,
        pitch,
        band: 0,
      });
    }
    for (let q = 0; q < 4; q++) {
      const tq = t + (q * beatSec) / 4;
      const step = LEAD_ARPEGGIO[(k * 4 + q) % LEAD_ARPEGGIO.length] as number;
      events.push({
        t: tq,
        dur: beatSec * 0.2,
        layer: 'lead',
        strength: 0.5 + 0.5 * rng.next(),
        pitch: 64 + step,
        band: 2,
      });
    }
  }
  events.sort((a, b) => a.t - b.t);

  return {
    version: 1,
    durationSec: offset + totalBeats * beatSec + 1,
    tempo: [{ t: 0, bpm }],
    beats,
    downbeats,
    beatsPerBar: 4,
    sections,
    events,
    energy,
    origin: 'komposisi',
    generator: 'komposisi@1',
  };
}

/** Analisis dengan satu lapisan bass saja, untuk menguji arah lajur. */
export function makeBassOnlyAnalysis(pitches: readonly number[], bpm = 120): SongAnalysis {
  const beatSec = 60 / bpm;
  const stepSec = beatSec / 2;
  const offset = 1;
  const totalBeats = Math.ceil(pitches.length / 2) + 4;
  const beats = Array.from({ length: totalBeats }, (_, k) => offset + k * beatSec);
  const events: MusicEvent[] = pitches.map((pitch, i) => ({
    t: offset + i * stepSec,
    dur: 0,
    layer: 'bass',
    strength: 0.9,
    pitch,
    band: 0,
  }));
  return {
    version: 1,
    durationSec: offset + totalBeats * beatSec + 1,
    tempo: [{ t: 0, bpm }],
    beats,
    downbeats: beats.filter((_, k) => k % 4 === 0),
    beatsPerBar: 4,
    sections: [{ t: 0, label: 'Bagian 1' }],
    events,
    energy: beats.map(() => 0.9),
    origin: 'komposisi',
    generator: 'komposisi@1',
  };
}
