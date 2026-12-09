import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PlatformService } from '../core/services';
import { AppError } from '../core/errors';
import { createAudioService, createAudioServiceWith, type AudioEnv } from './index';

// AudioContext palsu secukupnya: parameter mencatat nilai, node mencatat sambungan.
function fakeParam(value = 1) {
  return {
    value,
    setValueAtTime(v: number) {
      this.value = v;
      return this;
    },
    linearRampToValueAtTime() {
      return this;
    },
    exponentialRampToValueAtTime() {
      return this;
    },
    setTargetAtTime() {
      return this;
    },
  };
}

interface FakeNode {
  kind: string;
  outputs: FakeNode[];
  connect(target: FakeNode): FakeNode;
  disconnect(): void;
}

function fakeNode(kind: string, extra: Record<string, unknown> = {}): FakeNode {
  const node: FakeNode = {
    kind,
    outputs: [],
    connect(target) {
      node.outputs.push(target);
      return target;
    },
    disconnect() {
      node.outputs = [];
    },
  };
  return Object.assign(node, extra);
}

function fakeContext() {
  const created: FakeNode[] = [];
  const track = <T extends FakeNode>(n: T): T => {
    created.push(n);
    return n;
  };
  const ctx = {
    currentTime: 3,
    outputLatency: 0.04,
    baseLatency: 0.01,
    state: 'suspended' as AudioContextState,
    resumeCalls: 0,
    destination: fakeNode('destination'),
    async resume() {
      ctx.resumeCalls++;
      ctx.state = 'running';
    },
    createGain: () => track(fakeNode('gain', { gain: fakeParam() })),
    createStereoPanner: () => track(fakeNode('panner', { pan: fakeParam(0) })),
    createOscillator: () =>
      track(
        fakeNode('osc', {
          type: 'sine',
          frequency: fakeParam(440),
          start() {},
          stop() {},
        }),
      ),
    createBuffer: (channels: number, length: number, sampleRate: number) => ({
      numberOfChannels: channels,
      length,
      sampleRate,
      duration: length / sampleRate,
    }),
    createBufferSource: () =>
      track(
        fakeNode('source', {
          buffer: null,
          playbackRate: fakeParam(),
          onended: null,
          starts: [] as Array<[number, number]>,
          start(this: { starts: Array<[number, number]> }, when = 0, offset = 0) {
            this.starts.push([when, offset]);
          },
          stop() {},
        }),
      ),
    decodeAudioData: vi.fn(async (data: ArrayBuffer) => {
      if (data.byteLength === 0) throw new DOMException('rusak', 'EncodingError');
      return { duration: 12, numberOfChannels: 2 } as AudioBuffer;
    }),
  };
  return { ctx, created };
}

function fakePlatform() {
  const modes: string[] = [];
  const platform = {
    setAudioSessionMode: (m: 'mandiri' | 'campur') => modes.push(m),
  } as unknown as PlatformService;
  return { platform, modes };
}

