import { describe, expect, it } from 'vitest';
import { AppError } from '../core/errors';
import type { SongAnalysis } from '../core/types';
import type { WorkerResponse } from './protocol';
import { handleAnalyzeRequest } from './workerCore';

const FAKE_ANALYSIS: SongAnalysis = {
  version: 1,
  durationSec: 1,
  tempo: [{ t: 0, bpm: 120 }],
  beats: [0.5],
  downbeats: [0.5],
  beatsPerBar: 4,
  sections: [{ t: 0, label: 'Bagian 1' }],
  events: [],
  energy: [0.5],
  origin: 'analisis',
  generator: 'analisis@1',
};

describe('inti worker analisis', () => {
  it('meneruskan progres lalu hasil dengan id permintaan', () => {
    const posted: WorkerResponse[] = [];
    handleAnalyzeRequest(
      { type: 'analyze', id: 7, pcm: new Float32Array(4), sampleRate: 22050 },
      (r) => posted.push(r),
      (_pcm, rate, onProgress) => {
        expect(rate).toBe(22050);
        onProgress?.('tempo', 0.5);
        return FAKE_ANALYSIS;
      },
    );
    expect(posted).toEqual([
      { type: 'progress', id: 7, stage: 'tempo', p: 0.5 },
      { type: 'result', id: 7, analysis: FAKE_ANALYSIS },
    ]);
  });

  it('AppError diteruskan dengan kodenya, galat lain menjadi analisis-gagal', () => {
    const posted: WorkerResponse[] = [];
    const request = {
      type: 'analyze' as const,
      id: 1,
      pcm: new Float32Array(4),
      sampleRate: 22050,
    };
    handleAnalyzeRequest(
      request,
      (r) => posted.push(r),
      () => {
        throw new AppError('analisis-gagal', 'Lagu terlalu hening.');
      },
    );
    handleAnalyzeRequest(
      request,
      (r) => posted.push(r),
      () => {
        throw new RangeError('rusak');
      },
    );
    expect(posted[0]).toEqual({
      type: 'error',
      id: 1,
      code: 'analisis-gagal',
      message: 'Lagu terlalu hening.',
    });
    expect(posted[1]).toMatchObject({ type: 'error', id: 1, code: 'analisis-gagal' });
    expect((posted[1] as { message: string }).message).toMatch(/analisis/i);
  });
});
