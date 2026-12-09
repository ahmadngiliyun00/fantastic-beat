import { describe, expect, it } from 'vitest';
import { FLASH_MIN_INTERVAL_MS, createFlashLimiter } from './flash';

describe('pembatas kilatan', () => {
  it('menolak kilatan yang terlalu rapat', () => {
    const limiter = createFlashLimiter();
    expect(limiter.tryFlash(0)).toBe(true);
    expect(limiter.tryFlash(FLASH_MIN_INTERVAL_MS - 1)).toBe(false);
    expect(limiter.tryFlash(FLASH_MIN_INTERVAL_MS)).toBe(true);
  });

  it('tidak pernah lebih dari 3 kilatan per detik walau diminta tiap frame', () => {
    const limiter = createFlashLimiter();
    for (let t = 0; t < 20000; t += 1000 / 60) {
      limiter.tryFlash(t);
      expect(limiter.countInLastSecond(t)).toBeLessThanOrEqual(3);
    }
    expect(limiter.maxPerSecond).toBe(3);
  });

  it('kilat per setengah ketukan di 150 BPM dilewati sebagian', () => {
    const limiter = createFlashLimiter();
    const halfBeatMs = 60000 / 150 / 2;
    let accepted = 0;
    for (let i = 0; i < 100; i++) if (limiter.tryFlash(i * halfBeatMs)) accepted++;
    expect(accepted).toBe(50);
    expect(limiter.maxPerSecond).toBeLessThanOrEqual(3);
  });

  it('kilat per ketukan di 150 BPM semuanya lolos', () => {
    const limiter = createFlashLimiter();
    const beatMs = 60000 / 150;
    let accepted = 0;
    for (let i = 0; i < 40; i++) if (limiter.tryFlash(i * beatMs)) accepted++;
    expect(accepted).toBe(40);
    expect(limiter.total).toBe(40);
  });
});
