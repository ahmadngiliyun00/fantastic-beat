import { describe, expect, it } from 'vitest';
import { createFpsCounter, createFramePacer } from './pacing';

function renderedFrames(cap: 30 | 60 | 0, hz: number, seconds: number): number {
  const pacer = createFramePacer(cap);
  let count = 0;
  for (let i = 0; i < hz * seconds; i++) if (pacer.shouldRender((i * 1000) / hz)) count++;
  return count;
}

describe('pembatas FPS', () => {
  it('tanpa batas menggambar setiap frame', () => {
    expect(renderedFrames(0, 120, 2)).toBe(240);
  });

  it('batas 60 di layar 60 Hz menggambar setiap frame', () => {
    expect(renderedFrames(60, 60, 2)).toBe(120);
  });

  it('batas 30 di layar 60 Hz menggambar separuhnya', () => {
    expect(renderedFrames(30, 60, 2)).toBe(60);
  });

  it('batas 60 di layar 120 dan 144 Hz mendekati 60 FPS', () => {
    expect(renderedFrames(60, 120, 2)).toBeGreaterThanOrEqual(119);
    expect(renderedFrames(60, 120, 2)).toBeLessThanOrEqual(121);
    const di144 = renderedFrames(60, 144, 2);
    expect(di144).toBeGreaterThanOrEqual(110);
    expect(di144).toBeLessThanOrEqual(121);
  });

  it('mengganti batas memulai jadwal baru', () => {
    const pacer = createFramePacer(30);
    expect(pacer.shouldRender(0)).toBe(true);
    expect(pacer.shouldRender(16)).toBe(false);
    pacer.setCap(0);
    expect(pacer.shouldRender(17)).toBe(true);
  });
});

describe('penghitung FPS', () => {
  it('menghitung frame dalam satu detik terakhir', () => {
    const counter = createFpsCounter();
    for (let t = 0; t < 3000; t += 1000 / 60) counter.tick(t);
    expect(counter.fps(3000)).toBeGreaterThanOrEqual(59);
    expect(counter.fps(3000)).toBeLessThanOrEqual(61);
    expect(counter.fps(10000)).toBe(0);
  });
});
