import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../core/settings';
import type { Bindings } from '../core/settings';
import {
  TOUCH_ZONE_MARGIN_PX,
  assignKey,
  buttonToLane,
  findKeyConflict,
  findKeyConflicts,
  gameButtonAction,
  gameKeyAction,
  keyToLane,
  laneAtPoint,
  listKeyConflicts,
  menuButtonAction,
  menuKeyAction,
  mirrorLane,
} from './mapping';
import type { ControlBindings } from './mapping';

const base: ControlBindings = DEFAULT_SETTINGS.controls;
const lefty: ControlBindings = { ...base, leftHanded: true };

describe('pemetaan tombol lajur keyboard', () => {
  it('memetakan D F J K ke lajur 0 sampai 3 di mode 4 lajur', () => {
    expect(['KeyD', 'KeyF', 'KeyJ', 'KeyK'].map((c) => keyToLane(c, base, 4))).toEqual([
      0, 1, 2, 3,
    ]);
    expect(keyToLane('Space', base, 4)).toBeNull();
  });

  it('memetakan D F Spasi J K ke lajur 0 sampai 4 di mode 5 lajur', () => {
    expect(['KeyD', 'KeyF', 'Space', 'KeyJ', 'KeyK'].map((c) => keyToLane(c, base, 5))).toEqual([
      0, 1, 2, 3, 4,
    ]);
  });

  it('mode kidal membuat tombol paling kiri memicu lajur yang tampil paling kiri', () => {
    expect(['KeyD', 'KeyF', 'KeyJ', 'KeyK'].map((c) => keyToLane(c, lefty, 4))).toEqual([
      3, 2, 1, 0,
    ]);
    expect(['KeyD', 'KeyF', 'Space', 'KeyJ', 'KeyK'].map((c) => keyToLane(c, lefty, 5))).toEqual([
      4, 3, 2, 1, 0,
    ]);
  });

  it('mengenali tombol skill dan jeda', () => {
    expect(gameKeyAction('Enter', base)).toBe('skill');
    expect(gameKeyAction('ShiftRight', base)).toBe('skill');
    expect(gameKeyAction('Escape', base)).toBe('jeda');
    expect(gameKeyAction('KeyP', base)).toBe('jeda');
    expect(gameKeyAction('KeyD', base)).toBeNull();
  });

  it('mirrorLane hanya membalik saat kidal', () => {
    expect(mirrorLane(0, 5, false)).toBe(0);
    expect(mirrorLane(0, 5, true)).toBe(4);
  });
});

describe('aksi menu', () => {
  it('memetakan panah, pilih, kembali, dan jeda', () => {
    expect(menuKeyAction('ArrowUp', base)).toBe('atas');
    expect(menuKeyAction('ArrowDown', base)).toBe('bawah');
    expect(menuKeyAction('ArrowLeft', base)).toBe('kiri');
    expect(menuKeyAction('ArrowRight', base)).toBe('kanan');
    expect(menuKeyAction('Enter', base)).toBe('pilih');
    expect(menuKeyAction('Space', base)).toBe('pilih');
    expect(menuKeyAction('Escape', base)).toBe('kembali');
    expect(menuKeyAction('Backspace', base)).toBe('kembali');
    expect(menuKeyAction('KeyP', base)).toBe('jeda');
    expect(menuKeyAction('KeyD', base)).toBeNull();
  });

  it('memetakan tombol gamepad standar di menu', () => {
    expect([12, 13, 14, 15, 0, 1, 9].map(menuButtonAction)).toEqual([
      'atas',
      'bawah',
      'kiri',
      'kanan',
      'pilih',
      'kembali',
      'jeda',
    ]);
    expect(menuButtonAction(6)).toBeNull();
  });
});

describe('pemetaan gamepad saat bermain', () => {
  it('memakai gamepadLanes4 dan gamepadLanes5', () => {
    expect([6, 4, 5, 7].map((b) => buttonToLane(b, base, 4))).toEqual([0, 1, 2, 3]);
    expect([6, 4, 0, 5, 7].map((b) => buttonToLane(b, base, 5))).toEqual([0, 1, 2, 3, 4]);
    expect(buttonToLane(0, base, 4)).toBeNull();
  });

  it('dicerminkan di mode kidal', () => {
    expect([6, 4, 5, 7].map((b) => buttonToLane(b, lefty, 4))).toEqual([3, 2, 1, 0]);
  });

  it('mengenali skill dan jeda', () => {
    expect(gameButtonAction(3, base)).toBe('skill');
    expect(gameButtonAction(9, base)).toBe('jeda');
    expect(gameButtonAction(2, base)).toBeNull();
  });
});

