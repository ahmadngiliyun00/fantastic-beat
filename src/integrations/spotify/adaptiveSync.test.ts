import { describe, expect, it } from 'vitest';
import type { Judgement } from '../../core';
import { createAdaptiveSync } from './adaptiveSync';

function judgement(deltaMs: number, kind: Judgement['kind'] = 'bagus'): Judgement {
  return { kind, noteId: 0, lane: 0, deltaMs, t: 0 };
}

describe('sinkron adaptif', () => {
  it('belum mengoreksi sebelum ada 12 nilai', () => {
    const sync = createAdaptiveSync();
    for (let i = 0; i < 11; i += 1) expect(sync.push(judgement(60))).toBeNull();
    expect(sync.size()).toBe(11);
  });

  it('rata-rata di atas 20 ms memberi nudge setengah rata-rata lalu jendela dikosongkan', () => {
    const sync = createAdaptiveSync();
    let result: number | null = null;
    for (let i = 0; i < 12; i += 1) result = sync.push(judgement(30));
    expect(result).toBe(15);
    expect(sync.size()).toBe(0);
  });

  it('koreksi dibatasi 40 ms dan arah negatif ikut dipertahankan', () => {
    const sync = createAdaptiveSync();
    let late: number | null = null;
    for (let i = 0; i < 12; i += 1) late = sync.push(judgement(200));
    expect(late).toBe(40);
    let early: number | null = null;
    for (let i = 0; i < 12; i += 1) early = sync.push(judgement(-50));
    expect(early).toBe(-25);
  });

  it('rata-rata 20 ms atau kurang tidak mengoreksi dan jendela bergeser di 16 nilai', () => {
    const sync = createAdaptiveSync();
    for (let i = 0; i < 20; i += 1) expect(sync.push(judgement(i % 2 === 0 ? 20 : -20))).toBeNull();
    expect(sync.size()).toBe(16);
  });

  it('meleset dan delta bukan angka diabaikan', () => {
    const sync = createAdaptiveSync();
    expect(sync.push(judgement(Number.NaN, 'meleset'))).toBeNull();
    expect(sync.push(judgement(80, 'meleset'))).toBeNull();
    expect(sync.push(judgement(Number.NaN))).toBeNull();
    expect(sync.size()).toBe(0);
  });

  it('reset mengosongkan jendela', () => {
    const sync = createAdaptiveSync();
    for (let i = 0; i < 11; i += 1) sync.push(judgement(-100));
    sync.reset();
    expect(sync.size()).toBe(0);
  });
});
