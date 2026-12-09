import { describe, expect, it } from 'vitest';
import type { ToneSettings } from '../audio/synth/types';
import {
  TAIL_SEC,
  buildSongAnalysis,
  compose,
  parseDrumPattern,
  songDurationSec,
  toSynthNotes,
} from './sequencer';

const tone: ToneSettings = {
  bass: 'saw',
  bassCutoff: 400,
  bassResonance: 4,
  lead: 'square',
  leadCutoff: 2000,
  arp: 'triangle',
  reverb: 0.3,
  roomSec: 2,
  echo: 0.2,
  echoBeats: 0.75,
};

describe('pola drum', () => {
  it('membaca aksen, normal, lembut, dan jeda', () => {
    expect(parseDrumPattern('X.x.o.g.........')).toEqual([
      { step: 0, velocity: 1 },
      { step: 2, velocity: 0.8 },
      { step: 4, velocity: 0.6 },
      { step: 6, velocity: 0.35 },
    ]);
  });

  it('spasi dan garis pemisah diabaikan; panjang harus kelipatan 16', () => {
    expect(parseDrumPattern('x... x... | x... x...')).toHaveLength(4);
    expect(() => parseDrumPattern('x...')).toThrow();
    expect(() => parseDrumPattern('x..?............')).toThrow();
  });
});

describe('penulis komposisi', () => {
  const song = compose(120, tone, (s) => {
    s.part('Pembuka', 2, (w) => {
      w.drum('kick', 'x...x...x...x...');
    });
    s.part(
      'Bait',
      2,
      (w) => {
        w.drum('hat', 'x.x.x.x.x.x.x.x.', { bars: [1] });
        w.melody('lead', 'C5:4 -:4 E5:2! G5:6~ A5:8', { bar: 0 });
      },
      { level: 0.5 },
    );
    s.part('Bait', 1, (w) => {
      w.melody('bass', '0:4 7:4 12:8', { transpose: 40 });
    });
  });

  it('bagian berurutan dengan birama awal yang benar', () => {
    expect(song.parts.map((p) => [p.label, p.startBar, p.bars])).toEqual([
      ['Pembuka', 0, 2],
      ['Bait 1', 2, 2],
      ['Bait 2', 4, 1],
    ]);
    expect(song.totalBars).toBe(5);
  });

  it('pola drum diulang di setiap birama bagian', () => {
    const kicks = song.notes.filter((n) => n.instrument === 'kick').map((n) => n.beat);
    expect(kicks).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });

  it('opsi bars membatasi birama dan level bagian mengalikan velocity', () => {
    const hats = song.notes.filter((n) => n.instrument === 'hat');
    expect(hats).toHaveLength(8);
    expect(hats[0]!.beat).toBe(12);
    expect(hats[0]!.velocity).toBeCloseTo(0.4, 9);
  });

  it('melodi membaca nama nada, panjang langkah, jeda, aksen, dan nada lembut', () => {
    const lead = song.notes.filter((n) => n.instrument === 'lead');
    expect(lead.map((n) => [n.beat, n.durBeats, n.pitches[0]])).toEqual([
      [8, 1, 72],
      [10, 0.5, 76],
      [10.5, 1.5, 79],
      [12, 2, 81],
    ]);
    expect(lead[1]!.velocity).toBeGreaterThan(lead[0]!.velocity);
    expect(lead[2]!.velocity).toBeLessThan(lead[0]!.velocity);
  });

  it('melodi angka relatif terhadap transpose', () => {
    const bass = song.notes.filter((n) => n.instrument === 'bass');
    expect(bass.map((n) => n.pitches[0])).toEqual([40, 47, 52]);
    expect(bass.map((n) => n.beat)).toEqual([16, 17, 18]);
  });

  it('token melodi tidak sah ditolak', () => {
    expect(() =>
      compose(100, tone, (s) => s.part('Bait', 1, (w) => w.melody('lead', 'C5'))),
    ).toThrow();
  });

  it('not di luar bagian ditolak', () => {
    expect(() =>
      compose(100, tone, (s) =>
        s.part('Bait', 1, (w) =>
          w.note({ bar: 1, step: 0, len: 4, instrument: 'kick', velocity: 1 }),
        ),
      ),
    ).toThrow();
  });
});

