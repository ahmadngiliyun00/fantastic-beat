import { AppError } from '../core/errors';
import type { ChartPack } from '../core/services';
import type {
  ChartOrigin,
  EventLayer,
  MusicEvent,
  Section,
  SongAnalysis,
  TempoPoint,
} from '../core/types';
import { containsTime } from './quantize';

export const PACK_FORMAT = 'fantastic-beat-pack';
export const PACK_VERSION = 1;
const MAX_PACK_CHARS = 5 * 1024 * 1024;

const LAYERS: readonly EventLayer[] = ['kick', 'snare', 'hat', 'bass', 'lead', 'chord', 'onset'];
const ORIGINS: readonly ChartOrigin[] = ['komposisi', 'analisis', 'grid-ketuk', 'impor'];
const SONG_ID = /^(bawaan:[a-z0-9-]+|lokal:[0-9a-f]{40}|spotify:[A-Za-z0-9]+)$/;

function broken(detail: string): AppError {
  return new AppError('paket-rusak', `Paket chart tidak bisa dibuka: ${detail}`);
}

type Obj = Record<string, unknown>;

function isObj(value: unknown): value is Obj {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function obj(value: unknown, path: string): Obj {
  if (!isObj(value)) throw broken(`kolom ${path} harus berupa objek.`);
  return value;
}

function str(value: unknown, path: string): string {
  if (typeof value !== 'string') throw broken(`kolom ${path} harus berupa teks.`);
  return value;
}

function finite(value: unknown, path: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw broken(`kolom ${path} harus berupa angka berhingga.`);
  }
  return value;
}

function inRange(value: unknown, path: string, min: number, max: number): number {
  const n = finite(value, path);
  if (n < min || n > max) throw broken(`kolom ${path} harus di antara ${min} dan ${max}.`);
  return n;
}

function arr(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value)) throw broken(`kolom ${path} harus berupa daftar.`);
  return value;
}

function numbers(value: unknown, path: string): number[] {
  return arr(value, path).map((v, i) => finite(v, `${path}[${i}]`));
}

function requireAscending(values: readonly number[], path: string, strict: boolean): void {
  for (let i = 1; i < values.length; i++) {
    const a = values[i - 1] as number;
    const b = values[i] as number;
    if (strict ? b <= a : b < a) throw broken(`kolom ${path} tidak urut naik.`);
  }
}

function readEvent(value: unknown, path: string): MusicEvent {
  const e = obj(value, path);
  const layer = str(e.layer, `${path}.layer`);
  if (!LAYERS.includes(layer as EventLayer)) {
    throw broken(`kolom ${path}.layer bernilai "${layer}" yang tidak dikenal.`);
  }
  const event: MusicEvent = {
    t: finite(e.t, `${path}.t`),
    dur: inRange(e.dur, `${path}.dur`, 0, Number.MAX_VALUE),
    layer: layer as EventLayer,
    strength: inRange(e.strength, `${path}.strength`, 0, 1),
  };
  if (e.pitch !== undefined) {
    const pitch = inRange(e.pitch, `${path}.pitch`, 0, 127);
    event.pitch = pitch;
  }
  if (e.band !== undefined) {
    const band = inRange(e.band, `${path}.band`, 0, 3);
    if (!Number.isInteger(band))
      throw broken(`kolom ${path}.band harus bilangan bulat 0 sampai 3.`);
    event.band = band as 0 | 1 | 2 | 3;
  }
  return event;
}

