import type { EventLayer, MusicEvent, Section, SongAnalysis } from '../core/types';
import type { Instrument, SynthNote, ToneSettings } from '../audio/synth/types';
import { noteToMidi } from './theory';

// Galat di modul ini menandai kesalahan penulisan komposisi oleh pengembang dan tertangkap tes,
// jadi memakai Error biasa, bukan AppError untuk pemain.

export const BEATS_PER_BAR = 4;
export const STEPS_PER_BEAT = 4;
export const STEPS_PER_BAR = BEATS_PER_BAR * STEPS_PER_BEAT;
/** Ekor setelah birama terakhir agar reverb dan akor penutup habis dengan wajar. */
export const TAIL_SEC = 2.5;

/** Not dalam satuan ketukan, sebelum diubah ke detik. */
export interface BeatNote {
  beat: number;
  durBeats: number;
  instrument: Instrument;
  velocity: number;
  pitches: readonly number[];
}

export interface PartSpan {
  label: string;
  startBar: number;
  bars: number;
}

export interface Composition {
  bpm: number;
  totalBars: number;
  parts: PartSpan[];
  notes: BeatNote[];
  tone: ToneSettings;
}

export interface NoteInput {
  /** Birama relatif terhadap awal bagian. */
  bar: number;
  /** Langkah 1/16 di dalam birama, boleh melewati 16 untuk not yang dimulai di birama berikutnya. */
  step: number;
  /** Panjang dalam langkah 1/16. */
  len: number;
  instrument: Instrument;
  velocity: number;
  pitches?: readonly number[];
}

export interface PartWriter {
  readonly bars: number;
  note(input: NoteInput): void;
  /** Pola 16 langkah per birama (atau kelipatannya untuk pola beberapa birama), diulang. */
  drum(
    instrument: Instrument,
    pattern: string,
    opts?: { bars?: readonly number[]; velocity?: number },
  ): void;
  /**
   * Melodi berurutan, token dipisah spasi: `C5:4` (nada:langkah), `7:2` (semitone dari transpose),
   * `-:4` (jeda). Akhiran `!` untuk aksen dan `~` untuk lembut. Mengembalikan jumlah langkah.
   */
  melody(
    instrument: Instrument,
    text: string,
    opts?: { bar?: number; step?: number; velocity?: number; transpose?: number },
  ): number;
}

export interface SongWriter {
  part(
    label: string,
    bars: number,
    write: (w: PartWriter) => void,
    opts?: { level?: number },
  ): void;
}

const DRUM_VELOCITY: Readonly<Record<string, number>> = { X: 1, x: 0.8, o: 0.6, g: 0.35 };
const ACCENT = 1.2;
const SOFT = 0.7;
const DEFAULT_MELODY_VELOCITY = 0.8;

export function parseDrumPattern(pattern: string): Array<{ step: number; velocity: number }> {
  const clean = pattern.replace(/[\s|]/g, '');
  if (clean.length === 0 || clean.length % STEPS_PER_BAR !== 0) {
    throw new Error(`panjang pola drum harus kelipatan 16: "${pattern}"`);
  }
  const hits: Array<{ step: number; velocity: number }> = [];
  [...clean].forEach((ch, step) => {
    if (ch === '.') return;
    const velocity = DRUM_VELOCITY[ch];
    if (velocity === undefined) throw new Error(`simbol pola drum tidak dikenal: ${ch}`);
    hits.push({ step, velocity });
  });
  return hits;
}

function parsePitch(token: string, transpose: number): number {
  if (/^-?\d+$/.test(token)) return transpose + Number(token);
  return noteToMidi(token);
}

function numberedLabels(labels: readonly string[]): string[] {
  const totals = new Map<string, number>();
  for (const l of labels) totals.set(l, (totals.get(l) ?? 0) + 1);
  const seen = new Map<string, number>();
  return labels.map((l) => {
    if ((totals.get(l) ?? 0) < 2) return l;
    const n = (seen.get(l) ?? 0) + 1;
    seen.set(l, n);
    return `${l} ${n}`;
  });
}

