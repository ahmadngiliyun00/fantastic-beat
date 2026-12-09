import { describe, expect, it } from 'vitest';
import { addKick, addSineNote, midiToHz } from './synthetic';
import { YIN_DEFAULTS, butterworthLowpass, hzToMidi, segmentBassNotes, trackPitch } from './yin';

const SR = 22050;

function rms(values: Float32Array, from: number, to: number): number {
  let sum = 0;
  for (let i = from; i < to; i++) sum += (values[i] as number) ** 2;
  return Math.sqrt(sum / (to - from));
}

describe('YIN untuk nada bass', () => {
  it('parameter awal sesuai 06 bagian 4.6', () => {
    expect(YIN_DEFAULTS).toMatchObject({
      decimation: 4,
      frameSize: 512,
      window: 256,
      minLag: 14,
      maxLag: 184,
      hop: 128,
      threshold: 0.15,
      cutoffHz: 500,
    });
  });

  it('hzToMidi sesuai rumus 69 + 12 log2(f / 440)', () => {
    expect(hzToMidi(440)).toBe(69);
    expect(hzToMidi(82.40689)).toBeCloseTo(40, 4);
  });

  it('Butterworth 500 Hz meloloskan 100 Hz dan meredam 3 kHz', () => {
    const low = Float32Array.from({ length: SR }, (_, i) => Math.sin((2 * Math.PI * 100 * i) / SR));
    const high = Float32Array.from({ length: SR }, (_, i) =>
      Math.sin((2 * Math.PI * 3000 * i) / SR),
    );
    expect(rms(butterworthLowpass(low, SR, 500), 2000, SR)).toBeCloseTo(Math.SQRT1_2, 2);
    expect(rms(butterworthLowpass(high, SR, 500), 2000, SR)).toBeLessThan(0.002);
  });

  it.each([28, 33, 40, 47, 52, 60])('sinus MIDI %i terdeteksi dalam 0,25 semitone', (midi) => {
    const signal = new Float32Array(SR);
    addSineNote(signal, SR, { t: 0.1, dur: 0.8, midi });
    const track = trackPitch(signal, SR);
    const mid = Math.round(0.5 / track.hopSec);
    expect(track.voiced[mid]).toBe(1);
    expect(Math.abs(hzToMidi(track.f0[mid] as number) - midi)).toBeLessThan(0.25);
    // Hening sebelum nada dianggap tak bersuara.
    expect(track.voiced[0]).toBe(0);
  });

  it('segmentasi memisahkan nada naik dan nada yang dipetik ulang', () => {
    const signal = new Float32Array(SR * 4);
    const notes = [
      { t: 0.5, dur: 0.45, midi: 40 },
      { t: 1.0, dur: 0.45, midi: 43 },
      { t: 1.5, dur: 0.45, midi: 45 },
      { t: 2.0, dur: 0.95, midi: 47 },
    ];
    for (const n of notes) addSineNote(signal, SR, n);
    const track = trackPitch(signal, SR);
    const found = segmentBassNotes(track, [0.5, 1.0, 1.5, 2.0]);
    expect(found.map((n) => n.pitch)).toEqual([40, 43, 45, 47]);
    for (let i = 0; i < notes.length; i++) {
      const expected = notes[i] as { t: number; dur: number };
      const actual = found[i] as { t: number; dur: number };
      expect(Math.abs(actual.t - expected.t)).toBeLessThan(0.035);
      expect(Math.abs(actual.dur - expected.dur)).toBeLessThan(0.1);
      expect(found[i]?.strength).toBeGreaterThan(0);
      expect(found[i]?.strength).toBeLessThanOrEqual(1);
    }
  });

  it('nada sama yang dipetik ulang dipisah oleh onset pita rendah', () => {
    const signal = new Float32Array(SR * 2);
    addSineNote(signal, SR, { t: 0.2, dur: 1.2, midi: 40 });
    const track = trackPitch(signal, SR);
    const found = segmentBassNotes(track, [0.2, 0.8]);
    expect(found).toHaveLength(2);
    expect(found[1]?.t).toBeCloseTo(0.8, 1);
  });

  it('kick dengan pitch menurun tidak dianggap nada bass stabil', () => {
    const signal = new Float32Array(SR * 2);
    addKick(signal, SR, 0.5);
    addKick(signal, SR, 1.2);
    const track = trackPitch(signal, SR);
    expect(segmentBassNotes(track, [0.5, 1.2])).toEqual([]);
  });

  it('frekuensi uji sesuai MIDI', () => {
    expect(midiToHz(69)).toBe(440);
  });
});
