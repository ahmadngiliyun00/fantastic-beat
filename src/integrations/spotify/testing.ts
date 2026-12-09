// Pembantu khusus tes: fetch palsu yang mencatat permintaan. Tidak diimpor kode produksi.

export interface RecordedRequest {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: string | null;
}

export type FakeHandler = (req: RecordedRequest) => Response | Promise<Response>;

export interface FakeFetch {
  fetch: typeof fetch;
  requests: RecordedRequest[];
  /** Tambah jawaban berurutan; jawaban terakhir dipakai ulang bila antrean habis. */
  queue(...handlers: Array<FakeHandler | Response>): void;
}

export function json(
  status: number,
  body: unknown,
  headers: Record<string, string> = {},
): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  });
}

export function noContent(): Response {
  return new Response(null, { status: 204 });
}

export function createFakeFetch(): FakeFetch {
  const requests: RecordedRequest[] = [];
  const handlers: FakeHandler[] = [];
  let last: FakeHandler | null = null;
  const fakeFetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const headers: Record<string, string> = {};
    new Headers(init?.headers).forEach((v, k) => (headers[k] = v));
    const req: RecordedRequest = {
      url: typeof input === 'string' ? input : input instanceof URL ? input.href : input.url,
      method: init?.method ?? 'GET',
      headers,
      body: typeof init?.body === 'string' ? init.body : init?.body ? String(init.body) : null,
    };
    requests.push(req);
    const handler = handlers.shift() ?? last;
    if (handler === null) throw new Error('fetch palsu tidak punya jawaban');
    last = handler;
    return handler(req);
  };
  return {
    fetch: fakeFetch as typeof fetch,
    requests,
    queue(...items) {
      for (const item of items) {
        handlers.push(item instanceof Response ? () => item.clone() : item);
      }
    },
  };
}

export interface FakeTimers {
  perfNow: () => number;
  setTimer: (cb: () => void, ms: number) => number;
  clearTimer: (id: ReturnType<typeof setTimeout> | number) => void;
  pending: () => number;
  /** Memajukan jam palsu dan menjalankan timer yang jatuh tempo, sambil memberi waktu promise. */
  advance: (ms: number) => Promise<void>;
}

export async function flushMicrotasks(rounds = 10): Promise<void> {
  for (let k = 0; k < rounds; k += 1) await Promise.resolve();
}

export function fakeTimers(): FakeTimers {
  let perf = 0;
  const timers: Array<{ at: number; cb: () => void; id: number }> = [];
  let nextId = 1;
  return {
    perfNow: () => perf,
    setTimer: (cb, ms) => {
      const id = nextId++;
      timers.push({ at: perf + ms, cb, id });
      return id;
    },
    clearTimer: (id) => {
      const i = timers.findIndex((t) => t.id === id);
      if (i >= 0) timers.splice(i, 1);
    },
    pending: () => timers.length,
    async advance(ms) {
      const end = perf + ms;
      for (;;) {
        timers.sort((a, b) => a.at - b.at);
        const next = timers[0];
        if (next === undefined || next.at > end) break;
        timers.shift();
        perf = next.at;
        next.cb();
        await flushMicrotasks(5);
      }
      perf = end;
    },
  };
}
