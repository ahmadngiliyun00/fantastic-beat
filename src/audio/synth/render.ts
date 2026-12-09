import { AppError } from '../../core/errors';
import { createRng } from '../../core/rng';
import { createImpulse, createNoise } from './impulse';
import { playNote, type ChannelName, type Voices } from './instruments';
import type { SynthNote, ToneSettings } from './types';

export const SONG_SAMPLE_RATE = 44100;
export const SONG_CHANNELS = 2;

export type OfflineContextFactory = (
  channels: number,
  length: number,
  sampleRate: number,
) => OfflineAudioContext;

export interface RenderRequest {
  notes: readonly SynthNote[];
  durationSec: number;
  bpm: number;
  tone: ToneSettings;
  seed: number;
  /** Render sebagian lagu (tes dan pratinjau). Default seluruh lagu. */
  fromSec?: number;
  toSec?: number;
  onProgress?: (p: number) => void;
}

interface ChannelSpec {
  level: number;
  pan: number;
  reverb: number;
  echo: number;
  filter?: { type: BiquadFilterType; hz: number; q?: number };
}

const CHANNELS: Readonly<Record<ChannelName, ChannelSpec>> = {
  kick: { level: 0.95, pan: 0, reverb: 0, echo: 0 },
  snare: { level: 0.5, pan: 0, reverb: 0.35, echo: 0 },
  clap: {
    level: 0.45,
    pan: 0,
    reverb: 0.4,
    echo: 0,
    filter: { type: 'bandpass', hz: 1400, q: 0.8 },
  },
  hat: { level: 0.3, pan: 0.25, reverb: 0.1, echo: 0, filter: { type: 'highpass', hz: 7500 } },
  crash: { level: 0.3, pan: -0.2, reverb: 0.3, echo: 0, filter: { type: 'highpass', hz: 4500 } },
  bass: { level: 0.62, pan: 0, reverb: 0, echo: 0 },
  padL: { level: 0.24, pan: -0.55, reverb: 0.6, echo: 0, filter: { type: 'lowpass', hz: 2600 } },
  padR: { level: 0.24, pan: 0.55, reverb: 0.6, echo: 0, filter: { type: 'lowpass', hz: 2600 } },
  lead: { level: 0.36, pan: 0.08, reverb: 0.45, echo: 1 },
  arp: { level: 0.2, pan: -0.25, reverb: 0.35, echo: 0.5 },
};

// Kurva pembatas lunak: linear sampai 0,7 lalu melengkung, puncak keluaran di bawah 0,92.
// Masukan di luar -1 sampai 1 dijepit ke ujung kurva oleh WaveShaperNode.
const SHAPER_KNEE = 0.7;
const SHAPER_RANGE = 0.22;
const SHAPER_POINTS = 2049;
const SAFE_PEAK = 0.98;
const CHUNK_SEC = 2;
// Suspend dibulatkan ke kuantum render; jeda ini memastikan not potongan berikutnya
// dijadwalkan sebelum waktunya tiba.
const SUSPEND_LEAD_SEC = 0.05;

export function softClipCurve(): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(SHAPER_POINTS);
  for (let i = 0; i < SHAPER_POINTS; i++) {
    const x = (i / (SHAPER_POINTS - 1)) * 2 - 1;
    const ax = Math.abs(x);
    const y =
      ax <= SHAPER_KNEE
        ? ax
        : SHAPER_KNEE + SHAPER_RANGE * Math.tanh((ax - SHAPER_KNEE) / SHAPER_RANGE);
    curve[i] = Math.sign(x) * y;
  }
  return curve;
}

function compressor(
  ctx: BaseAudioContext,
  p: { threshold: number; knee: number; ratio: number; attack: number; release: number },
): DynamicsCompressorNode {
  const c = ctx.createDynamicsCompressor();
  c.threshold.value = p.threshold;
  c.knee.value = p.knee;
  c.ratio.value = p.ratio;
  c.attack.value = p.attack;
  c.release.value = p.release;
  return c;
}

/** Bus master: kompresor lem, pembatas, lalu kurva lunak agar tidak clipping. */
function buildMaster(ctx: BaseAudioContext): AudioNode {
  const input = ctx.createGain();
  input.gain.value = 0.8;
  const glue = compressor(ctx, { threshold: -16, knee: 8, ratio: 3, attack: 0.01, release: 0.2 });
  const makeup = ctx.createGain();
  makeup.gain.value = 1.4;
  const limiter = compressor(ctx, {
    threshold: -4,
    knee: 0,
    ratio: 20,
    attack: 0.001,
    release: 0.08,
  });
  const drive = ctx.createGain();
  drive.gain.value = 0.85;
  const shaper = ctx.createWaveShaper();
  shaper.curve = softClipCurve();
  input.connect(glue);
  glue.connect(makeup);
  makeup.connect(limiter);
  limiter.connect(drive);
  drive.connect(shaper);
  shaper.connect(ctx.destination);
  return input;
}

