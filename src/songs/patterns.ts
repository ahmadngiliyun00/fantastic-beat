import type { Instrument } from '../audio/synth/types';
import { STEPS_PER_BAR, parseDrumPattern, type PartWriter } from './sequencer';
import { chordPitches, parseChord } from './theory';

/** Satu entri per birama, diulang bila bagian lebih panjang. 'Am F' berarti dua akor setengah birama. */
export type Progression = readonly string[];

export interface ChordSlot {
  bar: number;
  step: number;
  len: number;
  symbol: string;
}

export function chordSlots(prog: Progression, bars: number): ChordSlot[] {
  const slots: ChordSlot[] = [];
  for (let bar = 0; bar < bars; bar++) {
    const symbols = (prog[bar % prog.length] as string).trim().split(/\s+/);
    const len = STEPS_PER_BAR / symbols.length;
    symbols.forEach((symbol, i) => slots.push({ bar, step: i * len, len, symbol }));
  }
  return slots;
}

export function chordAt(prog: Progression, bar: number, step: number): string {
  const symbols = (prog[bar % prog.length] as string).trim().split(/\s+/);
  const index = Math.min(symbols.length - 1, Math.floor((step * symbols.length) / STEPS_PER_BAR));
  return symbols[index] as string;
}

function rootMidi(symbol: string, octave: number): number {
  return parseChord(symbol).root + (octave + 1) * 12;
}

function inBars(bar: number, bars?: readonly number[]): boolean {
  return !bars || bars.includes(bar);
}

/** Akor ditahan sepanjang slotnya (pad). */
export function sustainedChords(
  w: PartWriter,
  prog: Progression,
  opts: { octave: number; velocity: number; bars?: readonly number[]; instrument?: Instrument },
): void {
  for (const slot of chordSlots(prog, w.bars)) {
    if (!inBars(slot.bar, opts.bars)) continue;
    w.note({
      bar: slot.bar,
      step: slot.step,
      len: slot.len,
      instrument: opts.instrument ?? 'pad',
      velocity: opts.velocity,
      pitches: chordPitches(slot.symbol, opts.octave),
    });
  }
}

/** Akor pendek mengikuti pola ritme 16 langkah. */
export function chordStabs(
  w: PartWriter,
  prog: Progression,
  rhythm: string,
  opts: { octave: number; velocity: number; len: number; bars?: readonly number[] },
): void {
  const hits = parseDrumPattern(rhythm);
  for (let bar = 0; bar < w.bars; bar++) {
    if (!inBars(bar, opts.bars)) continue;
    for (const hit of hits) {
      if (hit.step >= STEPS_PER_BAR) continue;
      w.note({
        bar,
        step: hit.step,
        len: opts.len,
        instrument: 'pad',
        velocity: opts.velocity * hit.velocity,
        pitches: chordPitches(chordAt(prog, bar, hit.step), opts.octave),
      });
    }
  }
}

interface RiffToken {
  step: number;
  len: number;
  offset: number | null;
  mark: string;
}

function parseRiff(text: string): { tokens: RiffToken[]; steps: number } {
  let step = 0;
  const tokens: RiffToken[] = [];
  for (const token of text.trim().split(/\s+/)) {
    const match = /^(-|-?\d+):(\d+)([!~]?)$/.exec(token);
    if (!match) throw new Error(`token riff tidak sah: ${token}`);
    const [, name = '-', lenText = '0', mark = ''] = match;
    const len = Number(lenText);
    tokens.push({ step, len, offset: name === '-' ? null : Number(name), mark });
    step += len;
  }
  if (step % STEPS_PER_BAR !== 0) throw new Error(`panjang riff harus kelipatan 16: "${text}"`);
  return { tokens, steps: step };
}

/**
 * Riff yang nadanya relatif terhadap root akor yang berbunyi di langkah itu, misalnya garis bass.
 * Token `0:2` = root selama 2 langkah, `12:2` = oktaf, `-:2` = jeda. Riff diulang tiap panjangnya.
 */
export function chordRiff(
  w: PartWriter,
  instrument: Instrument,
  prog: Progression,
  text: string,
  opts: { octave: number; velocity: number; bars?: readonly number[] },
): void {
  const riff = parseRiff(text);
  const riffBars = riff.steps / STEPS_PER_BAR;
  for (let bar = 0; bar < w.bars; bar++) {
    if (!inBars(bar, opts.bars)) continue;
    const offsetSteps = (bar % riffBars) * STEPS_PER_BAR;
    for (const t of riff.tokens) {
      if (t.offset === null || t.step < offsetSteps || t.step >= offsetSteps + STEPS_PER_BAR) {
        continue;
      }
      const step = t.step - offsetSteps;
      const root = rootMidi(chordAt(prog, bar, step), opts.octave);
      const mark = t.mark === '!' ? 1.2 : t.mark === '~' ? 0.7 : 1;
      w.note({
        bar,
        step,
        len: t.len,
        instrument,
        velocity: opts.velocity * mark,
        pitches: [root + t.offset],
      });
    }
  }
}

/** Arpeggio dari nada akor; `shape` berisi indeks nada akor yang diperluas dua oktaf. */
export function arpeggio(
  w: PartWriter,
  prog: Progression,
  opts: {
    octave: number;
    velocity: number;
    shape: readonly number[];
    /** Langkah per not: 1 = 1/16, 2 = 1/8. */
    rate?: number;
    bars?: readonly number[];
    instrument?: Instrument;
  },
): void {
  const rate = opts.rate ?? 1;
  let k = 0;
  for (let bar = 0; bar < w.bars; bar++) {
    if (!inBars(bar, opts.bars)) continue;
    for (let step = 0; step < STEPS_PER_BAR; step += rate) {
      const base = chordPitches(chordAt(prog, bar, step), opts.octave);
      const tones = [...base, ...base.map((p) => p + 12), ...base.map((p) => p + 24)];
      const pitch = tones[(opts.shape[k % opts.shape.length] as number) % tones.length] as number;
      k++;
      // Aksen di ketukan memberi denyut; not di antaranya lebih lembut.
      const accent = step % 4 === 0 ? 1 : step % 2 === 0 ? 0.8 : 0.65;
      w.note({
        bar,
        step,
        len: rate,
        instrument: opts.instrument ?? 'arp',
        velocity: opts.velocity * accent,
        pitches: [pitch],
      });
    }
  }
}

export type FillKind = 'ketukan' | 'setengah' | 'naik';

/** Isian drum di akhir bagian: 'ketukan' satu ketukan 1/16, 'setengah' dua ketukan, 'naik' satu birama. */
export function drumFill(
  w: PartWriter,
  bar: number,
  kind: FillKind,
  instrument: Instrument = 'snare',
): void {
  const from = kind === 'ketukan' ? 12 : kind === 'setengah' ? 8 : 0;
  for (let step = from; step < STEPS_PER_BAR; step++) {
    // Pada isian satu birama, paruh pertama 1/8 lalu 1/16 agar terasa makin cepat.
    if (kind === 'naik' && step < 8 && step % 2 === 1) continue;
    const progress = (step - from) / (STEPS_PER_BAR - from);
    w.note({ bar, step, len: 0, instrument, velocity: 0.45 + 0.5 * progress });
  }
}

export function crash(w: PartWriter, bar = 0, velocity = 0.9): void {
  w.note({ bar, step: 0, len: 0, instrument: 'crash', velocity });
}
