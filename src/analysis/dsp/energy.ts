import { percentile } from './stats';

/** Bila rentang persentil 5 sampai 95 lebih sempit dari ini, kenyaringan dianggap rata. */
const FLAT_RANGE_DB = 1;
const SILENCE_DB = -120;

/**
 * Energi per ketukan (06 bagian 4.7): RMS pada [beat_i, beat_(i+1)) dalam dB, dinormalisasi
 * persentil 5 dan 95 seluruh ketukan, dipotong ke 0 sampai 1. Ketukan terakhir memakai selang
 * sampai akhir lagu atau satu periode, mana yang lebih pendek.
 */
export function beatEnergy(
  signal: Float32Array,
  sampleRate: number,
  beats: readonly number[],
): number[] {
  if (beats.length === 0) return [];
  const db: number[] = [];
  for (let i = 0; i < beats.length; i++) {
    const beat = beats[i] as number;
    const next = beats[i + 1];
    const prev = beats[i - 1];
    const period = prev !== undefined ? beat - prev : 0.5;
    const endSec = next ?? beat + period;
    const from = Math.max(0, Math.round(beat * sampleRate));
    const to = Math.min(signal.length, Math.max(from + 1, Math.round(endSec * sampleRate)));
    let sum = 0;
    for (let j = from; j < to; j++) sum += (signal[j] as number) ** 2;
    const rms = to > from ? Math.sqrt(sum / (to - from)) : 0;
    db.push(rms > 0 ? Math.max(SILENCE_DB, 20 * Math.log10(rms)) : SILENCE_DB);
  }
  const lo = percentile(db, 5);
  const hi = percentile(db, 95);
  if (hi - lo < FLAT_RANGE_DB) return db.map(() => 0.5);
  return db.map((v) => Math.min(1, Math.max(0, (v - lo) / (hi - lo))));
}