describe('laneAtPoint', () => {
  const bounds = [
    { left: 100, right: 150 },
    { left: 150, right: 200 },
    { left: 200, right: 250 },
    { left: 250, right: 300 },
  ];
  const gateY = 500;

  it('memilih kolom dari posisi x', () => {
    expect(laneAtPoint(120, 600, bounds, gateY, 'bawah', false)).toBe(0);
    expect(laneAtPoint(150, 600, bounds, gateY, 'bawah', false)).toBe(1);
    expect(laneAtPoint(299, 600, bounds, gateY, 'bawah', false)).toBe(3);
  });

  it('mengembalikan null di luar semua kolom', () => {
    expect(laneAtPoint(99, 600, bounds, gateY, 'bawah', false)).toBeNull();
    expect(laneAtPoint(300, 600, bounds, gateY, 'bawah', false)).toBeNull();
    expect(laneAtPoint(120, 600, [], gateY, 'bawah', false)).toBeNull();
  });

  it('zona bawah dimulai sedikit di atas gerbang, zona penuh mencakup seluruh tinggi', () => {
    const edge = gateY - TOUCH_ZONE_MARGIN_PX;
    expect(laneAtPoint(120, edge, bounds, gateY, 'bawah', false)).toBe(0);
    expect(laneAtPoint(120, edge - 1, bounds, gateY, 'bawah', false)).toBeNull();
    expect(laneAtPoint(120, 0, bounds, gateY, 'penuh', false)).toBe(0);
  });

  it('kolom paling kiri di mode kidal adalah lajur terakhir', () => {
    expect(laneAtPoint(120, 600, bounds, gateY, 'bawah', true)).toBe(3);
    expect(laneAtPoint(280, 600, bounds, gateY, 'bawah', true)).toBe(0);
  });
});

describe('bentrok tombol', () => {
  const plain: Bindings = DEFAULT_SETTINGS.controls;

  it('bindings default tidak punya bentrok', () => {
    expect(listKeyConflicts(plain)).toEqual([]);
  });

  it('mendeteksi tombol yang sudah dipakai aksi lain di mode yang sama', () => {
    expect(findKeyConflict(plain, { group: 'lanes4', index: 0 }, 'KeyF')).toEqual({
      group: 'lanes4',
      index: 1,
    });
    expect(findKeyConflict(plain, { group: 'lanes4', index: 0 }, 'Enter')).toEqual({
      group: 'skill',
      index: 0,
    });
    expect(findKeyConflict(plain, { group: 'skill', index: 0 }, 'Space')).toEqual({
      group: 'lanes5',
      index: 2,
    });
  });

  it('tidak menganggap lajur 4 dan 5 bentrok karena tidak aktif bersamaan', () => {
    expect(findKeyConflict(plain, { group: 'lanes4', index: 0 }, 'Space')).toBeNull();
  });

  it('tidak menganggap slot itu sendiri sebagai bentrok', () => {
    expect(findKeyConflict(plain, { group: 'lanes4', index: 0 }, 'KeyD')).toBeNull();
  });

  it('listKeyConflicts menemukan pasangan yang bentrok', () => {
    const broken: Bindings = { ...plain, skill: ['KeyD'] };
    expect(listKeyConflicts(broken)).toEqual([
      [
        { group: 'lanes4', index: 0 },
        { group: 'skill', index: 0 },
      ],
      [
        { group: 'lanes5', index: 0 },
        { group: 'skill', index: 0 },
      ],
    ]);
  });

  it('assignKey menukar kedua tombol tanpa mengubah masukan', () => {
    const next = assignKey(base, { group: 'lanes4', index: 0 }, 'KeyF');
    expect(next.lanes4).toEqual(['KeyF', 'KeyD', 'KeyJ', 'KeyK']);
    expect(base.lanes4).toEqual(['KeyD', 'KeyF', 'KeyJ', 'KeyK']);
    expect(next.leftHanded).toBe(false);
    expect(listKeyConflicts(next)).toEqual([]);
  });

  it('tombol skill yang bentrok dengan lajur 4 dan 5 ditukar di keduanya', () => {
    expect(findKeyConflicts(plain, { group: 'skill', index: 0 }, 'KeyD')).toEqual([
      { group: 'lanes4', index: 0 },
      { group: 'lanes5', index: 0 },
    ]);
    const next = assignKey(plain, { group: 'skill', index: 0 }, 'KeyD');
    expect(next.skill).toEqual(['KeyD', 'ShiftRight']);
    expect(next.lanes4[0]).toBe('Enter');
    expect(next.lanes5[0]).toBe('Enter');
    expect(listKeyConflicts(next)).toEqual([]);
  });

  it('assignKey tanpa bentrok hanya mengganti slot', () => {
    const next = assignKey(plain, { group: 'jeda', index: 1 }, 'KeyQ');
    expect(next.jeda).toEqual(['Escape', 'KeyQ']);
    expect(next.lanes4).toEqual(plain.lanes4);
  });

  it('slot tambahan mengambil tombol dari daftar skill lain', () => {
    const next = assignKey(plain, { group: 'jeda', index: 2 }, 'Enter');
    expect(next.jeda).toEqual(['Escape', 'KeyP', 'Enter']);
    expect(next.skill).toEqual(['ShiftRight']);
  });

  it('slot tambahan yang bentrok dengan lajur mengosongkan slot lajur itu', () => {
    const next = assignKey(plain, { group: 'skill', index: 2 }, 'KeyD');
    expect(next.skill).toEqual(['Enter', 'ShiftRight', 'KeyD']);
    expect(next.lanes4).toEqual(['', 'KeyF', 'KeyJ', 'KeyK']);
    expect(next.lanes5).toEqual(['', 'KeyF', 'Space', 'KeyJ', 'KeyK']);
  });
});
