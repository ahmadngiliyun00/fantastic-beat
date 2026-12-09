export const INSTRUMENTS = [
  'kick',
  'snare',
  'clap',
  'hat',
  'openhat',
  'crash',
  'bass',
  'pad',
  'lead',
  'arp',
] as const;
export type Instrument = (typeof INSTRUMENTS)[number];

/** Satu not siap render, waktu dalam detik waktu-lagu. */
export interface SynthNote {
  t: number;
  dur: number;
  instrument: Instrument;
  /** 0 sampai 1. */
  velocity: number;
  /** Nomor MIDI. Kosong untuk perkusi; untuk pad berisi semua nada akor dengan root di depan. */
  pitches: readonly number[];
}

/** Warna suara per lagu. */
export interface ToneSettings {
  bass: 'saw' | 'square' | 'reese' | 'sub';
  /** Frekuensi potong dasar filter bass, Hz. */
  bassCutoff: number;
  /** Resonansi filter bass; tinggi memberi bunyi funk yang "menggigit". */
  bassResonance: number;
  lead: 'square' | 'sawtooth' | 'triangle';
  leadCutoff: number;
  arp: 'square' | 'sawtooth' | 'triangle';
  /** Kirim reverb 0 sampai 1. */
  reverb: number;
  /** Panjang ekor reverb, detik. */
  roomSec: number;
  /** Umpan balik gema lead 0 sampai 0,6. */
  echo: number;
  /** Jarak gema dalam ketukan. */
  echoBeats: number;
}
