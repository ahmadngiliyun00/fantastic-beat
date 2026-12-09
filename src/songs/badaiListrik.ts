import { compose, type PartWriter } from './sequencer';
import { arpeggio, chordRiff, chordStabs, crash, drumFill, sustainedChords } from './patterns';
import type { SongDefinition } from './types';

// Electro house F minor: kick empat ketukan, bass reese 1/16 yang berguling, stab akor di ketukan
// lemah meniru efek pompa sidechain, breakdown dengan build snare sebelum drop terakhir.

const MAIN = ['Fm', 'Db', 'Ab', 'Eb'];
const BRIDGE = ['Db', 'Eb', 'Fm', 'Fm', 'Db', 'Eb', 'C', 'C'];

const PUMP_BASS = '0:2 0:1 12:1 0:2 0:1 12:1 0:2 0:1 12:1 0:2 7:2';
const ROLL_BASS = '0:1 0:1 12:1 0:1 -:1 0:1 12:1 0:1 0:1 0:1 12:1 0:1 -:1 0:1 10:1 12:1';
const OFFBEAT_BASS = '-:2 0:2 -:2 0:2 -:2 0:2 -:2 0:2';

const VERSE_LEAD =
  'C6:2 -:1 C6:1 Ab5:2 F5:2 -:2 Eb5:2 F5:4 -:4 Ab5:2 Bb5:2 C6:2 Db6:2 C6:4 ' +
  'C6:2 -:1 C6:1 Eb6:2 C6:2 -:2 Bb5:2 Ab5:4 G5:6 Bb5:2 G5:4 Eb5:4 ' +
  'C6:2 -:1 C6:1 Ab5:2 F5:2 -:2 Eb5:2 F5:4 -:4 Ab5:2 Bb5:2 C6:2 Db6:2 C6:4 ' +
  'C6:2 -:1 C6:1 Eb6:2 C6:2 -:2 Bb5:2 Ab5:4 G5:4 Ab5:4 Bb5:4 C6:4!';

const DROP_LEAD =
  'F5:3! Ab5:3 C6:2 -:2 C6:2 Eb6:2 C6:2 Db6:3! C6:3 Ab5:2 -:2 F5:2 Ab5:2 Bb5:2 ' +
  'C6:3! Eb6:3 Ab6:2 -:2 G6:2 F6:2 Eb6:2 G6:3! F6:3 Eb6:2 -:2 Bb5:2 C6:2 Eb6:2 ' +
  'F6:3! Eb6:3 C6:2 -:2 C6:2 Eb6:2 F6:2 Ab6:3! F6:3 Db6:2 -:2 C6:2 Db6:2 Eb6:2 ' +
  'C6:3! Ab5:3 Eb6:2 -:2 Db6:2 C6:2 Bb5:2 G5:4 Bb5:4 Eb6:4 G6:4!';

const BRIDGE_LEAD =
  'F5:8 Ab5:8 G5:8 Bb5:8 C6:16 Ab5:8 G5:4 F5:4 F5:4 Ab5:4 Db6:8 Eb6:4 G5:4 Bb5:8 C6:8 E6:8 G6:16';

const FOUR = 'x...x...x...x...';
const CLAP = '....x.......x...';
const OPEN_HAT = '..x...x...x...x.';

function verse(w: PartWriter): void {
  w.drum('kick', FOUR);
  w.drum('clap', CLAP, { velocity: 0.8 });
  w.drum('hat', 'xoxoxoxoxoxoxoxo', { velocity: 0.45 });
  w.drum('openhat', OPEN_HAT, { velocity: 0.55 });
  chordStabs(w, MAIN, OPEN_HAT, { octave: 4, velocity: 0.5, len: 2 });
  arpeggio(w, MAIN, { octave: 4, velocity: 0.34, shape: [0, 1, 2, 3] });
  chordRiff(w, 'bass', MAIN, PUMP_BASS, { octave: 2, velocity: 0.8 });
  w.melody('lead', VERSE_LEAD, { velocity: 0.72 });
  drumFill(w, 7, 'setengah');
}

function drop(w: PartWriter): void {
  crash(w);
  w.drum('kick', FOUR);
  w.drum('clap', CLAP);
  w.drum('snare', CLAP, { velocity: 0.7 });
  w.drum('hat', 'xoxoxoxoxoxoxoxo', { velocity: 0.6 });
  w.drum('openhat', OPEN_HAT, { velocity: 0.7 });
  chordStabs(w, MAIN, 'x..x..x...x..x..', { octave: 4, velocity: 0.7, len: 2 });
  arpeggio(w, MAIN, { octave: 5, velocity: 0.3, shape: [0, 1, 2, 3, 2, 1] });
  chordRiff(w, 'bass', MAIN, ROLL_BASS, { octave: 2, velocity: 0.9 });
  w.melody('lead', DROP_LEAD, { velocity: 0.85 });
  drumFill(w, 7, 'ketukan');
}