function readAnalysis(value: unknown): SongAnalysis {
  const a = obj(value, 'analysis');
  if (a.version !== 1) throw broken('kolom analysis.version harus bernilai 1.');
  const durationSec = finite(a.durationSec, 'analysis.durationSec');
  if (durationSec <= 0) throw broken('kolom analysis.durationSec harus lebih dari 0.');

  const tempoRaw = arr(a.tempo, 'analysis.tempo');
  if (tempoRaw.length === 0) throw broken('kolom analysis.tempo harus berisi minimal satu titik.');
  const tempo: TempoPoint[] = tempoRaw.map((p, i) => {
    const o = obj(p, `analysis.tempo[${i}]`);
    return {
      t: finite(o.t, `analysis.tempo[${i}].t`),
      bpm: inRange(o.bpm, `analysis.tempo[${i}].bpm`, Number.MIN_VALUE, 1000),
    };
  });
  requireAscending(
    tempo.map((p) => p.t),
    'analysis.tempo',
    false,
  );

  const beats = numbers(a.beats, 'analysis.beats');
  requireAscending(beats, 'analysis.beats', true);
  const downbeats = numbers(a.downbeats, 'analysis.downbeats');
  requireAscending(downbeats, 'analysis.downbeats', true);
  const stray = downbeats.find((d) => !containsTime(beats, d));
  if (stray !== undefined) {
    throw broken(`kolom analysis.downbeats berisi ${stray} yang tidak ada di analysis.beats.`);
  }

  const beatsPerBar = finite(a.beatsPerBar, 'analysis.beatsPerBar');
  if (!Number.isInteger(beatsPerBar) || beatsPerBar < 1) {
    throw broken('kolom analysis.beatsPerBar harus bilangan bulat positif.');
  }

  const sections: Section[] = arr(a.sections, 'analysis.sections').map((s, i) => {
    const o = obj(s, `analysis.sections[${i}]`);
    return {
      t: finite(o.t, `analysis.sections[${i}].t`),
      label: str(o.label, `analysis.sections[${i}].label`),
    };
  });
  requireAscending(
    sections.map((s) => s.t),
    'analysis.sections',
    true,
  );

  const events = arr(a.events, 'analysis.events').map((e, i) =>
    readEvent(e, `analysis.events[${i}]`),
  );
  requireAscending(
    events.map((e) => e.t),
    'analysis.events',
    false,
  );

  const energy = numbers(a.energy, 'analysis.energy');
  if (energy.length !== beats.length) {
    throw broken(
      `kolom analysis.energy berisi ${energy.length} nilai, seharusnya ${beats.length} sesuai analysis.beats.`,
    );
  }
  energy.forEach((e, i) => inRange(e, `analysis.energy[${i}]`, 0, 1));

  const origin = str(a.origin, 'analysis.origin');
  if (!ORIGINS.includes(origin as ChartOrigin)) {
    throw broken(`kolom analysis.origin bernilai "${origin}" yang tidak dikenal.`);
  }
  const generator = str(a.generator, 'analysis.generator');

  return {
    version: 1,
    durationSec,
    tempo,
    beats,
    downbeats,
    beatsPerBar,
    sections,
    events,
    energy,
    // Paket dari luar selalu ditandai impor; generator dipertahankan sebagai jejak asal.
    origin: 'impor',
    generator,
  };
}

/** JSON ringkas paket chart, hanya kolom yang dikenal format versi 1. */
export function exportPack(pack: ChartPack): string {
  const a = pack.analysis;
  const clean: ChartPack = {
    format: PACK_FORMAT,
    version: PACK_VERSION,
    songId: pack.songId,
    title: pack.title,
    artist: pack.artist,
    analysis: {
      version: 1,
      durationSec: a.durationSec,
      tempo: a.tempo.map((p) => ({ t: p.t, bpm: p.bpm })),
      beats: [...a.beats],
      downbeats: [...a.downbeats],
      beatsPerBar: a.beatsPerBar,
      sections: a.sections.map((s) => ({ t: s.t, label: s.label })),
      events: a.events.map((e) => ({ ...e })),
      energy: [...a.energy],
      origin: a.origin,
      generator: a.generator,
    },
  };
  return JSON.stringify(clean);
}

/** Membaca dan memeriksa paket chart. Paket rusak ditolak dengan AppError 'paket-rusak'. */
export function importPack(json: string): ChartPack {
  if (json.length > MAX_PACK_CHARS) {
    throw broken('ukuran berkas lebih dari 5 MB.');
  }
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch (cause) {
    throw new AppError(
      'paket-rusak',
      'Paket chart tidak bisa dibuka: isinya bukan JSON yang sah.',
      {
        cause,
      },
    );
  }
  const root = obj(raw, 'paket');
  if (root.format !== PACK_FORMAT) {
    throw broken(
      'kolom format bukan "fantastic-beat-pack". Berkas ini bukan paket Fantastic Beat.',
    );
  }
  if (root.version !== PACK_VERSION) {
    throw broken(
      `versi paket ${String(root.version)} tidak dikenal. Versi yang didukung: ${PACK_VERSION}.`,
    );
  }
  const songId = str(root.songId, 'songId');
  if (!SONG_ID.test(songId)) {
    throw broken('kolom songId harus berbentuk bawaan:<id>, lokal:<sha1>, atau spotify:<trackId>.');
  }
  return {
    format: PACK_FORMAT,
    version: PACK_VERSION,
    songId,
    title: str(root.title, 'title'),
    artist: str(root.artist, 'artist'),
    analysis: readAnalysis(root.analysis),
  };
}
