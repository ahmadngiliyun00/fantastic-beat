import { describe, expect, it } from 'vitest';
import { OfflineAudioContext as NodeOffline } from 'node-web-audio-api';
import { SONGS } from '../../songs/catalog';
import { buildSongAnalysis, songDurationSec, toSynthNotes } from '../../songs/sequencer';
import { impulseSamples } from './impulse';
import {
  SONG_SAMPLE_RATE,
  peakOf,
  renderSynth,
  softClipCurve,
  type OfflineContextFactory,
} from './render';

const factory: OfflineContextFactory = (channels, length, sampleRate) =>
  new NodeOffline(channels, length, sampleRate) as unknown as OfflineAudioContext;

const CHUNK_SEC = 6;

function rmsOf(data: Float32Array): number {
  let sum = 0;
  for (const v of data) sum += v * v;
  return Math.sqrt(sum / data.length);
}

async function renderChunk(index: number) {
  const song = SONGS[index]!;
  const composition = song.compose();
  const analysis = buildSongAnalysis(composition);
  // Potongan dari awal Reff pertama: bagian terpadat, paling rawan clipping.
  const from = analysis.sections.find((s) => s.label.startsWith('Reff'))!.t;
  return renderSynth(
    {
      notes: toSynthNotes(composition),
      durationSec: songDurationSec(composition),
      bpm: composition.bpm,
      tone: composition.tone,
      seed: song.seed,
      fromSec: from,
      toSec: from + CHUNK_SEC,
    },
    factory,
  );
}

describe('render sintesis lagu bawaan', () => {
  SONGS.forEach((song, index) => {
    it(`${song.id}: potongan Reff stereo 44,1 kHz, tidak hening, puncak di bawah 1,0`, async () => {
      const buffer = await renderChunk(index);
      expect(buffer.numberOfChannels).toBe(2);
      expect(buffer.sampleRate).toBe(SONG_SAMPLE_RATE);
      expect(buffer.duration).toBeCloseTo(CHUNK_SEC, 2);
      const left = buffer.getChannelData(0);
      const right = buffer.getChannelData(1);
      expect(rmsOf(left)).toBeGreaterThan(0.05);
      expect(rmsOf(right)).toBeGreaterThan(0.05);
      expect(peakOf(buffer)).toBeLessThan(1);
      // Pan dan reverb membuat kanal kiri dan kanan berbeda.
      let diff = 0;
      for (let i = 0; i < left.length; i++) diff += Math.abs(left[i]! - right[i]!);
      expect(diff / left.length).toBeGreaterThan(0.001);
    });
  });

  it('deterministik: render ulang menghasilkan sampel yang sama', async () => {
    const a = await renderChunk(2);
    const b = await renderChunk(2);
    const x = a.getChannelData(0);
    const y = b.getChannelData(0);
    let maxDiff = 0;
    for (let i = 0; i < x.length; i++) maxDiff = Math.max(maxDiff, Math.abs(x[i]! - y[i]!));
    expect(maxDiff).toBeLessThan(1e-6);
  });

  it('kurva pembatas lunak monoton dan tidak pernah mencapai 1', () => {
    const curve = softClipCurve();
    for (let i = 1; i < curve.length; i++) expect(curve[i]!).toBeGreaterThanOrEqual(curve[i - 1]!);
    expect(Math.max(...Array.from(curve, Math.abs))).toBeLessThan(0.95);
    expect(curve[(curve.length - 1) / 2]).toBeCloseTo(0, 6);
  });

  it('impuls reverb buatan berbenih dan meluruh', () => {
    const a = impulseSamples(8000, 1, 5, 0);
    const b = impulseSamples(8000, 1, 5, 0);
    const other = impulseSamples(8000, 1, 5, 1);
    expect(a).toEqual(b);
    expect(a).not.toEqual(other);
    const head = rmsOf(a.subarray(100, 1100));
    const tail = rmsOf(a.subarray(a.length - 1000));
    expect(tail).toBeLessThan(head * 0.05);
  });
});
