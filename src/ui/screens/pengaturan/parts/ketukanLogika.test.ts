import { describe, expect, it } from 'vitest';
import type { SongAnalysis } from '../../../../core/types';
import {
  bacaBpm,
  fasePadaBpm,
  formatDetik,
  geserAnalisis,
  hitungGeser,
  perkiraanGeserDetik,
  versiMungkinBeda,
} from './ketukanLogika';

function analisis(): SongAnalysis {
  return {
    version: 1,
    durationSec: 10,
    tempo: [{ t: 0, bpm: 120 }],
    beats: [0.2, 0.7, 1.2, 9.8],
    downbeats: [0.2, 9.8],
    beatsPerBar: 4,
    sections: [{ t: 0, label: 'Bagian 1' }],
    events: [
      { t: 0.2, dur: 0, layer: 'onset', strength: 1, band: 0 },
      { t: 9.8, dur: 0, layer: 'onset', strength: 0.5, band: 2 },
    ],
    energy: [0.6, 0.7, 0.8, 0.9],
    origin: 'analisis',
    generator: 'analisis@1',
  };
}

describe('perkiraanGeserDetik', () => {
  it('cocok dengan tabel 06 bagian 8.2 untuk 8, 16, dan 32 ketukan', () => {
    // sigma 20 ms, 120 BPM, lagu 3 menit.
    expect(perkiraanGeserDetik(20, 8, 120, 180)).toBeCloseTo(1.1, 1);
    expect(perkiraanGeserDetik(20, 16, 120, 180)).toBeCloseTo(0.39, 1);
    expect(perkiraanGeserDetik(20, 32, 120, 180)).toBeCloseTo(0.14, 1);
  });

  it('mengembalikan null bila ketukan terlalu sedikit atau masukan tidak sah', () => {
    expect(perkiraanGeserDetik(20, 1, 120, 180)).toBeNull();
    expect(perkiraanGeserDetik(20, 8, 0, 180)).toBeNull();
    expect(perkiraanGeserDetik(Number.NaN, 8, 120, 180)).toBeNull();
  });
});

describe('bacaBpm', () => {
  it('menerima koma dan titik, dibulatkan satu desimal', () => {
    expect(bacaBpm('118,5')).toBe(118.5);
    expect(bacaBpm(' 120.04 ')).toBe(120);
  });

  it('menolak di luar 40 sampai 250 dan teks bukan angka', () => {
    expect(bacaBpm('39,9')).toBeNull();
    expect(bacaBpm('251')).toBeNull();
    expect(bacaBpm('')).toBeNull();
    expect(bacaBpm('abc')).toBeNull();
    expect(bacaBpm('-100')).toBeNull();
  });

  it('menerima batas', () => {
    expect(bacaBpm('40')).toBe(40);
    expect(bacaBpm('250')).toBe(250);
  });
});

describe('fasePadaBpm', () => {
  it('menemukan awal grid dari ketukan yang rata', () => {
    const ketukan = [2.0, 2.5, 3.0, 3.5];
    const fase = fasePadaBpm(ketukan, 120);
    expect(fase?.firstBeatSec).toBeCloseTo(2, 6);
    expect(fase?.stabilityMs).toBeCloseTo(0, 6);
    expect(fase?.count).toBe(4);
  });

  it('tahan ketukan yang terlewat', () => {
    const fase = fasePadaBpm([1.0, 1.5, 2.5, 3.0], 120);
    expect(fase?.firstBeatSec).toBeCloseTo(1, 6);
  });

  it('melaporkan simpangan dalam ms', () => {
    const fase = fasePadaBpm([1.0, 1.52, 2.0, 2.48], 120);
    expect(fase?.stabilityMs).toBeGreaterThan(10);
    expect(fase?.stabilityMs).toBeLessThan(30);
  });

  it('kosong atau BPM tak sah menghasilkan null', () => {
    expect(fasePadaBpm([], 120)).toBeNull();
    expect(fasePadaBpm([1], 0)).toBeNull();
  });
});

describe('hitungGeser dan geserAnalisis', () => {
  it('geseran adalah median selisih ke ketukan analisis terdekat', () => {
    const geser = hitungGeser([0.25, 0.75, 1.26], [0.2, 0.7, 1.2]);
    expect(geser).toBeCloseTo(0.05, 6);
  });

  it('tanpa ketukan analisis tidak ada geseran', () => {
    expect(hitungGeser([1, 2], [])).toBe(0);
  });

  it('menggeser semua waktu dan menjaga energi sejajar dengan ketukan', () => {
    const hasil = geserAnalisis(analisis(), 0.3);
    expect(hasil.beats[0]).toBeCloseTo(0.5, 6);
    expect(hasil.downbeats[0]).toBeCloseTo(0.5, 6);
    expect(hasil.events[0]?.t).toBeCloseTo(0.5, 6);
    expect(hasil.energy).toHaveLength(hasil.beats.length);
    expect(hasil.sections[0]?.t).toBe(0);
    expect(hasil.tempo[0]?.t).toBe(0);
  });

  it('membuang ketukan yang jatuh di luar lagu bersama energinya', () => {
    const hasil = geserAnalisis(analisis(), 0.5);
    expect(hasil.beats).not.toContain(10.3);
    expect(hasil.beats).toHaveLength(3);
    expect(hasil.energy).toEqual([0.6, 0.7, 0.8]);
    expect(hasil.events).toHaveLength(1);
  });

  it('tidak mengubah masukan', () => {
    const awal = analisis();
    geserAnalisis(awal, -0.1);
    expect(awal).toEqual(analisis());
  });
});

describe('versiMungkinBeda', () => {
  const dasar = { durasiBerkasSec: 200, durasiSpotifySec: 200, bpmKetukan: 120, bpmAnalisis: 120 };

  it('versi yang sama tidak diperingatkan', () => {
    expect(versiMungkinBeda(dasar)).toBe(false);
  });

  it('durasi berbeda lebih dari 2 detik diperingatkan', () => {
    expect(versiMungkinBeda({ ...dasar, durasiBerkasSec: 202.5 })).toBe(true);
    expect(versiMungkinBeda({ ...dasar, durasiBerkasSec: 201.9 })).toBe(false);
  });

  it('BPM berbeda lebih dari 1 persen diperingatkan', () => {
    expect(versiMungkinBeda({ ...dasar, bpmKetukan: 121.5 })).toBe(true);
    expect(versiMungkinBeda({ ...dasar, bpmKetukan: 120.9 })).toBe(false);
  });
});

describe('formatDetik', () => {
  it('memakai koma desimal', () => {
    expect(formatDetik(0.44)).toBe('0,4');
  });
});
