// Galat di modul ini adalah galat penulisan komposisi oleh pengembang, bukan galat pemain,
// jadi memakai Error biasa dan tertangkap oleh tes.

const PITCH_CLASS: Readonly<Record<string, number>> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

const QUALITIES: Readonly<Record<string, readonly number[]>> = {
  '': [0, 4, 7],
  m: [0, 3, 7],
  '5': [0, 7],
  '7': [0, 4, 7, 10],
  m7: [0, 3, 7, 10],
  maj7: [0, 4, 7, 11],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
  add9: [0, 4, 7, 14],
  m9: [0, 3, 7, 10, 14],
  dim: [0, 3, 6],
};

export interface ChordSpec {
  /** Kelas nada 0 sampai 11, C = 0. */
  root: number;
  intervals: number[];
}

function pitchClass(letter: string, accidental: string): number {
  const base = PITCH_CLASS[letter];
  if (base === undefined) throw new Error(`nama nada tidak dikenal: ${letter}`);
  const shift = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0;
  return (base + shift + 12) % 12;
}

/** 'C4' = 60, 'A4' = 69. Mendukung # dan b. */
export function noteToMidi(name: string): number {
  const match = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!match) throw new Error(`nada tidak sah: ${name}`);
  const [, letter = '', accidental = '', octave = '0'] = match;
  const base = PITCH_CLASS[letter] as number;
  const shift = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0;
  return base + shift + (Number(octave) + 1) * 12;
}

export function parseChord(symbol: string): ChordSpec {
  const match = /^([A-G])([#b]?)(.*)$/.exec(symbol);
  if (!match) throw new Error(`akor tidak sah: ${symbol}`);
  const [, letter = '', accidental = '', quality = ''] = match;
  const intervals = QUALITIES[quality];
  if (!intervals) throw new Error(`jenis akor tidak dikenal: ${symbol}`);
  return { root: pitchClass(letter, accidental), intervals: [...intervals] };
}

/** Nada akor dengan root di oktaf tertentu (oktaf 4 berisi C4 = 60). Root selalu di depan. */
export function chordPitches(symbol: string, octave: number): number[] {
  const chord = parseChord(symbol);
  const root = chord.root + (octave + 1) * 12;
  return chord.intervals.map((i) => root + i);
}
