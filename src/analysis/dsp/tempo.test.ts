import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import { estimateTempo, onsetEnvelope, tempoWeight } from './tempo';

const FPS = 22050 / 256;

/** Kekuatan onset buatan: denyut di setiap ketukan ditambah derau kecil. */
function pulseTrain(bpm: number, seconds: number, opts: { offbeats?: boolean } = {}): Float32Array {
  const frames = Math.round(seconds * FPS);
  const out = new Float32Array(frames);
  const rng = createRng(7);
  for (let i = 0; i < frames; i++) out[i] = rng.next() * 0.05;
  const period = (60 / bpm) * FPS;
  for (let f = 20; f < frames; f += period) {
    out[Math.round(f)] = 1;
    if (opts.offbeats) {
      const half = Math.round(f + period / 2);
      if (half < frames) out[half] = 0.4;
    }
  }
  return out;
}

describe('tempo', () => {
  it('bobot persepsi berpusat di 0,5 detik dengan lebar 1,4 oktaf', () => {
    expect(tempoWeight(0.5)).toBeCloseTo(1, 10);
    expect(tempoWeight(1)).toBeCloseTo(Math.exp(-0.5 * (1 / 1.4) ** 2), 10);
    expect(tempoWeight(0.25)).toBeCloseTo(tempoWeight(1), 10);
  });

  it('amplop onset menjumlahkan pita, menghaluskan, dan membuang rata-rata setempat', () => {
    const a = new Float32Array(400);
    const b = new Float32Array(400);
    a[200] = 1;
    b[200] = 1;
    const env = onsetEnvelope([a, b], FPS);
    expect(env.length).toBe(400);
    let peak = 0;
    for (let i = 1; i < env.length; i++) if ((env[i] as number) > (env[peak] as number)) peak = i;
    expect(peak).toBe(200);
    expect(env[50] as number).toBeCloseTo(0, 3);
  });

  it.each([60, 90, 120, 128, 150, 180, 200])(
    'denyut %i BPM terdeteksi tanpa salah oktaf',
    (bpm) => {
      const env = onsetEnvelope([pulseTrain(bpm, 30)], FPS);
      const result = estimateTempo(env, FPS);
      expect(Math.abs(result.bpm - bpm)).toBeLessThan(1.5);
      expect(result.periodFrames).toBeCloseTo((60 / result.bpm) * FPS, 6);
    },
  );

  it('denyut 128 BPM dengan offbeat tetap 128 BPM', () => {
    const env = onsetEnvelope([pulseTrain(128, 30, { offbeats: true })], FPS);
    expect(Math.abs(estimateTempo(env, FPS).bpm - 128)).toBeLessThan(1.5);
  });

  it('amplop datar memberi tempo pusat 120 BPM', () => {
    expect(estimateTempo(new Float32Array(500), FPS).bpm).toBe(120);
  });
});
