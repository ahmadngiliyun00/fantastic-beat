import { describe, expect, it } from 'vitest';
import {
  AudioBuffer as NodeAudioBuffer,
  OfflineAudioContext as NodeOfflineContext,
} from 'node-web-audio-api';
import { prepareAudio, type OfflineContextFactory } from './prepare';

// node-web-audio-api mengikuti spesifikasi Web Audio, tetapi tipenya bukan tipe DOM, jadi perlu dikonversi.
const nodeFactory: OfflineContextFactory = (channels, length, sampleRate) =>
  new NodeOfflineContext(channels, length, sampleRate) as unknown as OfflineAudioContext;

function stereoBuffer(sampleRate: number, seconds: number): AudioBuffer {
  const buffer = new NodeAudioBuffer({
    numberOfChannels: 2,
    length: sampleRate * seconds,
    sampleRate,
  });
  buffer.getChannelData(0).fill(0.6);
  buffer.getChannelData(1).fill(0.2);
  return buffer as unknown as AudioBuffer;
}

describe('menyiapkan audio di thread utama', () => {
  it('OfflineAudioContext merender mono 22.050 Hz hasil downmix', async () => {
    const prepared = await prepareAudio(stereoBuffer(44100, 1), nodeFactory);
    expect(prepared.sampleRate).toBe(22050);
    expect(prepared.pcm.length).toBe(22050);
    expect(prepared.pcm[10000]).toBeCloseTo(0.4, 5);
  });

  it('bila OfflineAudioContext 22.050 Hz ditolak, kirim downmix di laju asli untuk resampler murni', async () => {
    const refusing: OfflineContextFactory = () => {
      throw new DOMException('laju tidak didukung', 'NotSupportedError');
    };
    const prepared = await prepareAudio(stereoBuffer(48000, 1), refusing);
    expect(prepared.sampleRate).toBe(48000);
    expect(prepared.pcm.length).toBe(48000);
    expect(prepared.pcm[100]).toBeCloseTo(0.4, 5);
  });

  it('tanpa OfflineAudioContext global juga memakai jalur cadangan', async () => {
    const prepared = await prepareAudio(stereoBuffer(44100, 1), null);
    expect(prepared.sampleRate).toBe(44100);
  });
});