export function compose(
  bpm: number,
  tone: ToneSettings,
  write: (song: SongWriter) => void,
): Composition {
  const notes: BeatNote[] = [];
  const spans: Array<{ label: string; startBar: number; bars: number }> = [];
  let cursorBar = 0;

  const song: SongWriter = {
    part(label, bars, fn, opts) {
      const startBar = cursorBar;
      const level = opts?.level ?? 1;
      const writer: PartWriter = {
        bars,
        note(input) {
          const absStep = input.bar * STEPS_PER_BAR + input.step;
          if (input.bar < 0 || absStep < 0 || absStep >= bars * STEPS_PER_BAR) {
            throw new Error(
              `not di luar bagian ${label}: birama ${input.bar} langkah ${input.step}`,
            );
          }
          notes.push({
            beat: startBar * BEATS_PER_BAR + absStep / STEPS_PER_BEAT,
            durBeats: input.len / STEPS_PER_BEAT,
            instrument: input.instrument,
            velocity: Math.min(1, Math.max(0, input.velocity * level)),
            pitches: input.pitches ?? [],
          });
        },
        drum(instrument, pattern, o) {
          const hits = parseDrumPattern(pattern);
          const patternBars = pattern.replace(/[\s|]/g, '').length / STEPS_PER_BAR;
          const scale = o?.velocity ?? 1;
          for (let bar = 0; bar < bars; bar++) {
            if (o?.bars && !o.bars.includes(bar)) continue;
            const offset = (bar % patternBars) * STEPS_PER_BAR;
            for (const hit of hits) {
              if (hit.step < offset || hit.step >= offset + STEPS_PER_BAR) continue;
              writer.note({
                bar,
                step: hit.step - offset,
                len: 0,
                instrument,
                velocity: hit.velocity * scale,
              });
            }
          }
        },
        melody(instrument, text, o) {
          let step = (o?.bar ?? 0) * STEPS_PER_BAR + (o?.step ?? 0);
          const start = step;
          const base = o?.velocity ?? DEFAULT_MELODY_VELOCITY;
          for (const token of text.trim().split(/\s+/)) {
            const match = /^([^:]+):(\d+(?:\.\d+)?)([!~]?)$/.exec(token);
            if (!match) throw new Error(`token melodi tidak sah: ${token}`);
            const [, name = '', lenText = '0', mark = ''] = match;
            const len = Number(lenText);
            if (name !== '-') {
              const velocity = mark === '!' ? base * ACCENT : mark === '~' ? base * SOFT : base;
              writer.note({
                bar: 0,
                step,
                len,
                instrument,
                velocity,
                pitches: [parsePitch(name, o?.transpose ?? 0)],
              });
            }
            step += len;
          }
          return step - start;
        },
      };
      fn(writer);
      spans.push({ label, startBar, bars });
      cursorBar += bars;
    },
  };

  write(song);
  const labels = numberedLabels(spans.map((s) => s.label));
  return {
    bpm,
    totalBars: cursorBar,
    parts: spans.map((s, i) => ({ ...s, label: labels[i] as string })),
    notes: notes.sort((a, b) => a.beat - b.beat),
    tone,
  };
}

function secPerBeat(song: Composition): number {
  return 60 / song.bpm;
}

// Pembulatan mikrodetik menjaga JSON analisis ringkas dan tetap deterministik.
function roundTime(sec: number): number {
  return Math.round(sec * 1e6) / 1e6;
}

export function songDurationSec(song: Composition): number {
  return song.totalBars * BEATS_PER_BAR * secPerBeat(song) + TAIL_SEC;
}

export function toSynthNotes(song: Composition): SynthNote[] {
  const spb = secPerBeat(song);
  return song.notes.map((n) => ({
    t: roundTime(n.beat * spb),
    dur: roundTime(n.durBeats * spb),
    instrument: n.instrument,
    velocity: n.velocity,
    pitches: n.pitches,
  }));
}

const LAYER: Readonly<Record<Instrument, EventLayer>> = {
  kick: 'kick',
  snare: 'snare',
  clap: 'snare',
  hat: 'hat',
  openhat: 'hat',
  crash: 'hat',
  bass: 'bass',
  pad: 'chord',
  lead: 'lead',
  arp: 'lead',
};

// 06 bagian 3: kick 0, snare 2, hat 3; lapisan bernada bass 0, chord 1, lead 2.
const BAND: Readonly<Record<EventLayer, 0 | 1 | 2 | 3>> = {
  kick: 0,
  snare: 2,
  hat: 3,
  bass: 0,
  chord: 1,
  lead: 2,
  onset: 2,
};

const LAYER_ORDER: readonly EventLayer[] = ['kick', 'snare', 'hat', 'bass', 'chord', 'lead'];
const PITCHED = new Set<EventLayer>(['bass', 'chord', 'lead']);

function toEvent(note: SynthNote): MusicEvent {
  const layer = LAYER[note.instrument];
  const event: MusicEvent = {
    t: note.t,
    dur: PITCHED.has(layer) ? note.dur : 0,
    layer,
    strength: note.velocity,
    band: BAND[layer],
  };
  const root = note.pitches[0];
  if (PITCHED.has(layer) && root !== undefined) event.pitch = root;
  return event;
}

function compareEvents(a: MusicEvent, b: MusicEvent): number {
  return (
    a.t - b.t ||
    LAYER_ORDER.indexOf(a.layer) - LAYER_ORDER.indexOf(b.layer) ||
    (a.pitch ?? 0) - (b.pitch ?? 0) ||
    b.strength - a.strength
  );
}

/** SongAnalysis dari peristiwa komposisi (06 bagian 3). */
export function buildSongAnalysis(song: Composition): SongAnalysis {
  const spb = secPerBeat(song);
  const beatCount = song.totalBars * BEATS_PER_BAR;
  const beats = Array.from({ length: beatCount }, (_, i) => roundTime(i * spb));
  const downbeats = beats.filter((_, i) => i % BEATS_PER_BAR === 0);
  const events = toSynthNotes(song).map(toEvent).sort(compareEvents);

  const sums = new Array<number>(beatCount).fill(0);
  for (const e of events) {
    const index = Math.floor(e.t / spb + 1e-6);
    if (index >= 0 && index < beatCount) sums[index] = (sums[index] as number) + e.strength;
  }
  const peak = Math.max(...sums, 0);
  const energy = sums.map((s) => (peak > 0 ? Math.round((s / peak) * 1e4) / 1e4 : 0));

  const sections: Section[] = song.parts.map((p) => ({
    t: roundTime(p.startBar * BEATS_PER_BAR * spb),
    label: p.label,
  }));

  return {
    version: 1,
    durationSec: roundTime(songDurationSec(song)),
    tempo: [{ t: 0, bpm: song.bpm }],
    beats,
    downbeats,
    beatsPerBar: BEATS_PER_BAR,
    sections,
    events,
    energy,
    origin: 'komposisi',
    generator: 'komposisi@1',
  };
}
