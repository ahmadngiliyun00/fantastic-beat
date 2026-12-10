import { describe, expect, it } from 'vitest';
import { parseStartHook } from './startHook';

describe('parseStartHook', () => {
  it('membaca lagu, tingkat, dan jumlah lajur', () => {
    const request = parseStartHook('?mulai=bawaan:orbit-neon&tingkat=sulit&lajur=5');
    expect(request).toMatchObject({
      song: { source: 'bawaan', id: 'orbit-neon' },
      difficulty: 'sulit',
      laneCount: 5,
    });
  });

  it('memakai Mudah dan 4 lajur bila parameter kosong atau salah', () => {
    const request = parseStartHook('?mulai=bawaan:orbit-neon&tingkat=gila&lajur=9');
    expect(request).toMatchObject({ difficulty: 'mudah', laneCount: 4 });
  });

  it('mengembalikan null tanpa parameter mulai', () => {
    expect(parseStartHook('')).toBeNull();
    expect(parseStartHook('?tingkat=mudah')).toBeNull();
  });

  it('menolak bentuk mulai yang rusak atau sumber yang tidak didukung', () => {
    expect(parseStartHook('?mulai=orbit-neon')).toBeNull();
    expect(parseStartHook('?mulai=bawaan:')).toBeNull();
    expect(parseStartHook('?mulai=spotify:abc')).toBeNull();
  });

  it('memakai loadout yang diberikan', () => {
    const request = parseStartHook('?mulai=lokal:abc123', {
      characterId: 'zuzu',
      guitarId: 'kuasar',
    });
    expect(request?.loadout).toEqual({ characterId: 'zuzu', guitarId: 'kuasar' });
    expect(request?.song).toEqual({ source: 'lokal', id: 'abc123' });
  });
});
