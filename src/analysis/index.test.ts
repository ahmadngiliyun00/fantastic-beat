import { describe, expect, it } from 'vitest';
import { AppError } from '../core/errors';
import type { AnalysisStage, SongAnalysis } from '../core/types';
import { createAnalysisService, createAnalysisServiceWith, type AnalysisWorker } from './index';
import type { AnalyzeRequest, WorkerResponse } from './protocol';

const FAKE_ANALYSIS: SongAnalysis = {
  version: 1,
  durationSec: 2,
  tempo: [{ t: 0, bpm: 120 }],
  beats: [0.5, 1, 1.5],
  downbeats: [0.5],
  beatsPerBar: 4,
  sections: [{ t: 0, label: 'Bagian 1' }],
  events: [],
  energy: [0.5, 0.5, 0.5],
  origin: 'analisis',
  generator: 'analisis@1',
};

class FakeWorker implements AnalysisWorker {
  onmessage: ((event: MessageEvent<WorkerResponse>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  terminated = false;
  received: AnalyzeRequest | null = null;
  transfer: Transferable[] = [];

  constructor(private readonly script: (w: FakeWorker, req: AnalyzeRequest) => void) {}

  postMessage(message: AnalyzeRequest, transfer: Transferable[]): void {
    this.received = message;
    this.transfer = transfer;
    queueMicrotask(() => this.script(this, message));
  }

  emit(response: WorkerResponse): void {
    this.onmessage?.({ data: response } as MessageEvent<WorkerResponse>);
  }

  terminate(): void {
    this.terminated = true;
  }
}

// AudioBuffer asli tidak ada di Node; layanan hanya meneruskannya ke prepareAudio.
const FAKE_BUFFER = { duration: 2, length: 88200, sampleRate: 44100 } as unknown as AudioBuffer;
const PCM = new Float32Array(44100);

function setup(script: (w: FakeWorker, req: AnalyzeRequest) => void) {
  const workers: FakeWorker[] = [];
  const service = createAnalysisServiceWith({
    createWorker: () => {
      const worker = new FakeWorker(script);
      workers.push(worker);
      return worker;
    },
    prepareAudio: async () => ({ pcm: PCM, sampleRate: 22050 }),
  });
  return { service, workers };
}

describe('layanan analisis', () => {
  it('createAnalysisService mengembalikan AnalysisService', () => {
    expect(typeof createAnalysisService().analyze).toBe('function');
  });

  it('mengirim PCM 22.050 Hz ke worker sebagai transferable dan meneruskan progres', async () => {
    const { service, workers } = setup((w, req) => {
      w.emit({ type: 'progress', id: req.id, stage: 'tempo', p: 0.4 });
      w.emit({ type: 'progress', id: req.id + 100, stage: 'bass', p: 0.9 });
      w.emit({ type: 'result', id: req.id, analysis: FAKE_ANALYSIS });
    });
    const progress: Array<[AnalysisStage, number]> = [];
    const result = await service.analyze(FAKE_BUFFER, (s, p) => progress.push([s, p]));
    expect(result).toEqual(FAKE_ANALYSIS);
    expect(progress[0]?.[0]).toBe('menyiapkan');
    expect(progress).toContainEqual(['tempo', 0.4]);
    expect(progress).not.toContainEqual(['bass', 0.9]);
    const worker = workers[0] as FakeWorker;
    expect(worker.received?.sampleRate).toBe(22050);
    expect(worker.received?.pcm).toBe(PCM);
    expect(worker.transfer).toEqual([PCM.buffer]);
    expect(worker.terminated).toBe(true);
  });

  it('galat dari worker menjadi AppError dan worker dihentikan', async () => {
    const { service, workers } = setup((w, req) => {
      w.emit({
        type: 'error',
        id: req.id,
        code: 'analisis-gagal',
        message: 'Lagu terlalu hening.',
      });
    });
    await expect(service.analyze(FAKE_BUFFER)).rejects.toMatchObject({
      code: 'analisis-gagal',
      message: 'Lagu terlalu hening.',
    });
    expect(workers[0]?.terminated).toBe(true);
  });

  it('worker yang mogok menghasilkan AppError analisis-gagal berbahasa Indonesia', async () => {
    const { service, workers } = setup((w) => {
      w.onerror?.({ message: 'boom' } as ErrorEvent);
    });
    const error = await service.analyze(FAKE_BUFFER).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe('analisis-gagal');
    expect((error as AppError).message).toMatch(/analisis/i);
    expect(workers[0]?.terminated).toBe(true);
  });

  it('kegagalan menyiapkan audio menjadi AppError tanpa membuat worker', async () => {
    let created = 0;
    const service = createAnalysisServiceWith({
      createWorker: () => {
        created++;
        return new FakeWorker(() => undefined);
      },
      prepareAudio: async () => {
        throw new Error('tidak bisa render');
      },
    });
    await expect(service.analyze(FAKE_BUFFER)).rejects.toBeInstanceOf(AppError);
    expect(created).toBe(0);
  });

  it('buffer kosong ditolak', async () => {
    const { service } = setup(() => undefined);
    const empty = { duration: 0, length: 0, sampleRate: 44100 } as unknown as AudioBuffer;
    await expect(service.analyze(empty)).rejects.toMatchObject({ code: 'analisis-gagal' });
  });
});
