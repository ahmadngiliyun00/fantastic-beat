import type { LaneCount } from './types';

// Warna lajur adalah sistem fungsional: hanya dipakai untuk nada dan gerbang (lihat DESIGN.md).
// Urutan dingin ke hangat dari kiri ke kanan; setiap warna punya simbol untuk mode buta warna.

export type LaneGlyph = 'segitiga' | 'bulat' | 'belah-ketupat' | 'kotak' | 'plus';

export interface LaneStyle {
  name: string;
  color: string;
  glyph: LaneGlyph;
}

const TOSKA: LaneStyle = { name: 'Toska', color: '#2EE6C5', glyph: 'segitiga' };
const LANGIT: LaneStyle = { name: 'Langit', color: '#4DA8FF', glyph: 'bulat' };
const ANGGREK: LaneStyle = { name: 'Anggrek', color: '#C77DFF', glyph: 'belah-ketupat' };
const KORAL: LaneStyle = { name: 'Koral', color: '#FF6B5A', glyph: 'kotak' };
const EMAS: LaneStyle = { name: 'Emas', color: '#FFC53D', glyph: 'plus' };

export const LANE_STYLES: Readonly<Record<LaneCount, readonly LaneStyle[]>> = {
  4: [TOSKA, LANGIT, KORAL, EMAS],
  5: [TOSKA, LANGIT, ANGGREK, KORAL, EMAS],
};

/** Palet antarmuka. Nilai harus sama dengan DESIGN.md. */
export const UI_COLORS = {
  malamOrbit: '#070B1A',
  lambung: '#10172E',
  garis: '#24304F',
  teks: '#EAF2FF',
  teksKedua: '#A9B6D3',
  aurora: '#2EE6C5',
  emas: '#FFC53D',
  koral: '#FF6B5A',
} as const;