function setup() {
  const fake = fakeContext();
  const { platform, modes } = fakePlatform();
  const clock = { perf: 5000 };
  let timer: (() => void) | null = null;
  const contexts: unknown[] = [];
  const env: AudioEnv = {
    createContext: () => {
      contexts.push(fake.ctx);
      return fake.ctx as unknown as AudioContext;
    },
    perfNow: () => clock.perf,
    setTimer: (cb) => {
      timer = cb;
      return 1;
    },
    clearTimer: () => {
      timer = null;
    },
  };
  const audio = createAudioServiceWith(platform, env);
  const gains = () => fake.created.filter((n) => n.kind === 'gain');
  return { audio, fake, modes, clock, contexts, gains, tick: () => timer?.() };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('layanan audio', () => {
  it('konteks belum ada sebelum unlock; unlock membuat satu konteks dan melanjutkannya', async () => {
    const { audio, fake, contexts } = setup();
    expect(audio.context).toBeNull();
    await Promise.all([audio.unlock(), audio.unlock()]);
    await audio.unlock();
    expect(contexts).toHaveLength(1);
    expect(audio.context).toBe(fake.ctx);
    expect(fake.ctx.state).toBe('running');
    // Bus musik dan efek tersambung ke speaker.
    const toDestination = fake.created.filter((n) => n.outputs.includes(fake.ctx.destination));
    expect(toDestination.length).toBeGreaterThanOrEqual(2);
  });

  it('pabrik bawaan membuat AudioContext dengan latencyHint interactive', async () => {
    const options: unknown[] = [];
    class StubContext {
      constructor(opts: unknown) {
        options.push(opts);
        return fakeContext().ctx as unknown as StubContext;
      }
    }
    vi.stubGlobal('AudioContext', StubContext);
    const audio = createAudioService(fakePlatform().platform);
    await audio.unlock();
    expect(options).toEqual([{ latencyHint: 'interactive' }]);
  });

  it('tanpa Web Audio, unlock menolak dengan AppError audio-terkunci', async () => {
    vi.stubGlobal('AudioContext', undefined);
    vi.stubGlobal('webkitAudioContext', undefined);
    const audio = createAudioService(fakePlatform().platform);
    await expect(audio.unlock()).rejects.toMatchObject({ code: 'audio-terkunci' });
  });

  it('volume musik dan efek dipotong 0 sampai 1 dan berlaku juga bila diatur sebelum unlock', async () => {
    const { audio, gains } = setup();
    audio.setVolumes({ music: 0.5, sfx: 2 });
    await audio.unlock();
    const values = gains().map((g) => (g as unknown as { gain: { value: number } }).gain.value);
    expect(values).toContain(0.5);
    expect(values).toContain(1);
    audio.setVolumes({ music: -1, sfx: 0.3 });
    const after = gains().map((g) => (g as unknown as { gain: { value: number } }).gain.value);
    expect(after).toContain(0);
    expect(after).toContain(0.3);
  });

  it('mode sesi diteruskan ke platform', () => {
    const { audio, modes } = setup();
    audio.setSessionMode('campur');
    audio.setSessionMode('mandiri');
    expect(modes).toEqual(['campur', 'mandiri']);
  });

  it('decode menyalin data dan galat dekode menjadi AppError audio-format', async () => {
    const { audio, fake } = setup();
    await audio.unlock();
    const data = new ArrayBuffer(8);
    const buffer = await audio.decode(data);
    expect(buffer.duration).toBe(12);
    expect(fake.ctx.decodeAudioData.mock.calls[0]?.[0]).not.toBe(data);
    const error = await audio.decode(new ArrayBuffer(0)).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe('audio-format');
    expect((error as AppError).message).toMatch(/berkas/i);
  });

  it('pemutar buffer memakai konteks bersama, bus musik, dan offset audio', async () => {
    const { audio, fake, clock } = setup();
    await audio.unlock();
    const player = audio.createBufferPlayer({ duration: 30 } as AudioBuffer, {
      audioOffsetMs: 100,
    });
    await player.play(-2);
    const source = fake.created.filter((n) => n.kind === 'source').at(-1) as unknown as {
      starts: Array<[number, number]>;
      outputs: FakeNode[];
    };
    // Lead-in 2 detik: buffer mulai di ctx 3 + 0,12 + 2.
    expect(source.starts.at(-1)?.[0]).toBeCloseTo(5.12, 6);
    expect(source.outputs[0]?.kind).toBe('gain');
    // Jam: ctx 3 terdengar 3 - 0,04 (fallback outputLatency) saat perf 5000.
    expect(player.now()).toBeCloseTo(-2 + (2.96 - 3.12) - 0.1, 6);
    fake.ctx.currentTime += 1;
    clock.perf += 1000;
    expect(player.toSongTime(clock.perf)).toBeCloseTo(-2 + (3.96 - 3.12) - 0.1, 6);
  });

  it('efek suara diam sebelum unlock dan tersambung ke bus efek sesudahnya', async () => {
    const { audio, fake } = setup();
    expect(() => audio.playSfx('ketuk', { lane: 1 })).not.toThrow();
    expect(fake.created).toHaveLength(0);
    await audio.unlock();
    const before = fake.created.length;
    audio.playSfx('ketuk', { lane: 4, volume: 0.8 });
    const added = fake.created.slice(before);
    expect(added.some((n) => n.kind === 'osc')).toBe(true);
    const panner = added.find((n) => n.kind === 'panner') as unknown as { pan: { value: number } };
    expect(panner.pan.value).toBeGreaterThan(0);
  });

  it('efek suara dilewati saat volume efek 0', async () => {
    const { audio, fake } = setup();
    await audio.unlock();
    audio.setVolumes({ music: 1, sfx: 0 });
    const before = fake.created.length;
    audio.playSfx('pilih');
    expect(fake.created.length).toBe(before);
  });

  it('metronom menjadwalkan klik di jam audio dan melaporkannya dalam domain performance.now()', async () => {
    const { audio, fake, clock, tick } = setup();
    await audio.unlock();
    const metronome = audio.createMetronome();
    metronome.start(120);
    const oscs = () => fake.created.filter((n) => n.kind === 'osc').length;
    expect(metronome.clickTimesPerfMs()).toEqual([]);
    fake.ctx.currentTime += 1;
    clock.perf += 1000;
    tick();
    expect(oscs()).toBeGreaterThan(0);
    const clicks = metronome.clickTimesPerfMs();
    expect(clicks.length).toBeGreaterThan(0);
    // Klik pertama di ctx 3,3, terdengar 0,04 detik kemudian.
    expect(clicks[0]).toBeCloseTo(5000 + (3.3 - 2.96) * 1000, 6);
    expect(clicks[1]! - clicks[0]!).toBeCloseTo(500, 6);
    metronome.stop();
  });

  it('latensi keluaran: 0 sebelum unlock, lalu outputLatency', async () => {
    const { audio } = setup();
    expect(audio.outputLatencySec()).toBe(0);
    await audio.unlock();
    expect(audio.outputLatencySec()).toBeCloseTo(0.04, 6);
  });
});
