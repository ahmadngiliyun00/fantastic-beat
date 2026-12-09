import { compose, type PartWriter } from './sequencer';
import { arpeggio, chordStabs, crash, drumFill, sustainedChords } from './patterns';
import type { SongDefinition } from './types';

// Groove funk alien di E dorian. Garis bass ditulis penuh karena lagu ini pamer pola bass:
// lari naik, lari turun, nada berulang, dan lompatan oktaf (06 bagian 3).

const VERSE = ['Em7', 'A7', 'Em7', 'A7', 'Cmaj7', 'B7', 'Em7', 'Em7'];
const CHORUS = ['Cmaj7', 'D', 'Bm7', 'Em7', 'Cmaj7', 'D', 'B7', 'B7'];
const BRIDGE = ['Am7', 'Bm7', 'Cmaj7', 'D'];

// Em7: oktaf dan nada berulang; A7: lari turun.
const GROOVE_EM = 'E2:2! -:1 E2:1 E3:2 -:2 D3:1 E3:1 -:2 B2:2 D3:2';
const GROOVE_A = 'A2:2! -:1 A2:1 A3:2 -:2 G3:2 E3:2 D3:2 B2:2';
// Cmaj7: lari naik; B7: lompatan oktaf.
const GROOVE_C = 'C3:2! -:1 C3:1 G3:2 C3:1 -:1 E3:2 G3:2 B3:2 C4:2';
const GROOVE_B = 'B2:2! -:1 B2:1 B3:2 -:2 A3:1 F#3:1 -:2 D#3:2 F#3:2';
const RUN_UP_EM = 'E2:2 E2:2 E3:2 E2:2 G2:2 A2:2 A#2:2 B2:2';
const RUN_DOWN_EM = 'E3:2! -:2 D3:2 B2:2 A2:2 G2:2 F#2:2 D2:2';

const VERSE_BASS = [
  GROOVE_EM,
  GROOVE_A,
  GROOVE_EM,
  GROOVE_A,
  GROOVE_C,
  GROOVE_B,
  RUN_UP_EM,
  RUN_DOWN_EM,
].join(' ');

const CHORUS_BASS = [
  'C3:2! C3:1 C3:1 C4:2 -:2 C3:2 G2:2 C3:2 E3:2',
  'D3:2! D3:1 D3:1 D4:2 -:2 D3:2 A2:2 D3:2 F#3:2',
  'B2:2! B2:1 B2:1 B3:2 -:2 A3:2 F#3:2 D3:2 A2:2',
  'E2:2! E2:1 E2:1 E3:2 -:2 G2:2 A2:2 B2:2 D3:2',
  'C3:2! C3:1 C3:1 C4:2 -:2 C3:2 G2:2 C3:2 E3:2',
  'D3:2! D3:1 D3:1 D4:2 -:2 D3:2 A2:2 D3:2 F#3:2',
  'B2:2! B2:1 B2:1 B3:2 -:2 A3:2 F#3:2 D#3:2 B2:2',
  'B2:1 C3:1 C#3:1 D3:1 D#3:2 -:2 F#3:2 A3:2 B3:4!',
].join(' ');

const BRIDGE_BASS = [
  'A2:4 -:2 A2:1 C3:1 E3:2 G3:2 A3:4',
  'B2:4 -:2 B2:1 D3:1 F#3:2 A3:2 B3:4',
  'C3:4 -:2 C3:1 E3:1 G3:2 B3:2 C4:4',
  'D3:2 D4:2 C4:2 A3:2 F#3:2 E3:2 D3:2 A2:2',
  'A2:4 -:2 A2:1 C3:1 E3:2 G3:2 A3:4',
  'B2:4 -:2 B2:1 D3:1 F#3:2 A3:2 B3:4',
  'C3:4 -:2 C3:1 E3:1 G3:2 B3:2 C4:4',
  'D3:1 D3:1 D4:2 -:2 D3:1 D3:1 D4:2 C4:1 B3:1 A3:1 F#3:1 E3:2',
].join(' ');

const VERSE_LEAD =
  '-:8 B5:2 D6:2 E6:4 -:8 C#6:2 E6:2 G6:2 E6:2 -:8 B5:2 G5:2 E5:4 -:4 A5:2 C#6:2 E6:4 C#6:4 ' +
  'E6:4 D6:2 B5:2 G5:4 E5:4 D#6:4 F#6:4 B6:8 -:32';

const CHORUS_LEAD =
  'E5:2 G5:2 B5:2 G5:2 E6:4! D6:2 B5:2 A5:2 F#5:2 A5:2 D6:2 F#6:4! E6:2 D6:2 ' +
  'D6:4 B5:2 A5:2 F#5:4 A5:4 G5:2 A5:2 B5:4 E6:8! ' +
  'E5:2 G5:2 B5:2 G5:2 E6:4! G6:2 E6:2 F#6:4! E6:2 D6:2 A5:4 D6:4 ' +
  'D#6:4 F#6:4 B5:4 A5:4 F#5:2 A5:2 B5:2 D#6:2 F#6:8!';

