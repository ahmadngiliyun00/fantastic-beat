import { AppError } from '../core/errors';
import { analyzePcm } from './dsp/analyze';
import type { AnalyzeRequest, WorkerResponse } from './protocol';

export type AnalyzeFn = typeof analyzePcm;

export const PESAN_ANALISIS_GAGAL =
  'Analisis lagu gagal. Coba lagu lain atau ulangi sebentar lagi.';

/** Isi worker tanpa bergantung pada global worker, supaya bisa diuji di Node. */
export function handleAnalyzeRequest(
  request: AnalyzeRequest,
  post: (response: WorkerResponse) => void,
  analyze: AnalyzeFn = analyzePcm,
): void {
  const { id } = request;
  try {
    const analysis = analyze(request.pcm, request.sampleRate, (stage, p) =>
      post({ type: 'progress', id, stage, p }),
    );
    post({ type: 'result', id, analysis });
  } catch (error) {
    if (error instanceof AppError) {
      post({ type: 'error', id, code: error.code, message: error.message });
    } else {
      post({ type: 'error', id, code: 'analisis-gagal', message: PESAN_ANALISIS_GAGAL });
    }
  }
}
