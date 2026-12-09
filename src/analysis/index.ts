import { AppError } from '../core/errors';
import type { AnalysisService } from '../core/services';
import type { AnalysisStage, SongAnalysis } from '../core/types';
import { prepareAudio, type PreparedAudio } from './prepare';
import type { AnalyzeRequest, WorkerResponse } from './protocol';
import { PESAN_ANALISIS_GAGAL } from './workerCore';

/** Bagian Worker yang dipakai layanan, supaya bisa diganti worker palsu di tes. */
export interface AnalysisWorker {
  onmessage: ((event: MessageEvent<WorkerResponse>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  postMessage(message: AnalyzeRequest, transfer: Transferable[]): void;
  terminate(): void;
}

export interface AnalysisServiceDeps {
  createWorker: () => AnalysisWorker;
  prepareAudio: (buffer: AudioBuffer) => Promise<PreparedAudio>;
}

/** Selesai menyiapkan di thread utama sama dengan awal rentang tahap spektrum di worker. */
const PREPARED_PROGRESS = 0.05;

export function createAnalysisService(): AnalysisService {
  return createAnalysisServiceWith({
    createWorker: () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
    prepareAudio: (buffer) => prepareAudio(buffer),
  });
}

export function createAnalysisServiceWith(deps: AnalysisServiceDeps): AnalysisService {
  let nextId = 1;

  return {
    async analyze(buffer, onProgress) {
      onProgress?.('menyiapkan', 0);
      if (!(buffer.length > 0) || !(buffer.duration > 0)) {
        throw new AppError(
          'analisis-gagal',
          'Berkas lagu kosong, tidak ada audio untuk dianalisis.',
        );
      }
      let prepared: PreparedAudio;
      try {
        prepared = await deps.prepareAudio(buffer);
      } catch (error) {
        throw new AppError('analisis-gagal', 'Audio lagu tidak bisa disiapkan untuk analisis.', {
          cause: error,
        });
      }
      onProgress?.('menyiapkan', PREPARED_PROGRESS);
      return runInWorker(deps, nextId++, prepared, onProgress);
    },
  };
}

function runInWorker(
  deps: AnalysisServiceDeps,
  id: number,
  prepared: PreparedAudio,
  onProgress?: (stage: AnalysisStage, p: number) => void,
): Promise<SongAnalysis> {
  return new Promise<SongAnalysis>((resolve, reject) => {
    let worker: AnalysisWorker;
    try {
      worker = deps.createWorker();
    } catch (error) {
      reject(new AppError('analisis-gagal', PESAN_ANALISIS_GAGAL, { cause: error }));
      return;
    }
    let settled = false;
    const finish = (action: () => void): void => {
      if (settled) return;
      settled = true;
      worker.onmessage = null;
      worker.onerror = null;
      worker.terminate();
      action();
    };

    worker.onmessage = (event) => {
      const message = event.data;
      if (message.id !== id) return;
      if (message.type === 'progress') {
        if (!settled) onProgress?.(message.stage, message.p);
      } else if (message.type === 'result') {
        finish(() => resolve(message.analysis));
      } else {
        finish(() => reject(new AppError(message.code, message.message)));
      }
    };
    worker.onerror = (event) => {
      finish(() => reject(new AppError('analisis-gagal', PESAN_ANALISIS_GAGAL, { cause: event })));
    };

    const request: AnalyzeRequest = {
      type: 'analyze',
      id,
      pcm: prepared.pcm,
      sampleRate: prepared.sampleRate,
    };
    try {
      worker.postMessage(request, [prepared.pcm.buffer]);
    } catch (error) {
      finish(() => reject(new AppError('analisis-gagal', PESAN_ANALISIS_GAGAL, { cause: error })));
    }
  });
}
