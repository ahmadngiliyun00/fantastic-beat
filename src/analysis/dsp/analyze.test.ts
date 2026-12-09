import { beforeAll, describe, expect, it } from 'vitest';
import type { AnalysisStage, MusicEvent, SongAnalysis } from '../../core/types';
import { AppError } from '../../core/errors';
import { ANALYSIS_GENERATOR, analyzePcm } from './analyze';
import { onsetFMeasure } from './metrics';
import { addClicks, addHat, addKick, addSineNote, gridTimes, renderTestSong } from './synthetic';

const SR = 22050;

/** Waktu onset gabungan semua lapisan perkusif, peristiwa yang berdekatan (30 ms) dianggap satu. */
function percussiveOnsetTimes(events: readonly MusicEvent[]): number[] {
  const times = events
    .filter((e) => e.layer !== 'bass')
    .map((e) => e.t)
    .sort((a, b) => a - b);
  const merged: number[] = [];
  for (const t of times) {
    const last = merged[merged.length - 1];
    if (last === undefined || t - last > 0.03) merged.push(t);
  }
  return merged;
}

function nearest(times: readonly number[], t: number): number {
  let best = Infinity;
  for (const x of times) best = Math.min(best, Math.abs(x - t));
  return best;
}

function expectValidShape(a: SongAnalysis, durationSec: number): void {
  expect(a.version).toBe(1);
  expect(a.origin).toBe('analisis');
  expect(a.generator).toBe('analisis@1');
  expect(a.durationSec).toBeCloseTo(durationSec, 3);
  expect(a.tempo.length).toBeGreaterThanOrEqual(1);
  expect(a.tempo[0]?.t).toBe(0);
  expect(a.beatsPerBar).toBe(4);
  expect(a.energy).toHaveLength(a.beats.length);
  for (let i = 1; i < a.beats.length; i++)
    expect(a.beats[i]).toBeGreaterThan(a.beats[i - 1] as number);
  for (const d of a.downbeats) expect(a.beats).toContain(d);
  for (let i = 1; i < a.events.length; i++) {
    expect(a.events[i]?.t).toBeGreaterThanOrEqual(a.events[i - 1]?.t as number);
  }
  for (const e of a.events) {
    expect(e.strength).toBeGreaterThanOrEqual(0);
    expect(e.strength).toBeLessThanOrEqual(1);
    expect(e.dur).toBeGreaterThanOrEqual(0);
    expect(e.t).toBeGreaterThanOrEqual(0);
  }
  for (const e of a.energy) {
    expect(e).toBeGreaterThanOrEqual(0);
    expect(e).toBeLessThanOrEqual(1);
  }
  expect(a.sections[0]).toEqual({ t: 0, label: 'Bagian 1' });
}

describe('analyzePcm pada klik 128 BPM', () => {
  const duration = 40;
  const clickTimes = gridTimes(128, 1.0, duration - 1);
  const pcm = new Float32Array(SR * duration);
  addClicks(pcm, SR, clickTimes);
  const stages: Array<[AnalysisStage, number]> = [];
  let analysis: SongAnalysis;
  beforeAll(() => {
    analysis = analyzePcm(pcm, SR, (stage, p) => stages.push([stage, p]));
  });

  it('bentuk SongAnalysis valid dengan origin analisis dan generator analisis@1', () => {
    expect(ANALYSIS_GENERATOR).toBe('analisis@1');
    expectValidShape(analysis, duration);
  });

  it('tempo terdeteksi 128 plus minus 1 BPM', () => {
    expect(Math.abs((analysis.tempo[0]?.bpm as number) - 128)).toBeLessThanOrEqual(1);
    expect(analysis.tempo).toHaveLength(1);
  });

  it('onset klik F-measure minimal 0,95 dalam jendela 50 ms', () => {
    const result = onsetFMeasure(clickTimes, percussiveOnsetTimes(analysis.events), 0.05);
    expect(result.f).toBeGreaterThanOrEqual(0.95);
  });

  it('ketukan jatuh di klik dalam 30 ms', () => {
    expect(analysis.beats.length).toBeGreaterThan(clickTimes.length * 0.95);
    for (const b of analysis.beats) expect(nearest(clickTimes, b)).toBeLessThan(0.03);
  });

  it('melaporkan progres per tahap berurutan sampai selesai', () => {
    const order: AnalysisStage[] = [
      'spektrum',
      'onset',
      'tempo',
      'ketukan',
      'bass',
      'bagian',
      'selesai',
    ];
    const seen = stages.map(([s]) => s).filter((s, i, all) => all.indexOf(s) === i);
    expect(seen).toEqual(order);
    for (let i = 1; i < stages.length; i++) {
      expect(stages[i]?.[1]).toBeGreaterThanOrEqual(stages[i - 1]?.[1] as number);
    }
    expect(stages[stages.length - 1]).toEqual(['selesai', 1]);
  });
});

