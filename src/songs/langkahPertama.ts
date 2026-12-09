import { compose } from './sequencer';
import { arpeggio, crash, drumFill, sustainedChords } from './patterns';
import type { SongDefinition } from './types';

// Lagu tutorial di C mayor. Bass bergerak dengan langkah kecil di ketukan agar perpindahan
// lajurnya mudah dibaca (06 bagian 3), drum lurus empat ketukan.

// Bass 1/8 dengan langkah kecil dan nada pendek 1/16 di akhir birama yang mengantar ke akor
// berikutnya: Mudah tetap membaca nada di ketukan, Sulit punya bahan isian.
const BAIT_BASS =
  'C3:2 C3:2~ C3:2 C3:2~ D3:2 D3:2~ E3:2 D3:1~ B2:1~ G2:2 G2:2~ G2:2 G2:2~ A2:2 A2:2~ B2:2 B2:2~ ' +
  'A2:2 A2:2~ A2:2 A2:2~ G2:2 G2:2~ E2:2 D2:1~ E2:1~ F2:2 F2:2~ F2:2 F2:2~ G2:2 G2:2~ A2:2 A2:2~ ' +
  'C3:2 C3:2~ C3:2 C3:2~ D3:2 D3:2~ E3:2 D3:1~ B2:1~ G2:2 G2:2~ G2:2 G2:2~ A2:2 A2:2~ B2:2 B2:2~ ' +
  'A2:2 A2:2~ A2:2 A2:2~ G2:2 G2:2~ E2:2 D2:1~ E2:1~ F2:2 F2:2~ G2:2 G2:2~ A2:2 A2:2~ B2:2 A2:1~ G2:1~';

const BAIT_LEAD =
  'E5:4 G5:4 E5:2 D5:2 C5:4 D5:4 B4:4 D5:4 -:4 C5:4 E5:4 A5:4 G5:2 E5:2 F5:6 E5:2 D5:4 -:4 ' +
  'E5:4 G5:4 C6:4! G5:4 B5:4 A5:2 G5:2 D5:8 C5:2 D5:2 E5:4 A5:4 G5:4 F5:4 E5:4 D5:4 -:4';

const REFF_BASS =
  'F2:2 F2:2~ F2:2 G2:2 A2:2 A2:2~ C3:2 B2:1~ A2:1~ G2:2 G2:2~ G2:2 A2:2 B2:2 B2:2~ D3:2 C3:1~ B2:1~ ' +
  'E2:2 E2:2~ E2:2 G2:2 B2:2 B2:2~ G2:2 G2:1~ G#2:1~ A2:2 A2:2~ A2:2 B2:2 C3:2 C3:2~ E3:2 D3:1~ C3:1~ ' +
  'F2:2 F2:2~ F2:2 G2:2 A2:2 A2:2~ C3:2 B2:1~ A2:1~ G2:2 G2:2~ G2:2 A2:2 B2:2 B2:2~ D3:2 D3:1~ B2:1~ ' +
  'C3:2 C3:2~ C3:2 D3:2 E3:2 E3:2~ G3:2 F3:1~ E3:1~ C3:2 C3:2~ G2:2 G2:2~ E2:2 E2:2~ G2:2 A2:1~ B2:1~';

const REFF_LEAD =
  'A5:4! A5:2 G5:2 F5:4 C5:4 D5:4 D5:2 E5:2 G5:8 G5:4! G5:2 F5:2 E5:4 B4:4 C5:4 E5:4 A5:8 ' +
  'A5:4! A5:2 G5:2 F5:4 A5:4 B5:4 A5:2 G5:2 D5:4 G5:4 E5:4 D5:4 C5:4 E5:4 C5:12 -:4';

const KICK = 'x...x...x...x...';
const SNARE = '....x.......x...';
const HAT = 'x.o.x.o.x.o.x.o.';

export const langkahPertama: SongDefinition = {
  id: 'langkah-pertama',
  title: 'Langkah Pertama',
  stage: 'orbit-neon',
  tutorial: true,
  levels: { mudah: 1, sedang: 2, sulit: 4, ahli: 6 },
  seed: 9201,
  compose: () =>
    compose(
      92,
      {
        bass: 'saw',
        bassCutoff: 520,
        bassResonance: 3,
        lead: 'triangle',
        leadCutoff: 3200,
        arp: 'triangle',
        reverb: 0.3,
        roomSec: 2.2,
        echo: 0.25,
        echoBeats: 0.75,
      },
      (s) => {
        s.part(
          'Pembuka',
          4,
          (w) => {
            const prog = ['C', 'Am', 'F', 'G'];
            sustainedChords(w, prog, { octave: 4, velocity: 0.5 });
            arpeggio(w, prog, { octave: 5, velocity: 0.4, shape: [0, 1, 2, 1] });
            w.drum('kick', KICK, { bars: [2, 3] });
            w.drum('hat', HAT, { bars: [2, 3], velocity: 0.8 });
            w.melody('bass', 'F2:4 F2:4 A2:4 C3:4 G2:4 G2:4 A2:4 B2:4', { bar: 2 });
            drumFill(w, 3, 'ketukan');
          },
          { level: 0.75 },
        );
        s.part(
          'Bait',
          8,
          (w) => {
            const prog = ['C', 'G', 'Am', 'F'];
            w.drum('kick', KICK);
            w.drum('snare', SNARE);
            w.drum('hat', HAT);
            sustainedChords(w, prog, { octave: 4, velocity: 0.45 });
            arpeggio(w, prog, { octave: 5, velocity: 0.4, shape: [0, 1, 2, 1] });
            w.melody('bass', BAIT_BASS, { velocity: 0.85 });
            w.melody('lead', BAIT_LEAD, { velocity: 0.7 });
            drumFill(w, 7, 'ketukan');
          },
          { level: 0.85 },
        );
        s.part('Reff', 8, (w) => {
          const prog = ['F', 'G', 'Em', 'Am', 'F', 'G', 'C', 'C'];
          crash(w);
          w.drum('kick', KICK);
          w.drum('snare', SNARE);
          w.drum('clap', SNARE, { velocity: 0.7 });
          w.drum('hat', HAT);
          w.drum('openhat', '..x...x...x...x.', { velocity: 0.6 });
          sustainedChords(w, prog, { octave: 4, velocity: 0.55 });
          arpeggio(w, prog, { octave: 5, velocity: 0.45, shape: [0, 1, 2, 3] });
          w.melody('bass', REFF_BASS, { velocity: 0.9 });
          w.melody('lead', REFF_LEAD, { velocity: 0.85 });
          drumFill(w, 7, 'setengah');
        });
        s.part(
          'Penutup',
          3,
          (w) => {
            const prog = ['F', 'G', 'C'];
            crash(w);
            w.drum('kick', KICK, { bars: [0, 1] });
            w.drum('hat', HAT, { bars: [0, 1] });
            sustainedChords(w, prog, { octave: 4, velocity: 0.5 });
            arpeggio(w, prog, { octave: 5, velocity: 0.4, shape: [0, 1, 2, 1], bars: [0, 1] });
            w.melody('bass', 'F2:4 A2:4 C3:4 A2:4 G2:4 B2:4 D3:4 B2:4 C3:16!');
            w.melody('lead', 'A5:4 G5:4 F5:4 E5:4 D5:4 E5:4 F5:4 D5:4 C5:16');
            drumFill(w, 1, 'ketukan');
            crash(w, 2);
            w.note({ bar: 2, step: 0, len: 0, instrument: 'kick', velocity: 1 });
          },
          { level: 0.8 },
        );
      },
    ),
};
