import { AppError } from '../../core/errors';
import { createRng } from '../../core/rng';
import { createImpulse, createNoise } from './impulse';
import { playNote, type ChannelName, type Voices } from './instruments';
import type { Instrument, SynthNote, ToneSettings } from './types';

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

/** Bus efek bersama: master, kirim reverb (konvolusi impuls buatan), dan gema. */
function buildBus(
  ctx: BaseAudioContext,
  req: RenderRequest,
): { master: AudioNode; reverbIn: AudioNode; echoIn: AudioNode } {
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
  return { master, reverbIn, echoIn };
}

// ──────────────────────── bunyi satuan ────────────────────────
// Setiap bunyi unik dirender sekali di konteks kecil lalu dicampur di JavaScript. Membuat satu
// rantai node untuk tiap not membuat render lagu penuh memakan belasan detik di HP.

/** Variasi derau agar pukulan perkusi berurutan tidak terdengar identik. */
const NOISE_VARIANTS = 4;
const RENDER_BATCH = 6;

const NOISY: ReadonlySet<Instrument> = new Set([
  'kick',
  'snare',
  'clap',
  'hat',
  'openhat',
  'crash',
]);
const SUSTAINED: ReadonlySet<Instrument> = new Set(['bass', 'pad', 'lead']);

function channelOf(instrument: Instrument): ChannelName {
  if (instrument === 'openhat') return 'hat';
  if (instrument === 'pad') return 'padL';
  return instrument;
}

function soundSeconds(note: SynthNote, tone: ToneSettings): number {
  switch (note.instrument) {
    case 'kick':
      return 0.6;
    case 'snare':
      return 0.36;
    case 'clap':
      return 0.4;
    case 'hat':
      return 0.11;
    case 'openhat':
      return 0.7;
    case 'crash':
      return 3.5;
    case 'bass':
      return note.dur + 0.3;
    case 'pad':
      return note.dur + (note.dur < 0.3 ? 0.4 : 1.4);
    case 'lead':
      return note.dur + 0.5;
    case 'arp':
      return (tone.arp === 'triangle' ? 0.12 : 0.07) * 6;
  }
}

interface SoundSpec {
  key: string;
  note: SynthNote;
  variant: number;
}

function soundSpec(note: SynthNote, count: number): SoundSpec {
  const variant = NOISY.has(note.instrument) ? count % NOISE_VARIANTS : 0;
  const dur = SUSTAINED.has(note.instrument) ? Math.round(note.dur * 1000) / 1000 : 0;
  // Filter bass dibuka sebanding kecepatan pukul, jadi kecepatan ikut menentukan bunyinya.
  const velocity =
    note.instrument === 'bass' ? Math.max(0.1, Math.round(note.velocity * 10) / 10) : 1;
  return {
    key: `${note.instrument}|${note.pitches.join(',')}|${dur}|${velocity}|${variant}`,
    note: { ...note, t: 0, dur, velocity },
    variant,
  };
}

interface Sound {
  /** Satu kanal, atau dua untuk pad (suara kiri dan kanan). */
  data: Float32Array[];
  velocity: number;
}

async function renderSound(
  spec: SoundSpec,
  req: RenderRequest,
  factory: OfflineContextFactory,
): Promise<Sound> {
  const { note } = spec;
  const stereo = note.instrument === 'pad';
  const length = Math.ceil(soundSeconds(note, req.tone) * SONG_SAMPLE_RATE);
  const ctx = factory(stereo ? 2 : 1, length, SONG_SAMPLE_RATE);
  const merger = stereo ? ctx.createChannelMerger(2) : null;
  merger?.connect(ctx.destination);

  const channels = {} as Record<ChannelName, AudioNode>;
  const names: ChannelName[] = stereo ? ['padL', 'padR'] : [channelOf(note.instrument)];
  names.forEach((name, index) => {
    const filterSpec = CHANNELS[name].filter;
    const input = ctx.createGain();
    let tail: AudioNode = input;
    if (filterSpec) {
      const filter = ctx.createBiquadFilter();
      filter.type = filterSpec.type;
      filter.frequency.value = filterSpec.hz;
      if (filterSpec.q !== undefined) filter.Q.value = filterSpec.q;
      tail.connect(filter);
      tail = filter;
    }
    if (merger) tail.connect(merger, 0, index);
    else tail.connect(ctx.destination);
    channels[name] = input;
  });

  const offsets = createRng(req.seed + 13 + spec.variant);
  const voices: Voices = {
    ctx,
    noise: createNoise(ctx, 1, req.seed + 7),
    channels,
    tone: req.tone,
    noiseOffset: () => offsets.next() * 0.9,
  };
  playNote(voices, note, 0);
  const buffer = await ctx.startRendering();
  // Disalin supaya tidak bergantung pada umur AudioBuffer konteks kecil.
  const data = [Float32Array.from(buffer.getChannelData(0))];
  if (stereo) data.push(Float32Array.from(buffer.getChannelData(1)));
  return { data, velocity: note.velocity };
}

