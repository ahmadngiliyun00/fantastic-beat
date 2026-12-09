import type { SynthNote, ToneSettings } from './types';

export type ChannelName =
  'kick' | 'snare' | 'clap' | 'hat' | 'crash' | 'bass' | 'padL' | 'padR' | 'lead' | 'arp';

export interface Voices {
  ctx: BaseAudioContext;
  noise: AudioBuffer;
  channels: Record<ChannelName, AudioNode>;
  tone: ToneSettings;
  /** Posisi awal di buffer noise per pukulan, berbenih agar tiap pukulan sedikit berbeda. */
  noiseOffset(): number;
}

export function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function oscillator(
  v: Voices,
  type: OscillatorType,
  hz: number,
  t: number,
  stop: number,
  detune = 0,
): OscillatorNode {
  const osc = v.ctx.createOscillator();
  osc.type = type;
  osc.frequency.value = hz;
  if (detune !== 0) osc.detune.value = detune;
  osc.start(t);
  osc.stop(stop);
  return osc;
}

/** Selubung pukulan: naik cepat lalu meluruh dengan konstanta waktu `tau`. */
function hitGain(v: Voices, t: number, peak: number, tau: number, attack = 0.002): GainNode {
  const g = v.ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + attack);
  g.gain.setTargetAtTime(0, t + attack, tau);
  return g;
}

/** Selubung bernada: attack, turun ke sustain, lalu lepas setelah durasi not. */
function noteGain(
  v: Voices,
  t: number,
  dur: number,
  peak: number,
  opts: { attack: number; sustain: number; decayTau: number; releaseTau: number },
): GainNode {
  const g = v.ctx.createGain();
  const attackEnd = t + Math.min(opts.attack, Math.max(0.002, dur * 0.5));
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, attackEnd);
  g.gain.setTargetAtTime(peak * opts.sustain, attackEnd, opts.decayTau);
  g.gain.setTargetAtTime(0, Math.max(attackEnd, t + dur), opts.releaseTau);
  return g;
}

function noiseHit(
  v: Voices,
  out: AudioNode,
  t: number,
  peak: number,
  tau: number,
  length: number,
  filter?: BiquadFilterNode,
): void {
  const src = v.ctx.createBufferSource();
  src.buffer = v.noise;
  src.loop = true;
  const g = hitGain(v, t, peak, tau);
  if (filter) {
    src.connect(filter);
    filter.connect(g);
  } else {
    src.connect(g);
  }
  g.connect(out);
  src.start(t, v.noiseOffset());
  src.stop(t + length);
}

function kick(v: Voices, t: number, vel: number): void {
  const osc = v.ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(155, t);
  osc.frequency.exponentialRampToValueAtTime(52, t + 0.07);
  osc.frequency.exponentialRampToValueAtTime(42, t + 0.4);
  const g = v.ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vel, t + 0.002);
  g.gain.setTargetAtTime(0, t + 0.08, 0.09);
  osc.connect(g);
  g.connect(v.channels.kick);
  osc.start(t);
  osc.stop(t + 0.6);
  noiseHit(v, v.channels.kick, t, vel * 0.25, 0.004, 0.03);
}

function snare(v: Voices, t: number, vel: number): void {
  const body = oscillator(v, 'triangle', 190, t, t + 0.25);
  body.frequency.setValueAtTime(210, t);
  body.frequency.exponentialRampToValueAtTime(160, t + 0.08);
  const g = hitGain(v, t, vel * 0.55, 0.045);
  body.connect(g);
  g.connect(v.channels.snare);
  const hp = v.ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 1400;
  noiseHit(v, v.channels.snare, t, vel * 0.8, 0.06, 0.35, hp);
}

function clap(v: Voices, t: number, vel: number): void {
  const src = v.ctx.createBufferSource();
  src.buffer = v.noise;
  src.loop = true;
  const g = v.ctx.createGain();
  // Tiga semburan rapat meniru beberapa tangan yang bertepuk hampir bersamaan.
  g.gain.setValueAtTime(0, t);
  for (const offset of [0, 0.011, 0.023]) {
    g.gain.setValueAtTime(vel, t + offset);
    g.gain.setTargetAtTime(vel * 0.15, t + offset + 0.001, 0.004);
  }
  g.gain.setValueAtTime(vel * 0.8, t + 0.034);
  g.gain.setTargetAtTime(0, t + 0.035, 0.06);
  src.connect(g);
  g.connect(v.channels.clap);
  src.start(t, v.noiseOffset());
  src.stop(t + 0.4);
}

