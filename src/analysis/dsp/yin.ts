import { median, parabolicOffset, percentile } from './stats';

/** Parameter awal 06-PIPELINE-BEATMAP bagian 4.6. Lag dan ukuran dalam sampel 5.512,5 Hz. */
export const YIN_DEFAULTS = {
  decimation: 4,
  frameSize: 512,
  window: 256,
  minLag: 14,
  maxLag: 184,
  hop: 128,
  threshold: 0.15,
  cutoffHz: 500,
  /** Lantai RMS adaptif relatif terhadap persentil 95 RMS lagu. */
  floorDb: -35,
} as const;

export interface BassNote {
  t: number;
  dur: number;
  /** MIDI bulat. */
  pitch: number;
  /** RMS puncak dinormalisasi persentil 95 lagu, 0 sampai 1. */
  strength: number;
}

export interface PitchTrack {
  hopSec: number;
  /** f0 dalam Hz, 0 bila tak bersuara. Bingkai i berpusat di i * hopSec. */
  f0: Float32Array;
  /** 1 bersuara, 0 tak bersuara. */
  voiced: Uint8Array;
  /** RMS sinyal lolos-rendah per bingkai. */
  rms: Float32Array;
  /** Persentil 95 RMS seluruh lagu, untuk menormalkan kekuatan nada. */
  rmsReference: number;
}

export function hzToMidi(hz: number): number {
  return 69 + 12 * Math.log2(hz / 440);
}

/** Butterworth orde 4 sebagai dua biquad bertingkat (transformasi bilinear). */
export function butterworthLowpass(
  signal: Float32Array,
  sampleRate: number,
  cutoffHz: number,
): Float32Array {
  // Q kedua tahap Butterworth orde 4: 1 / (2 cos(pi/8)) dan 1 / (2 cos(3 pi/8)).
  const qs = [0.5411961001461969, 1.3065629648763766];
  let current: Float32Array = signal;
  for (const q of qs) {
    const w0 = (2 * Math.PI * cutoffHz) / sampleRate;
    const alpha = Math.sin(w0) / (2 * q);
    const cosw = Math.cos(w0);
    const a0 = 1 + alpha;
    const b0 = (1 - cosw) / 2 / a0;
    const b1 = (1 - cosw) / a0;
    const b2 = b0;
    const a1 = (-2 * cosw) / a0;
    const a2 = (1 - alpha) / a0;
    const out = new Float32Array(current.length);
    let x1 = 0;
    let x2 = 0;
    let y1 = 0;
    let y2 = 0;
    for (let i = 0; i < current.length; i++) {
      const x = current[i] as number;
      const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1;
      x1 = x;
      y2 = y1;
      y1 = y;
      out[i] = y;
    }
    current = out;
  }
  return current;
}

/**
 * YIN per bingkai pada sinyal bass yang didesimasi (de Cheveigné dan Kawahara, 2002).
 * Bingkai di bawah lantai RMS dilewati karena dianggap tak bersuara.
 */
export function trackPitch(
  signal: Float32Array,
  sampleRate: number,
  onProgress?: (p: number) => void,
): PitchTrack {
  const o = YIN_DEFAULTS;
  const low = butterworthLowpass(signal, sampleRate, o.cutoffHz);
  const rate = sampleRate / o.decimation;
  const x = new Float32Array(Math.ceil(low.length / o.decimation));
  for (let i = 0; i < x.length; i++) x[i] = low[i * o.decimation] as number;

  const frames = Math.ceil(x.length / o.hop);
  const rms = new Float32Array(frames);
  const half = o.frameSize / 2;
  for (let i = 0; i < frames; i++) {
    const c = i * o.hop;
    let sum = 0;
    for (let j = c - half; j < c + half; j++) {
      const v = j >= 0 && j < x.length ? (x[j] as number) : 0;
      sum += v * v;
    }
    rms[i] = Math.sqrt(sum / o.frameSize);
  }
  const rmsReference = percentile(rms, 95);
  const floor = rmsReference * 10 ** (o.floorDb / 20);

  const f0 = new Float32Array(frames);
  const voiced = new Uint8Array(frames);
  const span = o.window + o.maxLag;
  const region = new Float64Array(span);
  const diff = new Float64Array(o.maxLag + 2);
  const cmnd = new Float64Array(o.maxLag + 2);
  const progressEvery = Math.max(1, Math.floor(frames / 10));

  for (let i = 0; i < frames; i++) {
    if (onProgress && i % progressEvery === 0) onProgress(i / frames);
    if (!((rms[i] as number) > floor) || rmsReference <= 0) continue;
    // Jendela integrasi W dipusatkan di tengah bingkai; lag menjangkau sampel sesudahnya.
    const start = i * o.hop - o.window / 2;
    for (let j = 0; j < span; j++) {
      const k = start + j;
      region[j] = k >= 0 && k < x.length ? (x[k] as number) : 0;
    }
    const lag = yinLag(region, o.window, o.minLag, o.maxLag, o.threshold, diff, cmnd);
    if (lag === null) continue;
    f0[i] = rate / lag;
    voiced[i] = 1;
  }
  return { hopSec: o.hop / rate, f0, voiced, rms, rmsReference };
}

