import { describe, expect, it } from 'vitest';
import type { Chart, ChartNote, Difficulty, LaneCount } from '../core/types';
import { measureDensity, validateChart } from './validate';

const beats = Array.from({ length: 30 }, (_, i) => i * 0.5);

function makeChart(
  notes: Array<Omit<ChartNote, 'id'>>,
  opts: { difficulty?: Difficulty; laneCount?: LaneCount; songId?: string } = {},
): Chart {
  return {
    meta: {
      songId: opts.songId ?? 'bawaan:uji',
      title: 'Uji',
      artist: 'Fantastic Beat',
      durationSec: 14,
      difficulty: opts.difficulty ?? 'sedang',
      laneCount: opts.laneCount ?? 4,
      origin: 'komposisi',
      seed: 1,
    },
    notes: notes.map((n, id) => ({ id, ...n })),
    sections: [{ t: 0, label: 'Bagian 1' }],
    beats: [...beats],
    downbeats: beats.filter((_, i) => i % 4 === 0),
    energy: beats.map(() => 0.5),
  };
}

/** 25 nada tiap 0,4 s di 4 lajur bergantian: sah untuk Sedang. */
function baseNotes(): Array<Omit<ChartNote, 'id'>> {
  return Array.from({ length: 25 }, (_, i) => ({ t: 1 + 0.4 * i, lane: i % 4, dur: 0 }));
}

function codes(chart: Chart): string[] {
  return validateChart(chart).map((m) => m.slice(0, 3));
}