const KICK = 'X.....x.x..x....';
const SNARE = '....X..g.g..X..g';
const HAT = 'xoxoXoxoxoxoXoxo';
const STABS = '..x..x....x..x..';

function groove(w: PartWriter, prog: readonly string[], stabVelocity: number): void {
  w.drum('kick', KICK);
  w.drum('snare', SNARE);
  w.drum('hat', HAT, { velocity: 0.7 });
  chordStabs(w, prog, STABS, { octave: 4, velocity: stabVelocity, len: 1 });
  arpeggio(w, prog, { octave: 5, velocity: 0.42, shape: [0, 2, 1, 3, 2, 4, 3, 5] });
}

export const planetXylo: SongDefinition = {
  id: 'planet-xylo',
  title: 'Planet Xylo',
  stage: 'planet-xylo',
  tutorial: false,
  levels: { mudah: 3, sedang: 5, sulit: 7, ahli: 8 },
  seed: 10401,
  compose: () =>
    compose(
      104,
      {
        bass: 'square',
        bassCutoff: 520,
        bassResonance: 11,
        lead: 'square',
        leadCutoff: 3000,
        arp: 'triangle',
        reverb: 0.25,
        roomSec: 1.8,
        echo: 0.3,
        echoBeats: 0.5,
      },
      (s) => {
        s.part(
          'Pembuka',
          4,
          (w) => {
            const prog = ['Em7', 'A7', 'Em7', 'A7'];
            w.melody('bass', [GROOVE_EM, GROOVE_A, GROOVE_EM, GROOVE_A].join(' '), {
              velocity: 0.9,
            });
            w.drum('hat', HAT, { velocity: 0.6 });
            w.drum('kick', KICK, { bars: [2, 3] });
            w.drum('snare', SNARE, { bars: [2, 3] });
            arpeggio(w, prog, {
              octave: 5,
              velocity: 0.38,
              shape: [0, 2, 1, 3, 2, 4, 3, 5],
              bars: [1, 2, 3],
            });
            drumFill(w, 3, 'ketukan');
          },
          { level: 0.75 },
        );
        const verse = (w: PartWriter) => {
          groove(w, VERSE, 0.45);
          w.melody('bass', VERSE_BASS, { velocity: 0.95 });
          w.melody('lead', VERSE_LEAD, { velocity: 0.7 });
          drumFill(w, 7, 'ketukan');
        };
        const chorus = (w: PartWriter) => {
          crash(w);
          groove(w, CHORUS, 0.6);
          w.drum('clap', '....x.......x...', { velocity: 0.7 });
          w.melody('bass', CHORUS_BASS, { velocity: 1 });
          w.melody('lead', CHORUS_LEAD, { velocity: 0.82 });
          drumFill(w, 7, 'setengah');
        };
        s.part('Bait', 8, verse, { level: 0.85 });
        s.part('Reff', 8, chorus);
        s.part('Bait', 8, verse, { level: 0.85 });
        s.part(
          'Jembatan',
          8,
          (w) => {
            w.drum('kick', 'x...............');
            w.drum('snare', '........x.......');
            w.drum('hat', 'x.x.x.x.x.x.x.x.', { velocity: 0.6 });
            sustainedChords(w, BRIDGE, { octave: 4, velocity: 0.45 });
            arpeggio(w, BRIDGE, { octave: 5, velocity: 0.36, shape: [0, 1, 2, 3, 2, 1] });
            w.melody('bass', BRIDGE_BASS, { velocity: 1 });
            drumFill(w, 7, 'naik');
          },
          { level: 0.8 },
        );
        s.part('Reff', 8, chorus);
        s.part(
          'Penutup',
          4,
          (w) => {
            const prog = ['Em7', 'A7', 'Em7', 'Em9'];
            w.drum('kick', KICK, { bars: [0, 1, 2] });
            w.drum('snare', SNARE, { bars: [0, 1, 2] });
            w.drum('hat', HAT, { bars: [0, 1, 2], velocity: 0.6 });
            chordStabs(w, prog, STABS, { octave: 4, velocity: 0.45, len: 1, bars: [0, 1, 2] });
            arpeggio(w, prog, {
              octave: 5,
              velocity: 0.38,
              shape: [0, 2, 1, 3, 2, 4, 3, 5],
              bars: [0, 1, 2],
            });
            w.melody('bass', [GROOVE_EM, GROOVE_A, RUN_DOWN_EM, 'E2:16!'].join(' '));
            w.melody('lead', '-:48 E5:2 B5:2 E6:12', { velocity: 0.75 });
            sustainedChords(w, prog, { octave: 4, velocity: 0.5, bars: [3] });
            drumFill(w, 2, 'setengah');
            crash(w, 3);
            w.note({ bar: 3, step: 0, len: 0, instrument: 'kick', velocity: 1 });
          },
          { level: 0.8 },
        );
      },
    ),
};