export const badaiListrik: SongDefinition = {
  id: 'badai-listrik',
  title: 'Badai Listrik',
  stage: 'badai-listrik',
  tutorial: false,
  levels: { mudah: 3, sedang: 5, sulit: 7, ahli: 9 },
  seed: 12801,
  compose: () =>
    compose(
      128,
      {
        bass: 'reese',
        bassCutoff: 450,
        bassResonance: 5,
        lead: 'sawtooth',
        leadCutoff: 3500,
        arp: 'sawtooth',
        reverb: 0.35,
        roomSec: 2.5,
        echo: 0.3,
        echoBeats: 0.75,
      },
      (s) => {
        s.part(
          'Pembuka',
          8,
          (w) => {
            const late = [4, 5, 6, 7];
            sustainedChords(w, MAIN, { octave: 4, velocity: 0.5 });
            arpeggio(w, MAIN, { octave: 4, velocity: 0.36, shape: [0, 1, 2, 3] });
            w.drum('hat', OPEN_HAT, { velocity: 0.5, bars: [2, 3, 4, 5, 6, 7] });
            w.drum('kick', FOUR, { bars: late });
            chordRiff(w, 'bass', MAIN, OFFBEAT_BASS, { octave: 2, velocity: 0.75, bars: late });
            drumFill(w, 7, 'naik');
          },
          { level: 0.7 },
        );
        s.part('Bait', 8, verse, { level: 0.85 });
        s.part('Reff', 8, drop);
        s.part('Bait', 8, verse, { level: 0.85 });
        s.part('Reff', 8, drop);
        s.part(
          'Jembatan',
          8,
          (w) => {
            const build = [4, 5, 6, 7];
            sustainedChords(w, BRIDGE, { octave: 4, velocity: 0.55 });
            arpeggio(w, BRIDGE, { octave: 5, velocity: 0.3, shape: [0, 1, 2, 1] });
            chordRiff(w, 'bass', BRIDGE, '0:16', { octave: 2, velocity: 0.7, bars: [0, 1, 2, 3] });
            chordRiff(w, 'bass', BRIDGE, OFFBEAT_BASS, { octave: 2, velocity: 0.75, bars: build });
            w.drum('kick', FOUR, { bars: build });
            w.drum('snare', '....x.......x...', { bars: [4] });
            w.drum('snare', 'x...x...x...x...', { bars: [5] });
            w.drum('snare', 'x.x.x.x.x.x.x.x.', { bars: [6] });
            drumFill(w, 7, 'naik');
            w.melody('lead', BRIDGE_LEAD, { velocity: 0.72 });
          },
          { level: 0.72 },
        );
        s.part('Reff', 8, drop);
        s.part(
          'Penutup',
          4,
          (w) => {
            const prog = ['Fm', 'Db', 'Eb', 'Fm'];
            const body = [0, 1, 2];
            crash(w);
            w.drum('kick', FOUR, { bars: body });
            w.drum('clap', CLAP, { bars: body, velocity: 0.8 });
            w.drum('openhat', OPEN_HAT, { bars: body, velocity: 0.55 });
            chordStabs(w, prog, OPEN_HAT, { octave: 4, velocity: 0.5, len: 2, bars: body });
            arpeggio(w, prog, { octave: 4, velocity: 0.32, shape: [0, 1, 2, 3], bars: body });
            chordRiff(w, 'bass', prog, PUMP_BASS, { octave: 2, velocity: 0.8, bars: body });
            chordRiff(w, 'bass', prog, '0:16!', { octave: 2, velocity: 0.8, bars: [3] });
            sustainedChords(w, prog, { octave: 4, velocity: 0.55, bars: [3] });
            w.melody(
              'lead',
              'F6:4 C6:4 Ab5:4 F5:4 Db6:4 Ab5:4 F5:4 Db5:4 Eb5:4 G5:4 Bb5:4 Eb6:4 F5:16',
              { velocity: 0.75 },
            );
            drumFill(w, 2, 'ketukan');
            crash(w, 3);
            w.note({ bar: 3, step: 0, len: 0, instrument: 'kick', velocity: 1 });
          },
          { level: 0.8 },
        );
      },
    ),
};