describe('konversi ke detik dan analisis', () => {
  const song = compose(120, tone, (s) => {
    s.part('Pembuka', 1, (w) => {
      w.drum('kick', 'x...x...x...x...');
      w.drum('crash', 'x...............');
    });
    s.part('Reff', 2, (w) => {
      w.drum('kick', 'x...x...x...x...');
      w.drum('snare', '....x.......x...');
      w.drum('clap', '....x.......x...');
      w.drum('hat', 'x.x.x.x.x.x.x.x.');
      w.melody('bass', 'A2:4 C3:4 E3:8 A2:16');
      w.note({ bar: 0, step: 0, len: 16, instrument: 'pad', velocity: 0.6, pitches: [57, 60, 64] });
      w.melody('arp', 'A4:1 C5:1 E5:1 A5:1', { bar: 1 });
    });
  });
  const duration = songDurationSec(song);
  const analysis = buildSongAnalysis(song);

  it('durasi = birama x 4 ketukan x 60/bpm + ekor', () => {
    expect(duration).toBeCloseTo(3 * 4 * 0.5 + TAIL_SEC, 9);
    expect(analysis.durationSec).toBeCloseTo(duration, 9);
  });

  it('not ke detik: t = ketukan x 60 / bpm', () => {
    const notes = toSynthNotes(song);
    const bass = notes.filter((n) => n.instrument === 'bass');
    expect(bass.map((n) => n.t)).toEqual([2, 2.5, 3, 4]);
    expect(bass.map((n) => n.dur)).toEqual([0.5, 0.5, 1, 2]);
  });

  it('beats, downbeats, tempo, dan beatsPerBar', () => {
    expect(analysis.tempo).toEqual([{ t: 0, bpm: 120 }]);
    expect(analysis.beatsPerBar).toBe(4);
    expect(analysis.beats).toHaveLength(12);
    analysis.beats.forEach((b, i) => expect(b).toBeCloseTo(i * 0.5, 9));
    expect(analysis.downbeats).toEqual([0, 2, 4]);
  });

  it('sections mengikuti bagian komposisi', () => {
    expect(analysis.sections).toEqual([
      { t: 0, label: 'Pembuka' },
      { t: 2, label: 'Reff' },
    ]);
  });

  it('events urut, lapisan dan band dipetakan, pitch terisi untuk lapisan bernada', () => {
    const ev = analysis.events;
    for (let i = 1; i < ev.length; i++) expect(ev[i]!.t).toBeGreaterThanOrEqual(ev[i - 1]!.t);
    const layers = new Set(ev.map((e) => e.layer));
    expect([...layers].sort()).toEqual(['bass', 'chord', 'hat', 'kick', 'lead', 'snare']);
    for (const e of ev) {
      if (e.layer === 'kick') expect(e.band).toBe(0);
      if (e.layer === 'snare') expect(e.band).toBe(2);
      if (e.layer === 'hat') expect(e.band).toBe(3);
      if (e.layer === 'bass' || e.layer === 'lead' || e.layer === 'chord') {
        expect(e.pitch).toBeTypeOf('number');
      } else {
        expect(e.dur).toBe(0);
        expect(e.pitch).toBeUndefined();
      }
    }
    const chord = ev.find((e) => e.layer === 'chord')!;
    expect(chord.pitch).toBe(57);
    expect(chord.dur).toBeCloseTo(2, 9);
  });

  it('energi per ketukan dinormalisasi 0 sampai 1 dengan puncak 1', () => {
    expect(analysis.energy).toHaveLength(analysis.beats.length);
    expect(Math.max(...analysis.energy)).toBe(1);
    for (const e of analysis.energy) {
      expect(e).toBeGreaterThanOrEqual(0);
      expect(e).toBeLessThanOrEqual(1);
    }
    // Pembuka hanya kick, Reff penuh: energi Reff lebih tinggi.
    expect(analysis.energy[5]!).toBeGreaterThan(analysis.energy[1]!);
  });

  it('origin dan generator komposisi', () => {
    expect(analysis.origin).toBe('komposisi');
    expect(analysis.generator).toBe('komposisi@1');
    expect(analysis.version).toBe(1);
  });

  it('deterministik', () => {
    expect(JSON.stringify(buildSongAnalysis(song))).toBe(JSON.stringify(analysis));
  });
});
