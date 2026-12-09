import { compose, type PartWriter } from './sequencer';
import { arpeggio, chordRiff, crash, drumFill, sustainedChords } from './patterns';
import type { SongDefinition } from './types';

// Rock chiptune cepat di D minor: bass 1/8 berderap, lead square dengan lari 1/16,
// Jembatan setengah tempo sebagai napas sebelum dua Reff terakhir.

const VERSE = ['Dm', 'Bb', 'F', 'C'];
const CHORUS = ['Bb', 'C', 'Dm', 'Dm', 'Bb', 'C', 'A', 'A'];
const BRIDGE = ['Gm', 'Gm', 'Bb', 'Bb', 'C', 'C', 'A', 'A'];
const OUTRO = ['Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'C', 'Dm'];

const GALLOP = '0:2 0:2 12:2 0:2 0:2 7:2 12:2 0:2';
const STRAIGHT = '0:2 0:2 0:2 0:2 0:2 0:2 0:2 0:2';

const VERSE_LEAD =
  'D5:4 F5:4 A5:4 G5:2 F5:2 D5:4 F5:4 -:4 Bb4:2 C5:2 A4:4 C5:4 F5:4 E5:2 C5:2 ' +
  'E5:4 G5:4 E5:2 D5:2 C5:2 D5:2 D5:4 F5:4 A5:4 C6:2! A5:2 Bb5:4 A5:2 G5:2 F5:4 D5:4 ' +
  'C5:2 D5:2 F5:2 G5:2 A5:4 F5:4 G5:2 A5:2 G5:2 F5:2 E5:2 D5:2 C5:2 E5:2';

const CHORUS_LEAD =
  'D6:2! D6:2 C6:2 Bb5:2 F6:4 D6:4 E6:2! E6:2 D6:2 C6:2 G6:4 E6:4 ' +
  'F6:4! E6:2 D6:2 A5:4 D6:4 D6:1 E6:1 F6:1 G6:1 A6:4! G6:2 F6:2 E6:2 D6:2 ' +
  'D6:2! D6:2 C6:2 Bb5:2 F6:4 D6:4 E6:2! E6:2 D6:2 C6:2 G6:4 A6:4 ' +
  'C#6:4! E6:2 A6:2 G6:2 F6:2 E6:2 C#6:2 A5:1 B5:1 C#6:1 D6:1 E6:1 F6:1 G6:1 A6:1 A6:8!';

const BRIDGE_LEAD =
  'Bb5:8 A5:8 G5:8 D5:8 D6:8 C6:8 Bb5:8 F5:8 E6:8 D6:8 C6:8 G5:8 C#6:8 E6:8 A6:16';

const OUTRO_LEAD =
  'D5:4 F5:4 A5:4 G5:2 F5:2 D5:4 F5:4 -:4 Bb4:2 C5:2 A4:4 C5:4 F5:4 E5:2 C5:2 ' +
  'E5:4 G5:4 E5:2 D5:2 C5:2 D5:2 D6:4 A5:4 F5:4 D5:4 D5:4 F5:4 Bb5:4 D6:4 ' +
  'E6:2 D6:2 C6:2 Bb5:2 A5:2 G5:2 F5:2 E5:2 D5:16';

const ROCK_KICK = 'x.......x.x.....';
const DRIVE_KICK = 'x.x...x.x.x...x.';
const FOUR_ON_FLOOR = 'x...x...x...x...';
const BACKBEAT = '....x.......x...';
const EIGHTHS = 'x.o.x.o.x.o.x.o.';

function verse(w: PartWriter): void {
  w.drum('kick', ROCK_KICK);
  w.drum('snare', BACKBEAT);
  w.drum('hat', EIGHTHS, { velocity: 0.75 });
  sustainedChords(w, VERSE, { octave: 4, velocity: 0.38 });
  arpeggio(w, VERSE, { octave: 5, velocity: 0.3, shape: [0, 1, 2, 1] });
  chordRiff(w, 'bass', VERSE, STRAIGHT, { octave: 2, velocity: 0.8 });
  w.melody('lead', VERSE_LEAD, { velocity: 0.75 });
  drumFill(w, 7, 'ketukan');
}

function chorus(w: PartWriter): void {
  crash(w);
  crash(w, 4, 0.7);
  w.drum('kick', DRIVE_KICK);
  w.drum('snare', BACKBEAT);
  w.drum('clap', BACKBEAT, { velocity: 0.6 });
  w.drum('hat', EIGHTHS);
  w.drum('openhat', '..x...x...x...x.', { velocity: 0.45 });
  sustainedChords(w, CHORUS, { octave: 4, velocity: 0.5 });
  arpeggio(w, CHORUS, { octave: 5, velocity: 0.3, shape: [0, 1, 2, 3, 2, 1] });
  chordRiff(w, 'bass', CHORUS, GALLOP, { octave: 2, velocity: 0.9 });
  w.melody('lead', CHORUS_LEAD, { velocity: 0.85 });
  drumFill(w, 7, 'setengah');
}

export const hujanMeteor: SongDefinition = {
  id: 'hujan-meteor',
  title: 'Hujan Meteor',
  stage: 'badai-listrik',
  tutorial: false,
  levels: { mudah: 4, sedang: 6, sulit: 8, ahli: 10 },
  seed: 15001,
  compose: () =>
    compose(
      150,
      {
        bass: 'square',
        bassCutoff: 900,
        bassResonance: 2,
        lead: 'square',
        leadCutoff: 4000,
        arp: 'square',
        reverb: 0.25,
        roomSec: 1.6,
        echo: 0.2,
        echoBeats: 0.5,
      },
      (s) => {
        s.part(
          'Pembuka',
          4,
          (w) => {
            sustainedChords(w, VERSE, { octave: 4, velocity: 0.5 });
            arpeggio(w, VERSE, { octave: 5, velocity: 0.38, shape: [0, 1, 2, 3, 2, 1] });
            w.drum('kick', DRIVE_KICK, { bars: [2, 3] });
            w.drum('hat', EIGHTHS, { bars: [2, 3], velocity: 0.7 });
            chordRiff(w, 'bass', VERSE, GALLOP, { octave: 2, velocity: 0.8, bars: [2, 3] });
            drumFill(w, 3, 'naik');
          },
          { level: 0.75 },
        );
        s.part('Bait', 8, verse, { level: 0.85 });
        s.part('Reff', 8, chorus);
        s.part('Bait', 8, verse, { level: 0.85 });
        s.part('Reff', 8, chorus);
        s.part(
          'Jembatan',
          8,
          (w) => {
            w.drum('kick', 'x.........x.....', { bars: [0, 1, 2, 3, 4, 5] });
            w.drum('snare', '........x.......', { bars: [0, 1, 2, 3, 4, 5] });
            w.drum('hat', 'x...x...x...x...', { velocity: 0.6 });
            w.drum('kick', FOUR_ON_FLOOR, { bars: [6, 7] });
            w.drum('snare', 'x.x.x.x.x.x.x.x.', { bars: [6] });
            sustainedChords(w, BRIDGE, { octave: 4, velocity: 0.55 });
            arpeggio(w, BRIDGE, { octave: 5, velocity: 0.3, shape: [0, 2, 1, 2] });
            chordRiff(w, 'bass', BRIDGE, '0:8 12:4 0:4', { octave: 2, velocity: 0.8 });
            w.melody('lead', BRIDGE_LEAD, { velocity: 0.72 });
            drumFill(w, 7, 'naik');
          },
          { level: 0.75 },
        );
        s.part('Reff', 8, chorus);
        s.part('Reff', 8, chorus);
        s.part(
          'Penutup',
          8,
          (w) => {
            const body = [0, 1, 2, 3, 4, 5, 6];
            w.drum('kick', ROCK_KICK, { bars: body });
            w.drum('snare', BACKBEAT, { bars: body });
            w.drum('hat', EIGHTHS, { bars: body, velocity: 0.7 });
            sustainedChords(w, OUTRO, { octave: 4, velocity: 0.45 });
            arpeggio(w, OUTRO, { octave: 5, velocity: 0.3, shape: [0, 1, 2, 1], bars: body });
            chordRiff(w, 'bass', OUTRO, STRAIGHT, { octave: 2, velocity: 0.8, bars: body });
            chordRiff(w, 'bass', OUTRO, '0:16!', { octave: 2, velocity: 0.85, bars: [7] });
            w.melody('lead', OUTRO_LEAD, { velocity: 0.75 });
            drumFill(w, 6, 'setengah');
            crash(w);
            crash(w, 7);
            w.note({ bar: 7, step: 0, len: 0, instrument: 'kick', velocity: 1 });
          },
          { level: 0.8 },
        );
      },
    ),
};
