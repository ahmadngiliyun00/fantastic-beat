// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { isAppError } from '../core/errors';
import { createGameRenderer } from './index';

describe('createGameRenderer tanpa WebGL', () => {
  it('memberi nilai aman sebelum mount', () => {
    const renderer = createGameRenderer();
    expect(renderer.laneScreenBounds()).toEqual([]);
    expect(renderer.gateScreenY()).toBe(0);
    expect(renderer.stats()).toEqual({ fps: 0, drawCalls: 0, quality: 'sedang' });
    renderer.setScene({ kind: 'menu', stage: 'orbit-neon', mood: 'menu' });
    renderer.setFrameProvider(null);
    renderer.onSessionEvent({ type: 'multiplier', value: 2 });
    renderer.setLanePressed(0, true);
    renderer.resize();
    renderer.dispose();
    renderer.dispose();
  });

  it('kualitas tetap dipakai apa adanya, otomatis mulai dari sedang', () => {
    const renderer = createGameRenderer();
    renderer.setOptions({
      quality: 'tinggi',
      reducedMotion: false,
      flashes: true,
      colorblindGlyphs: false,
      leftHanded: false,
      showFps: false,
      fpsCap: 60,
    });
    expect(renderer.stats().quality).toBe('tinggi');
    renderer.dispose();
  });

  it('perangkat tanpa WebGL mendapat AppError berbahasa Indonesia', () => {
    const renderer = createGameRenderer();
    const container = document.createElement('div');
    let error: unknown = null;
    try {
      renderer.mount(container);
    } catch (e) {
      error = e;
    }
    expect(isAppError(error)).toBe(true);
    expect((error as Error).message).toContain('WebGL');
    renderer.dispose();
  });
});
