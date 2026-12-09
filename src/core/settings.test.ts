import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, migrateSettings } from './settings';

describe('migrateSettings', () => {
  it('mengembalikan nilai default untuk masukan kosong atau rusak', () => {
    expect(migrateSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(migrateSettings('acak')).toEqual(DEFAULT_SETTINGS);
    expect(migrateSettings([1, 2])).toEqual(DEFAULT_SETTINGS);
  });

  it('tidak berbagi referensi array dengan DEFAULT_SETTINGS', () => {
    const s = migrateSettings(undefined);
    s.controls.lanes4[0] = 'KeyA';
    expect(DEFAULT_SETTINGS.controls.lanes4[0]).toBe('KeyD');
  });

  it('mempertahankan nilai valid dan mengganti nilai tidak valid', () => {
    const s = migrateSettings({
      version: 1,
      gameplay: { noteSpeed: 3.04, tolerance: 'santai', laneCount: 7, difficulty: 'ahli' },
      audio: { music: 2, audioOffsetMs: -1000, visualOffsetMs: 12.6 },
      graphics: { fpsCap: 45, quality: 'tinggi' },
      spotify: { clientIdOverride: '  abc-123 DEF  ' },
    });
    expect(s.gameplay.noteSpeed).toBe(3);
    expect(s.gameplay.tolerance).toBe('santai');
    expect(s.gameplay.laneCount).toBe(4);
    expect(s.gameplay.difficulty).toBe('ahli');
    expect(s.audio.music).toBe(1);
    expect(s.audio.audioOffsetMs).toBe(-300);
    expect(s.audio.visualOffsetMs).toBe(13);
    expect(s.graphics.fpsCap).toBe(60);
    expect(s.graphics.quality).toBe('tinggi');
    expect(s.spotify.clientIdOverride).toBe('abc123DEF');
  });

  it('menolak tombol lajur yang duplikat atau jumlahnya salah', () => {
    const s = migrateSettings({
      controls: { lanes4: ['KeyA', 'KeyA', 'KeyJ', 'KeyK'], lanes5: ['KeyA', 'KeyS'] },
    });
    expect(s.controls.lanes4).toEqual(DEFAULT_SETTINGS.controls.lanes4);
    expect(s.controls.lanes5).toEqual(DEFAULT_SETTINGS.controls.lanes5);
  });

  it('mengabaikan data dari versi skema yang tidak dikenal', () => {
    expect(migrateSettings({ version: 99, gameplay: { noFail: true } })).toEqual(DEFAULT_SETTINGS);
  });
});
