import { describe, expect, it } from 'vitest';
import {
  STFT_FRAME,
  STFT_HOP,
  forEachMagnitudeFrame,
  frameCount,
  logMagnitudeSpectrogram,
} from './stft';

const SR = 22050;

describe('stft', () => {
  it('memakai bingkai 1.024 dan hop 256 sebagai nilai awal', () => {
    expect(STFT_FRAME).toBe(1024);
    expect(STFT_HOP).toBe(256);
  });

  it('jumlah bingkai menutup seluruh sinyal dengan bingkai berpusat', () => {
    expect(frameCount(0, 256)).toBe(0);
    expect(frameCount(1, 256)).toBe(1);
    expect(frameCount(256, 256)).toBe(1);
    expect(frameCount(257, 256)).toBe(2);
  });

  it('sinus beramplitudo A memberi puncak magnitudo sekitar A di bin frekuensinya', () => {
    const freq = 21.533203125 * 40; // tepat di bin 40
    const signal = Float32Array.from(
      { length: SR },
      (_, i) => 0.5 * Math.sin((2 * Math.PI * freq * i) / SR),
    );
    let peakBin = -1;
    let peakValue = 0;
    forEachMagnitudeFrame(signal, {}, (n, mag) => {
      if (n !== 40) return;
      for (let k = 0; k < mag.length; k++) {
        if ((mag[k] as number) > peakValue) {
          peakValue = mag[k] as number;
          peakBin = k;
        }
      }
    });
    expect(peakBin).toBe(40);
    expect(peakValue).toBeCloseTo(0.5, 2);
  });

  it('spektrogram log berukuran bingkai kali 513 bin dan nol untuk hening', () => {
    const spec = logMagnitudeSpectrogram(new Float32Array(SR));
    expect(spec.bins).toBe(513);
    expect(spec.frames).toBe(frameCount(SR, 256));
    expect(spec.data.length).toBe(spec.frames * spec.bins);
    expect(Math.max(...spec.data)).toBe(0);
  });
});
