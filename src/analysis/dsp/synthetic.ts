import { createRng } from '../../core/rng';

// Pembangkit sinyal uji. Dipakai tes dan pengukuran kinerja, bukan oleh pipeline analisis.

export interface SignalSpec {
  sampleRate: number;
  durationSec: number;
}

export function silence({ sampleRate, durationSec }: SignalSpec): Float32Array {
  return new Float32Array(Math.round(sampleRate * durationSec));
}

/** Waktu klik pada tempo tetap, mulai dari startSec sampai sebelum endSec. */
export function gridTimes(bpm: number, startSec: number, endSec: number): number[] {
  const period = 60 / bpm;
  const times: number[] = [];
  for (let t = startSec; t < endSec - 1e-9; t += period) times.push(t);
  return times;
}

/** Menambahkan klik derau pendek (peluruhan 3 ms) di setiap waktu. */
export function addClicks(
  target: Float32Array,
  sampleRate: number,
  times: readonly number[],
  opts: { amplitude?: number; seed?: number } = {},
): void {
  const amplitude = opts.amplitude ?? 0.8;
  const rng = createRng(opts.seed ?? 1);
  const length = Math.round(0.02 * sampleRate);
  const tau = 0.003 * sampleRate;
  for (const t of times) {
    const start = Math.round(t * sampleRate);
    for (let i = 0; i < length && start + i < target.length; i++) {
      const value = (rng.next() * 2 - 1) * amplitude * Math.exp(-i / tau);
      target[start + i] = (target[start + i] as number) + value;
    }
  }
}

export function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** Nada sinus dengan serangan 5 ms dan pelepasan 20 ms agar mirip petikan bass. */
export function addSineNote(
  target: Float32Array,
  sampleRate: number,
  note: { t: number; dur: number; midi: number; amplitude?: number },
): void {
  const amplitude = note.amplitude ?? 0.5;
  const freq = midiToHz(note.midi);
  const start = Math.round(note.t * sampleRate);
  const length = Math.round(note.dur * sampleRate);
  const attack = 0.005 * sampleRate;
  const release = 0.02 * sampleRate;
  for (let i = 0; i < length && start + i < target.length; i++) {
    const env = Math.min(1, i / attack, (length - i) / release);
    const value = amplitude * env * Math.sin((2 * Math.PI * freq * i) / sampleRate);
    target[start + i] = (target[start + i] as number) + value;
  }
}

/** Kick sintetis: sinus yang turun dari 150 ke 45 Hz dengan peluruhan cepat. */
export function addKick(
  target: Float32Array,
  sampleRate: number,
  t: number,
  amplitude = 0.9,
): void {
  const start = Math.round(t * sampleRate);
  const length = Math.round(0.25 * sampleRate);
  let phase = 0;
  for (let i = 0; i < length && start + i < target.length; i++) {
    const sec = i / sampleRate;
    const freq = 45 + 105 * Math.exp(-sec / 0.03);
    phase += (2 * Math.PI * freq) / sampleRate;
    const value = amplitude * Math.exp(-sec / 0.06) * Math.sin(phase);
    target[start + i] = (target[start + i] as number) + value;
  }
}

/** Snare sintetis: derau putih ditambah badan 200 Hz. */
export function addSnare(
  target: Float32Array,
  sampleRate: number,
  t: number,
  seed: number,
  amplitude = 0.5,
): void {
  const rng = createRng(seed);
  const start = Math.round(t * sampleRate);
  const length = Math.round(0.18 * sampleRate);
  for (let i = 0; i < length && start + i < target.length; i++) {
    const sec = i / sampleRate;
    const noise = (rng.next() * 2 - 1) * Math.exp(-sec / 0.05);
    const body = 0.5 * Math.sin(2 * Math.PI * 200 * sec) * Math.exp(-sec / 0.03);
    target[start + i] = (target[start + i] as number) + amplitude * (noise + body);
  }
}

/** Hi-hat sintetis: derau yang dilewatkan filter lolos-tinggi orde satu berulang. */
export function addHat(
  target: Float32Array,
  sampleRate: number,
  t: number,
  seed: number,
  amplitude = 0.25,
): void {
  const rng = createRng(seed);
  const start = Math.round(t * sampleRate);
  const length = Math.round(0.05 * sampleRate);
  let prevIn = 0;
  let a = 0;
  let b = 0;
  for (let i = 0; i < length && start + i < target.length; i++) {
    const x = rng.next() * 2 - 1;
    // Selisih berurutan dua kali menekan pita rendah dan tengah sehingga energinya di atas 4 kHz.
    const d1 = x - prevIn;
    const d2 = d1 - a;
    prevIn = x;
    a = d1;
    b = d2;
    const value = amplitude * 0.25 * b * Math.exp(-i / (0.01 * sampleRate));
    target[start + i] = (target[start + i] as number) + value;
  }
}

/** Lagu uji: kick di ketukan 1 dan 3, snare di 2 dan 4, hat tiap setengah ketukan, bass tiap ketukan. */
export function renderTestSong(opts: {
  sampleRate: number;
  durationSec: number;
  bpm: number;
  bassMidis?: readonly number[];
}): Float32Array {
  const { sampleRate, durationSec, bpm } = opts;
  const out = silence({ sampleRate, durationSec });
  const period = 60 / bpm;
  const bassMidis = opts.bassMidis ?? [40, 40, 43, 45, 38, 38, 43, 36];
  let beat = 0;
  for (let t = 0.5; t < durationSec - period; t += period, beat++) {
    if (beat % 2 === 0) addKick(out, sampleRate, t);
    else addSnare(out, sampleRate, t, beat + 1);
    addHat(out, sampleRate, t, beat * 2 + 7);
    addHat(out, sampleRate, t + period / 2, beat * 2 + 8, 0.15);
    const midi = bassMidis[beat % bassMidis.length] as number;
    addSineNote(out, sampleRate, { t, dur: period * 0.9, midi, amplitude: 0.3 });
  }
  return out;
}
