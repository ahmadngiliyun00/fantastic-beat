import { describe, expect, it } from 'vitest';
import { buildEvents, type EventInput } from './events';

const FPS = 100;
const FRAMES = 1000;

function baseInput(): EventInput {
  return {
    fps: FPS,
    lagSec: 0,
    periodSec: 0.5,
    onsets: [[], [], [], []],
    strength: [0, 1, 2, 3].map(() => new Float32Array(FRAMES)),
    energy: [0, 1, 2, 3].map(() => new Float32Array(FRAMES)),
    flatness: new Float32Array(FRAMES),
    bassNotes: [],
  };
}

function setOnset(input: EventInput, band: number, frame: number, strength: number): void {
  (input.onsets[band] as number[]).push(frame);
  (input.strength[band] as Float32Array)[frame] = strength;
  (input.energy[band] as Float32Array)[frame] = 1;
}

describe('pembentukan peristiwa dari onset', () => {
  it('onset kuat di keempat pita menjadi satu peristiwa onset', () => {
    const input = baseInput();
    setOnset(input, 0, 100, 0.9);
    setOnset(input, 1, 101, 0.8);
    setOnset(input, 2, 100, 1.4);
    setOnset(input, 3, 99, 0.7);
    const events = buildEvents(input);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ layer: 'onset', t: 0.99, dur: 0, strength: 1 });
  });

  it('pita rendah tanpa pitch menjadi kick, dengan nada bass stabil menjadi bass', () => {
    const input = baseInput();
    setOnset(input, 0, 100, 0.8);
    setOnset(input, 0, 300, 0.7);
    input.bassNotes = [{ t: 3.01, dur: 0.4, pitch: 40, strength: 0.6 }];
    const events = buildEvents(input);
    expect(events.map((e) => e.layer)).toEqual(['kick', 'bass']);
    expect(events[0]).toMatchObject({ t: 1, band: 0, strength: 0.8 });
    expect(events[1]).toMatchObject({ t: 3.01, dur: 0.4, pitch: 40, band: 0 });
  });

  it('pita rendah-tengah dan tengah yang berisik menjadi snare, yang bernada menjadi onset', () => {
    const input = baseInput();
    setOnset(input, 1, 200, 0.6);
    setOnset(input, 2, 201, 0.9);
    input.flatness[200] = 0.8;
    input.flatness[201] = 0.8;
    setOnset(input, 2, 400, 0.5);
    input.flatness[400] = 0.1;
    const events = buildEvents(input);
    expect(events).toHaveLength(2);
    expect(events[0]).toMatchObject({ layer: 'snare', t: 2, strength: 0.9, band: 2 });
    expect(events[1]).toMatchObject({ layer: 'onset', t: 4, band: 2 });
  });

  it('pita tinggi menjadi hat', () => {
    const input = baseInput();
    setOnset(input, 3, 150, 0.4);
    expect(buildEvents(input)).toEqual([{ t: 1.5, dur: 0, layer: 'hat', strength: 0.4, band: 3 }]);
  });

  it('durasi mengikuti energi pita sampai turun di bawah 50 persen, maksimal 4 ketukan', () => {
    const input = baseInput();
    setOnset(input, 2, 100, 0.6);
    const energy = input.energy[2] as Float32Array;
    for (let f = 100; f < 160; f++) energy[f] = 1; // 0,6 detik, lebih dari 1/4 ketukan
    setOnset(input, 2, 500, 0.6);
    for (let f = 500; f < 505; f++) energy[f] = 1; // 0,05 detik, bunyi perkusif
    setOnset(input, 2, 700, 0.6);
    for (let f = 700; f < FRAMES; f++) energy[f] = 1; // dipotong 4 ketukan
    const events = buildEvents(input);
    expect(events.map((e) => e.dur)).toEqual([0.6, 0, 2]);
  });

  it('onset pita 1 yang bernada di dekat kick dianggap bagian kick', () => {
    const input = baseInput();
    setOnset(input, 0, 100, 0.8);
    setOnset(input, 1, 101, 0.5);
    const events = buildEvents(input);
    expect(events.map((e) => e.layer)).toEqual(['kick']);
  });

  it('peristiwa urut menurut waktu', () => {
    const input = baseInput();
    setOnset(input, 3, 500, 0.5);
    setOnset(input, 0, 100, 0.5);
    input.bassNotes = [{ t: 3, dur: 0.2, pitch: 45, strength: 0.5 }];
    const times = buildEvents(input).map((e) => e.t);
    expect(times).toEqual([...times].sort((a, b) => a - b));
  });
});