describe('analyzePcm pada sinyal lain', () => {
  it('klik 128 BPM di 44,1 kHz memakai resampler murni dan tetap 128 BPM', () => {
    const rate = 44100;
    const clickTimes = gridTimes(128, 1.0, 29);
    const pcm = new Float32Array(rate * 30);
    addClicks(pcm, rate, clickTimes);
    const analysis = analyzePcm(pcm, rate);
    expect(Math.abs((analysis.tempo[0]?.bpm as number) - 128)).toBeLessThanOrEqual(1);
    expect(
      onsetFMeasure(clickTimes, percussiveOnsetTimes(analysis.events)).f,
    ).toBeGreaterThanOrEqual(0.95);
  });

  it('nada bass sinus terdeteksi dalam 1 semitone', () => {
    const duration = 24;
    const pcm = new Float32Array(SR * duration);
    const period = 60 / 100;
    const midis = [40, 43, 45, 47, 45, 43, 40, 36, 33, 38, 41, 48];
    const truth: Array<{ t: number; midi: number }> = [];
    addClicks(pcm, SR, gridTimes(100, 0.5, duration - 1), { amplitude: 0.2 });
    for (let i = 0, t = 0.5; t < duration - 1; i++, t += period) {
      const midi = midis[i % midis.length] as number;
      truth.push({ t, midi });
      addSineNote(pcm, SR, { t, dur: period * 0.9, midi, amplitude: 0.5 });
    }
    const analysis = analyzePcm(pcm, SR);
    const bass = analysis.events.filter((e) => e.layer === 'bass');
    let matched = 0;
    for (const note of truth) {
      const hit = bass.find((e) => Math.abs(e.t - note.t) < 0.05);
      if (hit && Math.abs((hit.pitch as number) - note.midi) <= 1) matched++;
    }
    expect(matched / truth.length).toBeGreaterThanOrEqual(0.9);
    for (const e of bass) {
      expect(e.band).toBe(0);
      expect(Number.isInteger(e.pitch)).toBe(true);
      expect(e.dur).toBeGreaterThan(0.3);
    }
  });

  it('pola drum: kick, snare, dan hat dikenali di lapisannya', () => {
    const bpm = 120;
    const duration = 30;
    const pcm = renderTestSong({ sampleRate: SR, durationSec: duration, bpm, bassMidis: [0] });
    // Bass MIDI 0 (8 Hz) praktis tak terdengar, jadi lagu ini hanya berisi drum.
    const analysis = analyzePcm(pcm, SR);
    expectValidShape(analysis, duration);
    expect(Math.abs((analysis.tempo[0]?.bpm as number) - bpm)).toBeLessThanOrEqual(1);
    const period = 60 / bpm;
    const kicks: number[] = [];
    const snares: number[] = [];
    let beat = 0;
    for (let t = 0.5; t < duration - period; t += period, beat++)
      (beat % 2 === 0 ? kicks : snares).push(t);
    const layerTimes = (layer: string): number[] =>
      analysis.events.filter((e) => e.layer === layer).map((e) => e.t);
    expect(onsetFMeasure(kicks, layerTimes('kick')).recall).toBeGreaterThanOrEqual(0.9);
    expect(onsetFMeasure(snares, layerTimes('snare')).recall).toBeGreaterThanOrEqual(0.9);
    const offbeatHats = kicks.concat(snares).map((t) => t + period / 2);
    expect(onsetFMeasure(offbeatHats, layerTimes('hat')).recall).toBeGreaterThanOrEqual(0.9);
    expect(layerTimes('bass')).toEqual([]);
  });

  it('kick di ketukan pertama tiap birama menentukan downbeat', () => {
    const bpm = 120;
    const duration = 30;
    const pcm = new Float32Array(SR * duration);
    const period = 60 / bpm;
    const barStarts: number[] = [];
    let beat = 0;
    // Birama dimulai di ketukan kedua agar fase 0 bukan jawaban kebetulan.
    for (let t = 0.5; t < duration - 1; t += period, beat++) {
      if (beat % 4 === 1) {
        addKick(pcm, SR, t);
        barStarts.push(t);
      }
      addHat(pcm, SR, t, beat + 3);
    }
    const analysis = analyzePcm(pcm, SR);
    expect(analysis.downbeats.length).toBeGreaterThan(10);
    for (const d of analysis.downbeats) expect(nearest(barStarts, d)).toBeLessThan(0.05);
  });

  it('audio hening atau terlalu pendek ditolak dengan AppError analisis-gagal', () => {
    const run = (pcm: Float32Array): unknown => {
      try {
        analyzePcm(pcm, SR);
        return null;
      } catch (error) {
        return error;
      }
    };
    for (const pcm of [new Float32Array(SR * 10), new Float32Array(SR)]) {
      const error = run(pcm);
      expect(error).toBeInstanceOf(AppError);
      expect((error as AppError).code).toBe('analisis-gagal');
    }
  });

  it('mengukur waktu analisis 4 menit audio sintetis di Node', () => {
    const duration = 240;
    const pcm = renderTestSong({ sampleRate: SR, durationSec: duration, bpm: 124 });
    const started = performance.now();
    const analysis = analyzePcm(pcm, SR);
    const elapsedMs = performance.now() - started;
    console.info(`[T07] analyzePcm 4 menit: ${elapsedMs.toFixed(0)} ms`);
    expectValidShape(analysis, duration);
    expect(Math.abs((analysis.tempo[0]?.bpm as number) - 124)).toBeLessThanOrEqual(1);
    // Anggaran desktop 10 detik (04-ARSITEKTUR bagian 9); batas tes dilonggarkan untuk mesin CI yang lambat.
    expect(elapsedMs).toBeLessThan(20000);
  }, 60000);
});
