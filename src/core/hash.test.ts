import { describe, expect, it } from 'vitest';
import { sha1Hex } from './hash';

describe('sha1Hex', () => {
  it('cocok dengan vektor uji SHA-1 untuk "abc"', async () => {
    const data = new TextEncoder().encode('abc');
    expect(await sha1Hex(data)).toBe('a9993e364706816aba3e25717850c26c9cd0d89d');
  });
});