interface Mix {
  left: Float32Array;
  right: Float32Array;
  reverb: Float32Array;
  echo: Float32Array;
}

/** Menambahkan satu bunyi ke bus kering dan bus kirim efek, mulai dari sampel `start`. */
function addToMix(
  mix: Mix,
  data: Float32Array,
  start: number,
  gain: number,
  name: ChannelName,
  tone: ToneSettings,
): void {
  const spec = CHANNELS[name];
  // Hukum pan daya sama, seperti StereoPannerNode untuk masukan mono.
  const angle = ((spec.pan + 1) / 2) * (Math.PI / 2);
  const gl = Math.cos(angle) * spec.level * gain;
  const gr = Math.sin(angle) * spec.level * gain;
  const mono = (gl + gr) / 2;
  const reverb = mono * spec.reverb * tone.reverb * 2;
  const echo = tone.echo > 0 ? mono * spec.echo : 0;
  const length = Math.min(data.length, mix.left.length - start);
  for (let i = 0; i < length; i++) {
    const v = data[i] as number;
    const at = start + i;
    mix.left[at] = (mix.left[at] as number) + v * gl;
    mix.right[at] = (mix.right[at] as number) + v * gr;
    if (reverb > 0) mix.reverb[at] = (mix.reverb[at] as number) + v * reverb;
    if (echo > 0) mix.echo[at] = (mix.echo[at] as number) + v * echo;
  }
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
  const length = Math.round(seconds * SONG_SAMPLE_RATE);
  const ctx = factory(SONG_CHANNELS, length, SONG_SAMPLE_RATE);
  const report = req.onProgress;

  const counts = new Map<Instrument, number>();
  const events = req.notes
    .filter((n) => n.t >= from && n.t < to)
    .map((note) => {
      const count = counts.get(note.instrument) ?? 0;
      counts.set(note.instrument, count + 1);
      return { note, spec: soundSpec(note, count) };
    });

  const specs = [...new Map(events.map((e) => [e.spec.key, e.spec])).values()];
  const sounds = new Map<string, Sound>();
  for (let i = 0; i < specs.length; i += RENDER_BATCH) {
    const batch = specs.slice(i, i + RENDER_BATCH);
    const rendered = await Promise.all(batch.map((spec) => renderSound(spec, req, factory)));
    batch.forEach((spec, k) => sounds.set(spec.key, rendered[k] as Sound));
    report?.((0.7 * (i + batch.length)) / specs.length);
  }

  const dry = ctx.createBuffer(SONG_CHANNELS, length, SONG_SAMPLE_RATE);
  const reverb = ctx.createBuffer(1, length, SONG_SAMPLE_RATE);
  const echo = ctx.createBuffer(1, length, SONG_SAMPLE_RATE);
  const mix: Mix = {
    left: dry.getChannelData(0),
    right: dry.getChannelData(1),
    reverb: reverb.getChannelData(0),
    echo: echo.getChannelData(0),
  };
  for (const { note, spec } of events) {
    const sound = sounds.get(spec.key) as Sound;
    const start = Math.round((note.t - from) * SONG_SAMPLE_RATE);
    const gain = note.velocity / sound.velocity;
    const name = channelOf(note.instrument);
    addToMix(mix, sound.data[0] as Float32Array, start, gain, name, req.tone);
    const right = sound.data[1];
    if (right) addToMix(mix, right, start, gain, 'padR', req.tone);
  }
  report?.(0.8);

  const bus = buildBus(ctx, req);
  const feed = (buffer: AudioBuffer, target: AudioNode): void => {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(target);
    source.start(0);
  };
  feed(dry, bus.master);
  feed(reverb, bus.reverbIn);
  feed(echo, bus.echoIn);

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
