import type { SfxName } from '../core/types';

// Efek suara disintesis langsung agar aplikasi tidak membawa berkas audio dan bunyinya
// selalu sama di semua platform.

/** Satu nada pendek di dalam resep efek suara. */
export interface SfxTone {
  type: OscillatorType;
  hz: number;
  /** Frekuensi akhir untuk sapuan nada; sama dengan hz bila tidak diisi. */
  hzEnd?: number;
  /** Detik sejak efek dimulai. */
  at: number;
  dur: number;
  gain: number;
}

export const SFX_NAMES = [
  'ketuk',
  'meleset',
  'skill',
  'pilih',
  'kembali',
  'hitung',
  'tonggak',
  'metronom',
] as const satisfies readonly SfxName[];

export const SFX_RECIPES: Readonly<Record<SfxName, readonly SfxTone[]>> = {
  ketuk: [
    { type: 'triangle', hz: 1320, hzEnd: 880, at: 0, dur: 0.055, gain: 0.5 },
    { type: 'sine', hz: 2640, at: 0, dur: 0.03, gain: 0.15 },
  ],
  meleset: [
    { type: 'sawtooth', hz: 180, hzEnd: 70, at: 0, dur: 0.18, gain: 0.32 },
    { type: 'square', hz: 92, hzEnd: 60, at: 0.01, dur: 0.14, gain: 0.16 },
  ],
  skill: [
    { type: 'sawtooth', hz: 330, hzEnd: 1320, at: 0, dur: 0.4, gain: 0.22 },
    { type: 'square', hz: 495, hzEnd: 1980, at: 0.04, dur: 0.38, gain: 0.12 },
    { type: 'sine', hz: 1760, at: 0.34, dur: 0.18, gain: 0.25 },
  ],
  pilih: [
    { type: 'triangle', hz: 660, at: 0, dur: 0.05, gain: 0.4 },
    { type: 'triangle', hz: 990, at: 0.05, dur: 0.07, gain: 0.4 },
  ],
  kembali: [
    { type: 'triangle', hz: 990, at: 0, dur: 0.05, gain: 0.35 },
    { type: 'triangle', hz: 660, at: 0.05, dur: 0.07, gain: 0.35 },
  ],
  hitung: [{ type: 'square', hz: 784, at: 0, dur: 0.1, gain: 0.25 }],
  tonggak: [
    { type: 'triangle', hz: 1047, at: 0, dur: 0.08, gain: 0.35 },
    { type: 'triangle', hz: 1319, at: 0.06, dur: 0.08, gain: 0.35 },
    { type: 'triangle', hz: 1568, at: 0.12, dur: 0.16, gain: 0.4 },
  ],
  metronom: [{ type: 'sine', hz: 1500, at: 0, dur: 0.04, gain: 0.55 }],
};

// Klik aksen satu oktaf di atas klik biasa dan sedikit lebih keras, cukup jelas di HP.
const ACCENT_PITCH = 2;
const ACCENT_GAIN = 1.35;
const ATTACK_SEC = 0.003;
// Ekor eksponensial setelah dur; lima konstanta waktu sudah hampir hening.
const RELEASE_TAU = 0.012;
const TAIL_SEC = RELEASE_TAU * 5;
const MAX_PAN = 0.6;
const CENTER_LANE = 2;
const PAN_PER_LANE = 0.25;

export function sfxLengthSec(name: SfxName): number {
  return Math.max(...SFX_RECIPES[name].map((t) => t.at + t.dur)) + TAIL_SEC;
}

/** Posisi stereo dari lajur agar tekanan terdengar di sisi yang sama dengan kristalnya. */
export function laneToPan(lane: number | undefined): number {
  if (lane === undefined || !Number.isFinite(lane)) return 0;
  const pan = (lane - CENTER_LANE) * PAN_PER_LANE;
  return Math.min(MAX_PAN, Math.max(-MAX_PAN, pan));
}

export interface SfxOptions {
  /** Waktu konteks saat efek berbunyi. */
  when: number;
  pan: number;
  volume: number;
  accent: boolean;
}

export function playSynthSfx(
  ctx: BaseAudioContext,
  destination: AudioNode,
  name: SfxName,
  opts: SfxOptions,
): void {
  const panner = ctx.createStereoPanner();
  panner.pan.value = opts.pan;
  panner.connect(destination);
  const pitch = opts.accent ? ACCENT_PITCH : 1;
  const level = opts.volume * (opts.accent ? ACCENT_GAIN : 1);
  for (const tone of SFX_RECIPES[name]) {
    const start = opts.when + tone.at;
    const end = start + tone.dur;
    const osc = ctx.createOscillator();
    osc.type = tone.type;
    osc.frequency.setValueAtTime(tone.hz * pitch, start);
    if (tone.hzEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(tone.hzEnd * pitch, end);
    }
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(tone.gain * level, start + ATTACK_SEC);
    gain.gain.setTargetAtTime(tone.gain * level * 0.4, start + ATTACK_SEC, tone.dur / 3);
    gain.gain.setTargetAtTime(0, end, RELEASE_TAU);
    osc.connect(gain);
    gain.connect(panner);
    osc.start(start);
    osc.stop(end + TAIL_SEC);
  }
}
