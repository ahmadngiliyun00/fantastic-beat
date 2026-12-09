import { AppError } from '../../core/errors';
import type { AnalysisStage, SongAnalysis } from '../../core/types';
import { tempoCurve, trackBeats, trimWeakBeats } from './beats';
import { chooseDownbeatPhase, downbeatsFromPhase } from './downbeat';
import { beatEnergy } from './energy';
import { buildEvents } from './events';
import { BAND_COUNT, computeSpectralFeatures, normalizeFlux, type BinRange } from './flux';
import { pickPeaks } from './peaks';
import { ANALYSIS_RATE, resample } from './resample';
import { sectionsFromDownbeats } from './sections';
import { parabolicOffset, percentile } from './stats';
import { estimateTempo, onsetEnvelope } from './tempo';
import { segmentBassNotes, trackPitch } from './yin';

/** Dinaikkan bila hasil algoritme berubah, supaya analisis tersimpan dihitung ulang. */
export const ANALYSIS_GENERATOR = 'analisis@1';
export const BEATS_PER_BAR = 4;
export const BARS_PER_SECTION = 8;
export const MIN_DURATION_SEC = 5;
/**
 * Koreksi lag onset: waktu tengah bingkai saat flux memuncak dikurangi waktu klik sebenarnya,
 * diukur pada uji klik T07: median selisih -6 ms pada klik 128 BPM, jadi waktu digeser +6 ms.
 */
export const ONSET_LAG_SEC = 0.006;

// Puncak di bawah -60 dBFS dianggap hening.
const SILENCE_PEAK = 0.001;
/**
 * Penyebut normalisasi flux tiap pita minimal 5 persen dari kepadatan flux pita terkuat
 * (per bin), supaya pita yang hampir kosong tidak dibesarkan menjadi onset palsu.
 */
const FLUX_FLOOR_RATIO = 0.05;
const BEAT_LOW_RADIUS_FRAMES = 2;

export type ProgressCallback = (stage: AnalysisStage, p: number) => void;

/** Rentang progres keseluruhan tiap tahap. 0 sampai 0,05 dipakai thread utama untuk menyiapkan. */
const STAGE_RANGE: Record<AnalysisStage, [number, number]> = {
  menyiapkan: [0, 0.05],
  spektrum: [0.05, 0.45],
  onset: [0.45, 0.5],
  tempo: [0.5, 0.55],
  ketukan: [0.55, 0.6],
  bass: [0.6, 0.9],
  bagian: [0.9, 1],
  selesai: [1, 1],
};

function hening(): AppError {
  return new AppError('analisis-gagal', 'Lagu ini terlalu hening untuk dianalisis.');
}

/**
 * Pipeline analisis murni (06 bagian 4): masukan PCM mono, keluaran SongAnalysis. Bila laju
 * bukan 22.050 Hz, sinyal diresample dengan resampler murni lebih dulu.
 */