function pitchedBass(v: Voices, note: SynthNote, t: number): void {
  const pitch = note.pitches[0];
  if (pitch === undefined) return;
  const hz = midiToHz(pitch);
  const { tone } = v;
  const stop = t + note.dur + 0.3;
  const filter = v.ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.Q.value = tone.bassResonance;
  filter.frequency.setValueAtTime(tone.bassCutoff * (2 + 3 * note.velocity), t);
  filter.frequency.setTargetAtTime(tone.bassCutoff, t + 0.005, 0.07);
  const g = noteGain(v, t, note.dur, note.velocity * 0.55, {
    attack: 0.004,
    sustain: 0.8,
    decayTau: 0.12,
    releaseTau: 0.03,
  });
  const voices: OscillatorNode[] =
    tone.bass === 'reese'
      ? [oscillator(v, 'sawtooth', hz, t, stop, -14), oscillator(v, 'sawtooth', hz, t, stop, 14)]
      : tone.bass === 'square'
        ? [oscillator(v, 'square', hz, t, stop)]
        : tone.bass === 'sub'
          ? [oscillator(v, 'triangle', hz, t, stop)]
          : [oscillator(v, 'sawtooth', hz, t, stop)];
  for (const osc of voices) osc.connect(filter);
  filter.connect(g);
  // Sub sinus tanpa filter menjaga bobot nada rendah di speaker kecil maupun besar.
  const sub = oscillator(v, 'sine', hz, t, stop);
  const subGain = v.ctx.createGain();
  subGain.gain.value = 0.5;
  sub.connect(subGain);
  subGain.connect(g);
  g.connect(v.channels.bass);
}

function pad(v: Voices, note: SynthNote, t: number): void {
  if (note.pitches.length === 0) return;
  const short = note.dur < 0.3;
  const peak = (note.velocity * 0.45) / Math.sqrt(note.pitches.length);
  const env = {
    attack: short ? 0.006 : Math.min(0.35, note.dur * 0.3),
    sustain: short ? 0.5 : 0.85,
    decayTau: short ? 0.05 : 0.4,
    releaseTau: short ? 0.06 : 0.25,
  };
  const stop = t + note.dur + (short ? 0.4 : 1.4);
  const left = noteGain(v, t, note.dur, peak, env);
  const right = noteGain(v, t, note.dur, peak, env);
  for (const pitch of note.pitches) {
    const hz = midiToHz(pitch);
    oscillator(v, 'sawtooth', hz, t, stop, -9).connect(left);
    oscillator(v, 'sawtooth', hz, t, stop, 9).connect(right);
  }
  left.connect(v.channels.padL);
  right.connect(v.channels.padR);
}

function lead(v: Voices, note: SynthNote, t: number): void {
  const pitch = note.pitches[0];
  if (pitch === undefined) return;
  const hz = midiToHz(pitch);
  const stop = t + note.dur + 0.5;
  const a = oscillator(v, v.tone.lead, hz, t, stop, -6);
  const b = oscillator(v, v.tone.lead, hz, t, stop, 6);
  const filter = v.ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.Q.value = 1.5;
  filter.frequency.setValueAtTime(v.tone.leadCutoff * 1.8, t);
  filter.frequency.setTargetAtTime(v.tone.leadCutoff, t + 0.01, 0.12);
  const g = noteGain(v, t, note.dur, note.velocity * 0.42, {
    attack: 0.008,
    sustain: 0.75,
    decayTau: 0.15,
    releaseTau: 0.07,
  });
  a.connect(filter);
  b.connect(filter);
  filter.connect(g);
  g.connect(v.channels.lead);
  if (note.dur >= 0.4) {
    // Vibrato tertunda hanya untuk nada panjang, seperti pemain sungguhan.
    const lfo = oscillator(v, 'sine', 5.5, t, stop);
    const depth = v.ctx.createGain();
    depth.gain.setValueAtTime(0, t);
    depth.gain.setValueAtTime(0, t + 0.18);
    depth.gain.linearRampToValueAtTime(14, t + Math.min(note.dur, 0.6));
    lfo.connect(depth);
    depth.connect(a.detune);
    depth.connect(b.detune);
  }
}

function arp(v: Voices, note: SynthNote, t: number): void {
  const pitch = note.pitches[0];
  if (pitch === undefined) return;
  const tau = v.tone.arp === 'triangle' ? 0.12 : 0.07;
  // Enam konstanta waktu sudah di bawah -50 dB; menghentikan lebih awal memangkas waktu render
  // karena arpeggio adalah not terbanyak di setiap lagu.
  const osc = oscillator(v, v.tone.arp, midiToHz(pitch), t, t + tau * 6);
  const filter = v.ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(4200, t);
  filter.frequency.setTargetAtTime(900, t + 0.002, 0.06);
  const g = hitGain(v, t, note.velocity * 0.5, tau);
  osc.connect(filter);
  filter.connect(g);
  g.connect(v.channels.arp);
}

export function playNote(v: Voices, note: SynthNote, t: number): void {
  const vel = note.velocity;
  switch (note.instrument) {
    case 'kick':
      return kick(v, t, vel);
    case 'snare':
      return snare(v, t, vel);
    case 'clap':
      return clap(v, t, vel);
    case 'hat':
      return noiseHit(v, v.channels.hat, t, vel * 0.5, 0.016, 0.1);
    case 'openhat':
      return noiseHit(v, v.channels.hat, t, vel * 0.42, 0.11, 0.7);
    case 'crash':
      return noiseHit(v, v.channels.crash, t, vel * 0.55, 0.55, 3.5);
    case 'bass':
      return pitchedBass(v, note, t);
    case 'pad':
      return pad(v, note, t);
    case 'lead':
      return lead(v, note, t);
    case 'arp':
      return arp(v, note, t);
  }
}
