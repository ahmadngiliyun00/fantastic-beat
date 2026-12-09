import { compose, type PartWriter } from './sequencer';
import { arpeggio, chordRiff, crash, drumFill, sustainedChords } from './patterns';
import type { SongDefinition } from './types';

// Synthwave A minor: bass oktaf 1/8 yang berdenyut, arpeggio 1/16, pad saw lebar, lead saw bergema.

const VERSE = ['Am', 'F', 'C', 'G'];
const CHORUS = ['F', 'G', 'Am', 'Am', 'F', 'G', 'E', 'E'];
const BRIDGE = ['Dm', 'Am', 'Dm', 'E', 'Dm', 'Am', 'F', 'E'];

const OCTAVE_PULSE = '0:2 12:2 0:2 12:2 0:2 12:2 0:2 12:2';
const DRIVE = '0:2 0:2 0:2 0:2 0:2 0:2 12:2 0:2';

const VERSE_LEAD =
  'A4:4 C5:4 E5:6 D5:2 C5:8 A4:4 -:4 G4:4 C5:4 E5:4 G5:4 F5:6 E5:2 D5:8 ' +
  'A4:4 C5:4 E5:6 G5:2 A5:8! G5:4 F5:4 E5:4 C5:4 G5:4 E5:4 D5:12 -:4';

const CHORUS_LEAD =
  'A5:4! C6:4 A5:2 G5:2 F5:4 G5:4 B5:4 D6:4 B5:4 C6:6! B5:2 A5:4 E5:4 A5:12 -:4 ' +
  'A5:4! C6:4 A5:2 G5:2 F5:4 G5:4 B5:4 D6:4 E6:4 G#5:4! B5:4 E6:4 D6:2 B5:2 G#5:8 B5:4 -:4';

const BRIDGE_LEAD = 'D5:8 F5:8 E5:8 C5:8 D5:8 A5:8 G#5:16 F5:8 A5:8 E5:8 C6:8 A5:8 C6:8 B5:16';

function verse(w: PartWriter): void {
  w.drum('kick', 'x.......x.......');
  w.drum('snare', '....x.......x...');
  w.drum('hat', 'x.o.x.o.x.o.x.o.', { velocity: 0.8 });
  sustainedChords(w, VERSE, { octave: 4, velocity: 0.4 });
  arpeggio(w, VERSE, { octave: 4, velocity: 0.38, shape: [0, 1, 2, 1] });
  chordRiff(w, 'bass', VERSE, DRIVE, { octave: 2, velocity: 0.8 });
  w.melody('lead', VERSE_LEAD, { velocity: 0.72 });
  drumFill(w, 7, 'ketukan');
}

function chorus(w: PartWriter): void {
  crash(w);
  w.drum('kick', 'x...x...x...x...');
  w.drum('snare', '....x.......x...');
  w.drum('clap', '....x.......x...', { velocity: 0.7 });
  w.drum('hat', 'x.o.x.o.x.o.x.o.');
  w.drum('openhat', '..x...x...x...x.', { velocity: 0.5 });
  sustainedChords(w, CHORUS, { octave: 4, velocity: 0.55 });
  arpeggio(w, CHORUS, { octave: 5, velocity: 0.36, shape: [0, 1, 2, 3, 2, 1] });
  chordRiff(w, 'bass', CHORUS, OCTAVE_PULSE, { octave: 2, velocity: 0.9 });
  w.melody('lead', CHORUS_LEAD, { velocity: 0.85 });
  drumFill(w, 7, 'setengah');
}

export const orbitNeon: SongDefinition = {
  id: 'orbit-neon',
  title: 'Orbit Neon',
  stage: 'orbit-neon',
  tutorial: false,
  levels: { mudah: 2, sedang: 4, sulit: 6, ahli: 7 },
  seed: 11801,
  compose: () =>
    compose(
      118,
      {
        bass: 'saw',
        bassCutoff: 380,
        bassResonance: 6,
        lead: 'sawtooth',
        leadCutoff: 2800,
        arp: 'square',
        reverb: 0.4,
        roomSec: 3,
        echo: 0.35,
        echoBeats: 0.75,
      },
      (s) => {
        s.part(
          'Pembuka',
          8,
          (w) => {
            sustainedChords(w, VERSE, { octave: 4, velocity: 0.5 });
            arpeggio(w, VERSE, { octave: 4, velocity: 0.4, shape: [0, 1, 2, 3, 4, 5, 4, 3] });
            const late = [4, 5, 6, 7];
            w.drum('kick', 'x...x...x...x...', { bars: late });
            w.drum('hat', '..x...x...x...x.', { bars: late, velocity: 0.7 });
            chordRiff(w, 'bass', VERSE, OCTAVE_PULSE, { octave: 2, velocity: 0.75, bars: late });
            drumFill(w, 7, 'naik');
          },
          { level: 0.7 },
        );
        s.part('Bait', 8, verse, { level: 0.85 });
        s.part('Reff', 8, chorus);
        s.part(
          'Jembatan',
          8,
          (w) => {
            const late = [4, 5, 6, 7];
            sustainedChords(w, BRIDGE, { octave: 4, velocity: 0.6 });
            arpeggio(w, BRIDGE, { octave: 5, velocity: 0.3, shape: [0, 2, 1, 2] });
            chordRiff(w, 'bass', BRIDGE, '0:16', { octave: 2, velocity: 0.75, bars: [0, 1, 2, 3] });
            chordRiff(w, 'bass', BRIDGE, DRIVE, { octave: 2, velocity: 0.75, bars: late });
            w.drum('kick', 'x...x...x...x...', { bars: late });
            w.drum('hat', '..x...x...x...x.', { velocity: 0.6 });
            w.drum('snare', '....x.......x...', { bars: [4, 5, 6] });
            w.melody('lead', BRIDGE_LEAD, { velocity: 0.7 });
            drumFill(w, 7, 'naik');
          },
          { level: 0.75 },
        );
        s.part('Bait', 8, verse, { level: 0.85 });
        s.part('Reff', 8, chorus);
        s.part(
          'Penutup',
          6,
          (w) => {
            const prog = ['Am', 'F', 'C', 'G', 'Am', 'Am'];
            const body = [0, 1, 2, 3];
            crash(w);
            w.drum('kick', 'x.......x.......', { bars: body });
            w.drum('snare', '....x.......x...', { bars: body });
            w.drum('hat', 'x.o.x.o.x.o.x.o.', { bars: [0, 1, 2, 3, 4], velocity: 0.7 });
            sustainedChords(w, prog, { octave: 4, velocity: 0.5 });
            arpeggio(w, prog, {
              octave: 4,
              velocity: 0.35,
              shape: [0, 1, 2, 1],
              bars: [0, 1, 2, 3, 4],
            });
            chordRiff(w, 'bass', prog, OCTAVE_PULSE, { octave: 2, velocity: 0.8, bars: body });
            chordRiff(w, 'bass', prog, '0:16', { octave: 2, velocity: 0.8, bars: [4, 5] });
            w.melody(
              'lead',
              'A5:4 C6:4 E6:8 C6:8 A5:8 G5:4 C6:4 E6:4 G6:4 F6:6 E6:2 D6:8 E6:16 A5:16',
              { velocity: 0.75 },
            );
            drumFill(w, 3, 'ketukan');
            crash(w, 5);
            w.note({ bar: 5, step: 0, len: 0, instrument: 'kick', velocity: 1 });
          },
          { level: 0.8 },
        );
      },
    ),
};