export function analyzePcm(
  pcm: Float32Array,
  sampleRate: number,
  onProgress?: ProgressCallback,
): SongAnalysis {
  const report = (stage: AnalysisStage, fraction = 0): void => {
    if (!onProgress) return;
    const [from, to] = STAGE_RANGE[stage];
    onProgress(stage, from + (to - from) * Math.min(1, Math.max(0, fraction)));
  };

  const durationSec = pcm.length / sampleRate;
  if (!(durationSec >= MIN_DURATION_SEC)) {
    throw new AppError(
      'analisis-gagal',
      `Lagu terlalu pendek untuk dianalisis. Pilih lagu minimal ${MIN_DURATION_SEC} detik.`,
    );
  }
  let peak = 0;
  for (let i = 0; i < pcm.length; i++) peak = Math.max(peak, Math.abs(pcm[i] as number));
  if (peak < SILENCE_PEAK) throw hening();

  let signal = pcm;
  if (sampleRate !== ANALYSIS_RATE) {
    report('menyiapkan', 0.5);
    signal = resample(pcm, sampleRate, ANALYSIS_RATE);
  }

  report('spektrum');
  const features = computeSpectralFeatures(signal, ANALYSIS_RATE, (p) => report('spektrum', p));
  const { fps } = features;

  report('onset');
  const strength = normalizeBands(features.flux, features.binRanges);
  const onsets = strength.map((band) => pickPeaks(band));
  if (onsets.every((band) => band.length === 0)) throw hening();

  report('tempo');
  const env = onsetEnvelope(strength, fps);
  const tempo = estimateTempo(env, fps);

  report('ketukan');
  const onsetSum = sumBands(strength);
  const beatFrames = refineBeats(trackBeats(env, tempo.periodFrames), env);
  const beatStrength = beatFrames.map((f) => onsetSum[Math.round(f)] ?? 0);
  const keptFrames = trimWeakBeats(beatFrames, beatStrength);
  const beats = uniqueIncreasing(keptFrames.map((f) => Math.max(0, f / fps + ONSET_LAG_SEC)));
  if (beats.length < BEATS_PER_BAR) throw hening();
  const tempoPoints = tempoCurve(beats, BEATS_PER_BAR, tempo.bpm);

  report('bass');
  const pitchTrack = trackPitch(signal, ANALYSIS_RATE, (p) => report('bass', p));
  const lowOnsetTimes = [...(onsets[0] ?? []), ...(onsets[1] ?? [])]
    .sort((a, b) => a - b)
    .map((f) => Math.max(0, f / fps + ONSET_LAG_SEC));
  const bassNotes = segmentBassNotes(pitchTrack, lowOnsetTimes);

  report('bagian');
  const lowBand = strength[0] as Float32Array;
  const lowAtBeat = beats.map((t) => maxAround(lowBand, Math.round((t - ONSET_LAG_SEC) * fps)));
  const bassChanges = bassNotes
    .filter((n, i) => i === 0 || n.pitch !== bassNotes[i - 1]?.pitch)
    .map((n) => n.t);
  const phase = chooseDownbeatPhase(beats, lowAtBeat, bassChanges, BEATS_PER_BAR);
  const downbeats = downbeatsFromPhase(beats, phase, BEATS_PER_BAR);
  const sections = sectionsFromDownbeats(downbeats, BARS_PER_SECTION);
  const energy = beatEnergy(signal, ANALYSIS_RATE, beats);
  const firstTempo = tempoPoints[0]?.bpm ?? tempo.bpm;
  const events = buildEvents({
    fps,
    lagSec: ONSET_LAG_SEC,
    periodSec: 60 / firstTempo,
    onsets,
    strength,
    energy: features.energy,
    flatness: features.flatness,
    bassNotes,
  });

  report('selesai', 1);
  return {
    version: 1,
    durationSec,
    tempo: tempoPoints,
    beats,
    downbeats,
    beatsPerBar: BEATS_PER_BAR,
    sections,
    events,
    energy,
    origin: 'analisis',
    generator: ANALYSIS_GENERATOR,
  };
}

function normalizeBands(flux: Float32Array[], ranges: readonly BinRange[]): Float32Array[] {
  const density = flux.map((band, b) => {
    const [lo, hi] = ranges[b] as BinRange;
    return percentile(band, 99) / (hi - lo + 1);
  });
  const maxDensity = Math.max(...density);
  return flux.map((band, b) => {
    const [lo, hi] = ranges[b] as BinRange;
    return normalizeFlux(band, FLUX_FLOOR_RATIO * maxDensity * (hi - lo + 1));
  });
}

function sumBands(bands: readonly Float32Array[]): Float32Array {
  const n = bands[0]?.length ?? 0;
  const out = new Float32Array(n);
  for (let b = 0; b < BAND_COUNT; b++) {
    const band = bands[b];
    if (!band) continue;
    for (let i = 0; i < n; i++) out[i] = (out[i] as number) + (band[i] as number);
  }
  return out;
}

/** Menggeser ketukan ke puncak amplop terdekat dalam 1 bingkai dengan interpolasi parabola. */
function refineBeats(frames: readonly number[], env: Float32Array): number[] {
  return frames.map((f) => {
    let best = f;
    for (const candidate of [f - 1, f + 1]) {
      if (
        candidate >= 0 &&
        candidate < env.length &&
        (env[candidate] as number) > (env[best] as number)
      ) {
        best = candidate;
      }
    }
    if (best <= 0 || best >= env.length - 1) return best;
    return (
      best + parabolicOffset(env[best - 1] as number, env[best] as number, env[best + 1] as number)
    );
  });
}

function uniqueIncreasing(times: readonly number[]): number[] {
  const out: number[] = [];
  for (const t of times) {
    const last = out[out.length - 1];
    if (last === undefined || t > last) out.push(t);
  }
  return out;
}

function maxAround(values: Float32Array, center: number): number {
  let max = 0;
  const from = Math.max(0, center - BEAT_LOW_RADIUS_FRAMES);
  const to = Math.min(values.length - 1, center + BEAT_LOW_RADIUS_FRAMES);
  for (let i = from; i <= to; i++) max = Math.max(max, values[i] as number);
  return max;
}