describe('validateChart', () => {
  it('chart sah tidak punya pelanggaran', () => {
    expect(validateChart(makeChart(baseNotes()))).toEqual([]);
  });

  it('pesan diawali kode aturan, nomor nada, dan waktu berkoma', () => {
    const notes = baseNotes();
    notes[1] = { ...notes[1], t: 1.1 } as Omit<ChartNote, 'id'>;
    const messages = validateChart(makeChart(notes));
    expect(messages.some((m) => /^V08 nada 1 \(1,100 s\): /.test(m))).toBe(true);
  });

  it('V01 urutan dan id', () => {
    const chart = makeChart(baseNotes());
    const [a, b] = [chart.notes[2] as ChartNote, chart.notes[3] as ChartNote];
    chart.notes[2] = { ...b, id: 2 };
    chart.notes[3] = { ...a, id: 3 };
    expect(codes(chart)).toContain('V01');
    const chart2 = makeChart(baseNotes());
    (chart2.notes[0] as ChartNote).id = 7;
    expect(codes(chart2)).toContain('V01');
  });

  it('V02 lajur di luar batas jumlah lajur dan batas tingkat', () => {
    const notes = baseNotes();
    notes[0] = { t: 1, lane: 4, dur: 0 };
    expect(codes(makeChart(notes))).toContain('V02');
    const easy = Array.from({ length: 15 }, (_, i) => ({ t: 1 + 0.6 * i, lane: i % 4, dur: 0 }));
    expect(codes(makeChart(easy, { difficulty: 'mudah' }))).toContain('V02');
  });

  it('V03 waktu di luar lagu dan lead-in Spotify', () => {
    const notes = baseNotes();
    notes[24] = { t: 13.8, lane: 0, dur: 0.5 };
    expect(codes(makeChart(notes))).toContain('V03');
    expect(codes(makeChart(baseNotes(), { songId: 'spotify:abc' }))).toContain('V03');
  });

  it('V04 dua nada di lajur dan waktu sama', () => {
    const notes = baseNotes();
    notes.splice(1, 0, { t: 1, lane: 0, dur: 0 });
    expect(codes(makeChart(notes))).toContain('V04');
  });

  it('V05 hold lebih pendek dari minimal', () => {
    const notes = baseNotes();
    notes[0] = { t: 1, lane: 0, dur: 0.2 };
    expect(codes(makeChart(notes))).toContain('V05');
  });

  it('V06 nada di lajur sama terlalu dekat setelah ujung hold', () => {
    const notes = [
      { t: 1, lane: 0, dur: 1.5 },
      { t: 2.6, lane: 0, dur: 0 },
      ...baseNotes().slice(5),
    ];
    expect(codes(makeChart(notes, { difficulty: 'sulit' }))).toContain('V06');
  });

  it('V07 nada lain selama hold di Sedang, tetapi boleh di Sulit', () => {
    const notes = [{ t: 1, lane: 0, dur: 1 }, { t: 1.5, lane: 1, dur: 0 }, ...baseNotes().slice(4)];
    expect(codes(makeChart(notes))).toContain('V07');
    expect(codes(makeChart(notes, { difficulty: 'sulit' }))).not.toContain('V07');
  });

  it('V09 nada ulang di lajur sama di bawah batas jack', () => {
    const notes = baseNotes();
    notes[1] = { t: 1.22, lane: 0, dur: 0 };
    expect(codes(makeChart(notes))).toContain('V09');
  });

  it('V10 terlalu banyak nada per waktu tekan', () => {
    const notes = baseNotes();
    notes.splice(1, 0, { t: 1, lane: 1, dur: 0 }, { t: 1, lane: 2, dur: 0 });
    expect(codes(makeChart(notes))).toContain('V10');
    const chord = baseNotes();
    chord.splice(1, 0, { t: 1, lane: 1, dur: 0 });
    expect(codes(makeChart(chord))).not.toContain('V10');
    expect(codes(makeChart(chord, { difficulty: 'mudah' }))).toContain('V10');
  });

  it('V11 kepadatan di luar target', () => {
    const sparse = Array.from({ length: 8 }, (_, i) => ({ t: 1 + 1.5 * i, lane: i % 4, dur: 0 }));
    expect(codes(makeChart(sparse))).toContain('V11');
    expect(codes(makeChart([]))).toContain('V11');
  });

  it('V12 hold melewati awal bagian', () => {
    const chart = makeChart(
      [
        { t: 1, lane: 0, dur: 1 },
        ...baseNotes()
          .slice(3)
          .map((n) => ({ ...n, lane: 1 + (n.lane % 3) })),
      ],
      { difficulty: 'sulit' },
    );
    chart.sections.push({ t: 1.5, label: 'Bagian 2' });
    expect(codes(chart)).toContain('V12');
  });

  it('V13 struktur ketukan, downbeat, bagian, dan energi', () => {
    const chart = makeChart(baseNotes());
    chart.energy.pop();
    expect(codes(chart)).toContain('V13');
    const chart2 = makeChart(baseNotes());
    chart2.downbeats.push(14.25);
    expect(codes(chart2)).toContain('V13');
    const chart3 = makeChart(baseNotes());
    chart3.energy[0] = 1.5;
    expect(codes(chart3)).toContain('V13');
  });

  it('V14 jumlah lajur, tingkat, dan angka tidak berhingga', () => {
    const chart = makeChart(baseNotes());
    (chart.meta as { laneCount: number }).laneCount = 6;
    expect(codes(chart)).toContain('V14');
    const chart2 = makeChart(baseNotes());
    (chart2.meta as { difficulty: string }).difficulty = 'super';
    expect(codes(chart2)).toContain('V14');
    const chart3 = makeChart(baseNotes());
    (chart3.notes[3] as ChartNote).t = Number.NaN;
    expect(codes(chart3)).toContain('V14');
  });
});

describe('measureDensity', () => {
  it('akor dihitung satu waktu tekan', () => {
    const notes = [
      { t: 1, lane: 0, dur: 0 },
      { t: 1, lane: 1, dur: 0 },
      { t: 2, lane: 0, dur: 0 },
      { t: 3, lane: 0, dur: 0 },
    ];
    expect(measureDensity(makeChart(notes))).toBeCloseTo(1.5);
  });

  it('jeda tanpa nada lebih dari 4 birama tidak dihitung', () => {
    // 4 birama pada 120 BPM = 8 s.
    const notes = [
      { t: 1, lane: 0, dur: 0 },
      { t: 2, lane: 1, dur: 0 },
      { t: 12, lane: 0, dur: 0 },
      { t: 13, lane: 1, dur: 0 },
    ];
    expect(measureDensity(makeChart(notes))).toBeCloseTo(2);
  });
});