function buildVoices(ctx: BaseAudioContext, req: RenderRequest): Voices {
  const master = buildMaster(ctx);
  const tone = req.tone;

  const reverbIn = ctx.createGain();
  const convolver = ctx.createConvolver();
  convolver.buffer = createImpulse(ctx, tone.roomSec, req.seed);
  const reverbOut = ctx.createGain();
  reverbOut.gain.value = 0.9;
  reverbIn.connect(convolver);
  convolver.connect(reverbOut);
  reverbOut.connect(master);

  const echoIn = ctx.createGain();
  const delay = ctx.createDelay(4);
  delay.delayTime.value = (tone.echoBeats * 60) / req.bpm;
  const feedback = ctx.createGain();
  feedback.gain.value = Math.min(0.6, Math.max(0, tone.echo));
  const echoOut = ctx.createGain();
  echoOut.gain.value = 0.35;
  echoIn.connect(delay);
  delay.connect(feedback);
  feedback.connect(delay);
  delay.connect(echoOut);
  echoOut.connect(master);
  echoOut.connect(reverbIn);

  const channels = {} as Record<ChannelName, AudioNode>;
  for (const name of Object.keys(CHANNELS) as ChannelName[]) {
    const spec = CHANNELS[name];
    const input = ctx.createGain();
    input.gain.value = spec.level;
    let tail: AudioNode = input;
    if (spec.filter) {
      const filter = ctx.createBiquadFilter();
      filter.type = spec.filter.type;
      filter.frequency.value = spec.filter.hz;
      if (spec.filter.q !== undefined) filter.Q.value = spec.filter.q;
      tail.connect(filter);
      tail = filter;
    }
    const panner = ctx.createStereoPanner();
    panner.pan.value = spec.pan;
    tail.connect(panner);
    panner.connect(master);
    if (spec.reverb > 0) {
      const send = ctx.createGain();
      send.gain.value = spec.reverb * tone.reverb * 2;
      panner.connect(send);
      send.connect(reverbIn);
    }
    if (spec.echo > 0 && tone.echo > 0) {
      const send = ctx.createGain();
      send.gain.value = spec.echo;
      panner.connect(send);
      send.connect(echoIn);
    }
    channels[name] = input;
  }

  const noise = createNoise(ctx, 1, req.seed + 7);
  const offsets = createRng(req.seed + 13);
  return {
    ctx,
    noise,
    channels,
    tone,
    noiseOffset: () => offsets.next() * 0.9,
  };
}

export function peakOf(buffer: AudioBuffer): number {
  let peak = 0;
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    for (const v of buffer.getChannelData(ch)) {
      const a = Math.abs(v);
      if (a > peak) peak = a;
    }
  }
  return peak;
}

export const defaultOfflineFactory: OfflineContextFactory = (channels, length, sampleRate) => {
  if (typeof OfflineAudioContext === 'undefined') {
    throw new AppError(
      'audio-terkunci',
      'Perangkat ini tidak mendukung pembuatan audio lagu bawaan. Coba browser lain.',
    );
  }
  return new OfflineAudioContext(channels, length, sampleRate);
};

/** Merender not sintesis menjadi AudioBuffer stereo 44,1 kHz secara deterministik. */
export async function renderSynth(
  req: RenderRequest,
  factory: OfflineContextFactory = defaultOfflineFactory,
): Promise<AudioBuffer> {
  const from = req.fromSec ?? 0;
  const to = Math.min(req.toSec ?? req.durationSec, req.durationSec);
  const seconds = Math.max(0.01, to - from);
  const ctx = factory(SONG_CHANNELS, Math.round(seconds * SONG_SAMPLE_RATE), SONG_SAMPLE_RATE);
  const voices = buildVoices(ctx, req);
  const notes = req.notes.filter((n) => n.t >= from && n.t < to);
  const report = req.onProgress;
  let next = 0;
  const scheduleUntil = (limit: number): void => {
    while (next < notes.length && (notes[next] as SynthNote).t - from < limit) {
      const note = notes[next] as SynthNote;
      playNote(voices, note, note.t - from);
      next++;
    }
  };

  if (typeof ctx.suspend === 'function') {
    // Node dibuat per potongan saat render berjalan. Bila semua not dijadwalkan di awal, setiap
    // node yang belum berbunyi ikut diproses tiap kuantum dan waktu render tumbuh kuadratik.
    scheduleUntil(CHUNK_SEC);
    const chunks = Math.ceil(seconds / CHUNK_SEC);
    for (let k = 1; k < chunks; k++) {
      ctx
        .suspend(k * CHUNK_SEC - SUSPEND_LEAD_SEC)
        .then(() => {
          scheduleUntil((k + 1) * CHUNK_SEC);
          report?.(k / chunks);
          return ctx.resume();
        })
        .catch(() => undefined);
    }
  } else {
    scheduleUntil(Number.POSITIVE_INFINITY);
  }

  const buffer = await ctx.startRendering();
  const peak = peakOf(buffer);
  if (peak > SAFE_PEAK) {
    // Jaring pengaman terakhir; pembatas dan kurva lunak biasanya sudah menjaga puncak.
    const gain = SAFE_PEAK / peak;
    for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < data.length; i++) data[i] = (data[i] as number) * gain;
    }
  }
  report?.(1);
  return buffer;
}
