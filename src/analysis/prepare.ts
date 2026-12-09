import { ANALYSIS_RATE, downmix } from './dsp/resample';

export type OfflineContextFactory = (
  channels: number,
  length: number,
  sampleRate: number,
) => OfflineAudioContext;

export interface PreparedAudio {
  pcm: Float32Array;
  sampleRate: number;
}

function browserFactory(): OfflineContextFactory | null {
  if (typeof OfflineAudioContext === 'undefined') return null;
  return (channels, length, sampleRate) => new OfflineAudioContext(channels, length, sampleRate);
}

/**
 * Downmix dan resample ke 22.050 Hz mono lewat OfflineAudioContext (06 bagian 4.1), supaya
 * dikerjakan mesin audio browser. Bila browser menolak laju itu, kirim downmix di laju asli
 * dan worker memakai resampler murni.
 */
export async function prepareAudio(
  buffer: AudioBuffer,
  factory: OfflineContextFactory | null = browserFactory(),
): Promise<PreparedAudio> {
  if (factory) {
    try {
      const length = Math.max(1, Math.round((buffer.length * ANALYSIS_RATE) / buffer.sampleRate));
      const context = factory(1, length, ANALYSIS_RATE);
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(context.destination);
      source.start();
      const rendered = await context.startRendering();
      // Salinan agar buffer bisa dipindahkan ke worker tanpa melepas memori milik AudioBuffer.
      return { pcm: rendered.getChannelData(0).slice(), sampleRate: ANALYSIS_RATE };
    } catch {
      // Jatuh ke jalur cadangan di bawah.
    }
  }
  const channels: Float32Array[] = [];
  for (let c = 0; c < buffer.numberOfChannels; c++) channels.push(buffer.getChannelData(c));
  return { pcm: downmix(channels), sampleRate: buffer.sampleRate };
}
