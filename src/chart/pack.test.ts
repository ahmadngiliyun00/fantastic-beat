import { describe, expect, it } from 'vitest';
import { AppError } from '../core/errors';
import type { ChartPack } from '../core/services';
import type { SongAnalysis } from '../core/types';
import { exportPack, importPack } from './pack';

function sampleAnalysis(): SongAnalysis {
  return {
    version: 1,
    durationSec: 4,
    tempo: [{ t: 0, bpm: 120 }],
    beats: [0.5, 1, 1.5, 2, 2.5, 3, 3.5],
    downbeats: [0.5, 2.5],
    beatsPerBar: 4,
    sections: [{ t: 0, label: 'Bagian 1' }],
    events: [
      { t: 0.5, dur: 0.45, layer: 'bass', strength: 0.9, pitch: 40, band: 0 },
      { t: 0.5, dur: 0, layer: 'onset', strength: 1, band: 0 },
      { t: 1, dur: 0, layer: 'onset', strength: 0.7, band: 2 },
      { t: 1.5, dur: 0.45, layer: 'bass', strength: 0.8, pitch: 43, band: 0 },
    ],
    energy: [0.8, 0.6, 0.7, 0.6, 0.8, 0.6, 0.7],
    origin: 'analisis',
    generator: 'analisis@1',
  };
}

function samplePack(): ChartPack {
  return {
    format: 'fantastic-beat-pack',
    version: 1,
    songId: 'lokal:0123456789abcdef0123456789abcdef01234567',
    title: 'Contoh Lagu',
    artist: 'Contoh Artis',
    analysis: sampleAnalysis(),
  };
}

/** Mengubah paket mentah lewat fungsi lalu mengembalikan galat impornya. */
function importError(mutate: (raw: Record<string, unknown>) => void): AppError {
  const raw = JSON.parse(exportPack(samplePack())) as Record<string, unknown>;
  mutate(raw);
  try {
    importPack(JSON.stringify(raw));
  } catch (e) {
    if (e instanceof AppError) return e;
    throw e;
  }
  throw new Error('impor seharusnya gagal');
}

function analysisOf(raw: Record<string, unknown>): Record<string, unknown> {
  return raw.analysis as Record<string, unknown>;
}

describe('exportPack', () => {
  it('menulis JSON ringkas tanpa spasi berlebih', () => {
    const json = exportPack(samplePack());
    expect(json).not.toMatch(/\n/);
    expect(json.startsWith('{"format":"fantastic-beat-pack","version":1')).toBe(true);
  });
});

describe('importPack', () => {
  it('pulang-pergi mempertahankan isi, origin menjadi impor, generator dipertahankan', () => {
    const pack = importPack(exportPack(samplePack()));
    expect(pack.songId).toBe(samplePack().songId);
    expect(pack.analysis.origin).toBe('impor');
    expect(pack.analysis.generator).toBe('analisis@1');
    expect(pack.analysis.events).toEqual(sampleAnalysis().events);
    expect(pack.analysis.beats).toEqual(sampleAnalysis().beats);
  });

  it('mengabaikan kolom tak dikenal', () => {
    const raw = JSON.parse(exportPack(samplePack())) as Record<string, unknown>;
    raw.extra = 'x';
    analysisOf(raw).rahasia = 42;
    const pack = importPack(JSON.stringify(raw));
    expect('extra' in pack).toBe(false);
    expect('rahasia' in pack.analysis).toBe(false);
  });

  it('JSON rusak ditolak dengan AppError paket-rusak berbahasa Indonesia', () => {
    try {
      importPack('{bukan json');
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(AppError);
      expect((e as AppError).code).toBe('paket-rusak');
      expect((e as AppError).message).toMatch(/JSON/);
    }
  });

  it('menolak berkas lebih dari 5 MB', () => {
    const big = ' '.repeat(5 * 1024 * 1024 + 1);
    expect(() => importPack(big)).toThrowError(/5 MB/);
  });

  it.each([
    ['format', (r: Record<string, unknown>) => (r.format = 'lain'), /format/],
    ['version', (r: Record<string, unknown>) => (r.version = 2), /versi/],
    ['songId', (r: Record<string, unknown>) => (r.songId = 'youtube:abc'), /songId/],
    ['title', (r: Record<string, unknown>) => (r.title = 5), /title/],
    [
      'analysis.version',
      (r: Record<string, unknown>) => (analysisOf(r).version = 2),
      /analysis\.version/,
    ],
    [
      'durationSec',
      (r: Record<string, unknown>) => (analysisOf(r).durationSec = 0),
      /analysis\.durationSec/,
    ],
    [
      'beats urut',
      (r: Record<string, unknown>) => (analysisOf(r).beats = [1, 0.5, 1.5, 2, 2.5, 3, 3.5]),
      /analysis\.beats/,
    ],
    [
      'downbeat di beats',
      (r: Record<string, unknown>) => (analysisOf(r).downbeats = [0.5, 2.6]),
      /analysis\.downbeats/,
    ],
    [
      'energy panjang',
      (r: Record<string, unknown>) => (analysisOf(r).energy = [0.5]),
      /analysis\.energy/,
    ],
    [
      'energy rentang',
      (r: Record<string, unknown>) => (analysisOf(r).energy = [2, 0, 0, 0, 0, 0, 0]),
      /analysis\.energy/,
    ],
    [
      'layer',
      (r: Record<string, unknown>) =>
        ((analysisOf(r).events as Array<Record<string, unknown>>)[0]!.layer = 'gong'),
      /layer/,
    ],
    [
      'pitch',
      (r: Record<string, unknown>) =>
        ((analysisOf(r).events as Array<Record<string, unknown>>)[0]!.pitch = 200),
      /pitch/,
    ],
    [
      'band',
      (r: Record<string, unknown>) =>
        ((analysisOf(r).events as Array<Record<string, unknown>>)[0]!.band = 4),
      /band/,
    ],
    [
      'strength',
      (r: Record<string, unknown>) =>
        ((analysisOf(r).events as Array<Record<string, unknown>>)[0]!.strength = 1.5),
      /strength/,
    ],
    [
      'events urut',
      (r: Record<string, unknown>) =>
        (analysisOf(r).events as Array<Record<string, unknown>>).reverse(),
      /analysis\.events/,
    ],
    ['tempo kosong', (r: Record<string, unknown>) => (analysisOf(r).tempo = []), /analysis\.tempo/],
    [
      'sections urut',
      (r: Record<string, unknown>) =>
        (analysisOf(r).sections = [
          { t: 2, label: 'B' },
          { t: 1, label: 'A' },
        ]),
      /analysis\.sections/,
    ],
    [
      'angka tak berhingga',
      (r: Record<string, unknown>) => (analysisOf(r).beatsPerBar = null),
      /analysis\.beatsPerBar/,
    ],
  ])('menolak kolom bermasalah: %s', (_name, mutate, pattern) => {
    const err = importError(mutate);
    expect(err.code).toBe('paket-rusak');
    expect(err.message).toMatch(pattern);
    expect(err.message).toMatch(/^Paket chart/);
  });
});