/** Lag pecahan pertama dengan d' di bawah ambang (sudah turun ke minimum setempat), atau null. */
function yinLag(
  x: Float64Array,
  window: number,
  minLag: number,
  maxLag: number,
  threshold: number,
  diff: Float64Array,
  cmnd: Float64Array,
): number | null {
  cmnd[0] = 1;
  let running = 0;
  let found = -1;
  for (let lag = 1; lag <= maxLag + 1; lag++) {
    let d = 0;
    for (let j = 0; j < window; j++) {
      const delta = (x[j] as number) - (x[j + lag] ?? 0);
      d += delta * delta;
    }
    diff[lag] = d;
    running += d;
    cmnd[lag] = running > 0 ? (d * lag) / running : 1;
    if (found < 0) {
      if (lag >= minLag && lag <= maxLag && (cmnd[lag] as number) < threshold) found = lag;
    } else if ((cmnd[lag] as number) >= (cmnd[lag - 1] as number)) {
      // Sudah melewati minimum setempat, lag yang lebih panjang tidak perlu dihitung.
      const best = lag - 1;
      return (
        best + parabolicOffset(cmnd[best - 1] as number, cmnd[best] as number, cmnd[lag] as number)
      );
    }
  }
  if (found < 0) return null;
  return found;
}

// Segmentasi nada (06 bagian 4.6, langkah 1 sampai 6).
const MEDIAN_RADIUS = 2;
const CHANGE_MIN_FRAMES = 3;
const END_UNVOICED_FRAMES = 2;
const MIN_NOTE_SEC = 0.06;
const SNAP_SEC = 0.035;
const MIN_VOICED_RATIO = 0.6;
/**
 * Nada bass harus bertahan di atas setengah RMS puncaknya minimal 90 ms. Kick sintetis dan
 * kick rekaman meluruh jauh lebih cepat, sehingga ekor kick yang bernada tidak dianggap bass.
 */
const SUSTAIN_SEC = 0.09;
// Bingkai baru terbaca bersuara setelah jendela integrasi hampir terisi nada, sekitar
// 10 sampai 30 ms setelah awal nada (diukur pada sinus sintetis).
const VOICING_LAG_SEC = 0.015;

interface DraftNote {
  start: number;
  end: number;
  onsetTime: number | null;
}

/** Mengubah lintasan pitch menjadi nada bass. onsetTimes adalah onset pita 0 dan 1 (detik, urut). */
export function segmentBassNotes(track: PitchTrack, onsetTimes: readonly number[]): BassNote[] {
  const { hopSec, voiced } = track;
  const frames = voiced.length;
  const midi = smoothedMidi(track);
  const rounded = (i: number): number => Math.round(midi[i] as number);
  const onsetFrames = new Map<number, number>();
  for (const t of onsetTimes) {
    const f = Math.round(t / hopSec);
    if (f >= 0 && f < frames && !onsetFrames.has(f)) onsetFrames.set(f, t);
  }
  const minNoteFrames = Math.max(1, Math.round(MIN_NOTE_SEC / hopSec));

  const drafts: DraftNote[] = [];
  let current: DraftNote | null = null;
  let unvoicedRun = 0;
  const close = (end: number): void => {
    if (current) {
      current.end = end;
      drafts.push(current);
      current = null;
    }
  };
  for (let i = 0; i < frames; i++) {
    if (!voiced[i]) {
      unvoicedRun++;
      if (current && unvoicedRun >= END_UNVOICED_FRAMES) close(i - unvoicedRun + 1);
      continue;
    }
    unvoicedRun = 0;
    if (!current) {
      current = { start: i, end: i + 1, onsetTime: null };
      continue;
    }
    const onset = onsetFrames.get(i);
    if (onset !== undefined && i - current.start >= minNoteFrames) {
      close(i);
      current = { start: i, end: i + 1, onsetTime: onset };
      continue;
    }
    // Nada acuan diambil dari bingkai ketiga nada, setelah serangan awalnya stabil.
    const referenceFrame = current.start + Math.min(i - current.start - 1, CHANGE_MIN_FRAMES - 1);
    if (
      Math.abs(rounded(i) - rounded(referenceFrame)) >= 1 &&
      persists(rounded, voiced, i, CHANGE_MIN_FRAMES)
    ) {
      close(i);
      current = { start: i, end: i + 1, onsetTime: null };
    }
  }
  close(frames);

  const notes: BassNote[] = [];
  for (const draft of drafts) {
    const note = finishNote(draft, track, midi, onsetTimes);
    if (note) notes.push(note);
  }
  return notes;
}

