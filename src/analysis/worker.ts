import type { AnalyzeRequest, WorkerResponse } from './protocol';
import { handleAnalyzeRequest } from './workerCore';

// tsconfig memakai lib DOM, bukan WebWorker, jadi bentuk global worker yang dipakai ditulis sendiri.
interface WorkerScope {
  onmessage: ((event: MessageEvent<AnalyzeRequest>) => void) | null;
  postMessage(message: WorkerResponse): void;
}

const scope = self as unknown as WorkerScope;

scope.onmessage = (event) => {
  if (event.data?.type !== 'analyze') return;
  handleAnalyzeRequest(event.data, (response) => scope.postMessage(response));
};
