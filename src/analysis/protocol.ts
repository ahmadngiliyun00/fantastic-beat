import type { ErrorCode } from '../core/errors';
import type { AnalysisStage, SongAnalysis } from '../core/types';

/** Pesan thread utama ke worker. pcm dipindahkan sebagai transferable. */
export interface AnalyzeRequest {
  type: 'analyze';
  id: number;
  pcm: Float32Array;
  sampleRate: number;
}

export type WorkerResponse =
  | { type: 'progress'; id: number; stage: AnalysisStage; p: number }
  | { type: 'result'; id: number; analysis: SongAnalysis }
  | { type: 'error'; id: number; code: ErrorCode; message: string };