function persists(
  rounded: (i: number) => number,
  voiced: Uint8Array,
  from: number,
  count: number,
): boolean {
  if (from + count > voiced.length) return false;
  const target = rounded(from);
  for (let k = 1; k < count; k++) {
    if (!voiced[from + k] || rounded(from + k) !== target) return false;
  }
  return true;
}

/** MIDI per bingkai bersuara, dihaluskan median 5 bingkai lalu dikoreksi oktaf. NaN bila tak bersuara. */
function smoothedMidi(track: PitchTrack): Float64Array {
  const { f0, voiced } = track;
  const n = f0.length;
  const raw = new Float64Array(n).fill(NaN);
  for (let i = 0; i < n; i++) if (voiced[i]) raw[i] = hzToMidi(f0[i] as number);
  const out = new Float64Array(n).fill(NaN);
  const window: number[] = [];
  for (let i = 0; i < n; i++) {
    if (!voiced[i]) continue;
    window.length = 0;
    for (let j = Math.max(0, i - MEDIAN_RADIUS); j <= Math.min(n - 1, i + MEDIAN_RADIUS); j++) {
      if (voiced[j]) window.push(raw[j] as number);
    }
    out[i] = median(window);
  }
  correctOctaveJumps(out);
  return out;
}

/** Lompatan 12 plus minus 0,5 semitone yang bertahan 3 bingkai atau kurang dikembalikan. */
function correctOctaveJumps(midi: Float64Array): void {
  const n = midi.length;
  let i = 1;
  while (i < n) {
    const prev = midi[i - 1] as number;
    const cur = midi[i] as number;
    const jump = cur - prev;
    if (Number.isNaN(jump) || Math.abs(Math.abs(jump) - 12) > 0.5) {
      i++;
      continue;
    }
    let end = i;
    while (end < n && Math.abs((midi[end] as number) - cur) <= 0.5) end++;
    if (end - i <= 3) {
      const shift = jump > 0 ? -12 : 12;
      for (let k = i; k < end; k++) midi[k] = (midi[k] as number) + shift;
    }
    i = end;
  }
}

function finishNote(
  draft: DraftNote,
  track: PitchTrack,
  midi: Float64Array,
  onsetTimes: readonly number[],
): BassNote | null {
  const { hopSec, voiced, rms, rmsReference } = track;
  const length = draft.end - draft.start;
  const start = draft.onsetTime ?? snapToOnset(draft.start * hopSec - VOICING_LAG_SEC, onsetTimes);
  const end = draft.end * hopSec;
  if (end - start < MIN_NOTE_SEC) return null;

  let voicedCount = 0;
  let peak = 0;
  const pitches: number[] = [];
  for (let i = draft.start; i < draft.end; i++) {
    if (!voiced[i]) continue;
    voicedCount++;
    pitches.push(midi[i] as number);
    peak = Math.max(peak, rms[i] as number);
  }
  if (voicedCount / length < MIN_VOICED_RATIO || pitches.length === 0) return null;

  let sustained = 0;
  for (let i = draft.start; i < draft.end; i++) if ((rms[i] as number) >= 0.5 * peak) sustained++;
  if (sustained * hopSec < SUSTAIN_SEC) return null;

  return {
    t: start,
    dur: end - start,
    pitch: Math.round(median(pitches)),
    strength: Math.min(1, rmsReference > 0 ? peak / rmsReference : 0),
  };
}

/** Merapatkan waktu ke onset terdekat dalam 35 ms, karena resolusi onset lebih halus dari hop YIN. */
function snapToOnset(t: number, onsetTimes: readonly number[]): number {
  let best = t;
  let bestDistance = SNAP_SEC;
  for (const onset of onsetTimes) {
    const d = Math.abs(onset - t);
    if (d <= bestDistance) {
      best = onset;
      bestDistance = d;
    }
  }
  return best;
}
