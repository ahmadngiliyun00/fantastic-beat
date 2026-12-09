import { describe, expect, it } from 'vitest';
import { chordPitches, noteToMidi, parseChord } from './theory';

describe('teori musik', () => {
  it('nama nada ke nomor MIDI', () => {
    expect(noteToMidi('C4')).toBe(60);
    expect(noteToMidi('A4')).toBe(69);
    expect(noteToMidi('F#2')).toBe(42);
    expect(noteToMidi('Bb1')).toBe(34);
    expect(noteToMidi('E-1')).toBe(4);
    expect(() => noteToMidi('H2')).toThrow();
  });

  it('simbol akor ke root dan interval', () => {
    expect(parseChord('Am')).toEqual({ root: 9, intervals: [0, 3, 7] });
    expect(parseChord('F')).toEqual({ root: 5, intervals: [0, 4, 7] });
    expect(parseChord('Eb')).toEqual({ root: 3, intervals: [0, 4, 7] });
    expect(parseChord('F#m7')).toEqual({ root: 6, intervals: [0, 3, 7, 10] });
    expect(parseChord('Cmaj7').intervals).toEqual([0, 4, 7, 11]);
    expect(parseChord('Dsus4').intervals).toEqual([0, 5, 7]);
    expect(() => parseChord('Xm')).toThrow();
    expect(() => parseChord('Cfoo')).toThrow();
  });

  it('nada akor diawali root pada oktaf yang diminta', () => {
    expect(chordPitches('Am', 3)).toEqual([57, 60, 64]);
    expect(chordPitches('G7', 2)).toEqual([43, 47, 50, 53]);
  });
});
