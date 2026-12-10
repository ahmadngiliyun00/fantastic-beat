import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, migrateSettings } from '../../../../core/settings';
import {
  cariBentrokGamepad,
  labelTombol,
  labelTombolGamepad,
  namaSlot,
  pasangTombolGamepad,
} from './kontrol';

const kontrol = DEFAULT_SETTINGS.controls;

describe('labelTombol', () => {
  it('menyederhanakan kode huruf, angka, dan tombol khusus', () => {
    expect(labelTombol('KeyD')).toBe('D');
    expect(labelTombol('Digit7')).toBe('7');
    expect(labelTombol('Space')).toBe('Spasi');
    expect(labelTombol('ShiftRight')).toBe('Shift kanan');
    expect(labelTombol('ArrowLeft')).toBe('Panah kiri');
  });

  it('menandai slot kosong dan mempertahankan kode yang tak dikenal', () => {
    expect(labelTombol('')).toBe('Belum diatur');
    expect(labelTombol('IntlRo')).toBe('IntlRo');
  });
});

describe('labelTombolGamepad', () => {
  it('memberi nama tombol standar dan cadangan untuk indeks lain', () => {
    expect(labelTombolGamepad(6)).toBe('LT');
    expect(labelTombolGamepad(3)).toBe('Y');
    expect(labelTombolGamepad(20)).toBe('Tombol 20');
  });
});

describe('bentrok tombol gamepad', () => {
  it('menemukan slot lain di mode yang sama', () => {
    const bentrok = cariBentrokGamepad(kontrol, { group: 'gamepadLanes4', index: 0 }, 3);
    expect(bentrok).toEqual([{ group: 'gamepadSkill' }]);
  });

  it('tidak menganggap lajur 4 dan lajur 5 bentrok satu sama lain', () => {
    // Tombol 4 dipakai lajur 2 di kedua mode, tetapi keduanya tidak aktif bersamaan.
    const bentrok = cariBentrokGamepad(kontrol, { group: 'gamepadLanes4', index: 0 }, 4);
    expect(bentrok).toEqual([{ group: 'gamepadLanes4', index: 1 }]);
  });

  it('tidak melaporkan slot itu sendiri', () => {
    expect(cariBentrokGamepad(kontrol, { group: 'gamepadSkill' }, 3)).toEqual([]);
  });

  it('skill bentrok dengan lajur di kedua mode', () => {
    const bentrok = cariBentrokGamepad(kontrol, { group: 'gamepadSkill' }, 0);
    expect(bentrok).toEqual([{ group: 'gamepadLanes5', index: 2 }]);
  });
});

describe('pasangTombolGamepad', () => {
  it('menukar tombol dengan slot yang bentrok dan tidak mengubah masukan', () => {
    const awal = structuredClone(kontrol);
    const hasil = pasangTombolGamepad(kontrol, { group: 'gamepadLanes4', index: 0 }, 3);
    expect(hasil.gamepadLanes4[0]).toBe(3);
    expect(hasil.gamepadSkill).toBe(6);
    expect(kontrol).toEqual(awal);
  });

  it('tanpa bentrok hanya mengganti satu slot', () => {
    const hasil = pasangTombolGamepad(kontrol, { group: 'gamepadJeda' }, 8);
    expect(hasil.gamepadJeda).toBe(8);
    expect(hasil.gamepadLanes4).toEqual(kontrol.gamepadLanes4);
  });

  it('hasilnya lolos migrateSettings tanpa kembali ke bawaan', () => {
    const hasil = pasangTombolGamepad(kontrol, { group: 'gamepadLanes4', index: 3 }, 6);
    const dimigrasi = migrateSettings({ ...DEFAULT_SETTINGS, controls: hasil });
    expect(dimigrasi.controls.gamepadLanes4).toEqual(hasil.gamepadLanes4);
    expect(new Set(hasil.gamepadLanes4).size).toBe(4);
  });
});

describe('namaSlot', () => {
  it('menyebut lajur dengan nomor dari satu dan aksi dengan namanya', () => {
    expect(namaSlot({ group: 'lanes4', index: 1 })).toBe('lajur 2');
    expect(namaSlot({ group: 'skill', index: 0 })).toBe('Skill');
    expect(namaSlot({ group: 'gamepadJeda' })).toBe('Jeda');
  });
});
