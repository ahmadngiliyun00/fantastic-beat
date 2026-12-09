// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../core/settings';
import type { InputService } from '../core/services';
import type { InputEvent, LaneBounds } from '../core/types';
import type { GamepadLike } from './gamepad';
import { createInputService, createInputServiceWith } from './index';

const BOUNDS: LaneBounds[] = [
  { left: 0, right: 100 },
  { left: 100, right: 200 },
  { left: 200, right: 300 },
  { left: 300, right: 400 },
];
const GATE_Y = 500;

function keyEvent(type: 'keydown' | 'keyup', code: string, timeStamp: number, repeat = false) {
  const event = new KeyboardEvent(type, { code, repeat, bubbles: true, cancelable: true });
  Object.defineProperty(event, 'timeStamp', { value: timeStamp });
  return event;
}

function pointer(
  type: string,
  pointerId: number,
  clientX: number,
  clientY: number,
  timeStamp: number,
) {
  const event = new PointerEvent(type, {
    pointerId,
    clientX,
    clientY,
    pointerType: 'touch',
    bubbles: true,
    cancelable: true,
  });
  Object.defineProperty(event, 'timeStamp', { value: timeStamp });
  return event;
}

describe('createInputService di browser', () => {
  let input: InputService;
  let events: InputEvent[];
  let off: () => void;
  let el: HTMLDivElement;

  beforeEach(() => {
    input = createInputService();
    events = [];
    off = input.on((e) => events.push(e));
    el = document.createElement('div');
    document.body.appendChild(el);
    input.attach(el);
    input.setTouchLayout(
      () => BOUNDS,
      () => GATE_Y,
    );
  });

  afterEach(() => {
    off();
    input.detach();
    el.remove();
  });

  describe('keyboard', () => {
    it('memetakan 4 lajur dengan timestamp dari event.timeStamp', () => {
      input.setMode('permainan');
      ['KeyD', 'KeyF', 'KeyJ', 'KeyK'].forEach((code, i) =>
        window.dispatchEvent(keyEvent('keydown', code, 1000 + i)),
      );
      expect(events).toEqual([
        { type: 'lane-down', lane: 0, perfMs: 1000, source: 'keyboard' },
        { type: 'lane-down', lane: 1, perfMs: 1001, source: 'keyboard' },
        { type: 'lane-down', lane: 2, perfMs: 1002, source: 'keyboard' },
        { type: 'lane-down', lane: 3, perfMs: 1003, source: 'keyboard' },
      ]);
    });

    it('memetakan 5 lajur dan mencegah gulir Spasi', () => {
      input.setMode('permainan');
      input.setLaneCount(5);
      const space = keyEvent('keydown', 'Space', 10);
      window.dispatchEvent(space);
      window.dispatchEvent(keyEvent('keydown', 'KeyK', 11));
      expect(events.map((e) => (e.type === 'lane-down' ? e.lane : -1))).toEqual([2, 4]);
      expect(space.defaultPrevented).toBe(true);
    });

    it('mengabaikan pengulangan tombol', () => {
      input.setMode('permainan');
      window.dispatchEvent(keyEvent('keydown', 'KeyJ', 1));
      window.dispatchEvent(keyEvent('keydown', 'KeyJ', 2, true));
      window.dispatchEvent(keyEvent('keydown', 'KeyJ', 3, true));
      window.dispatchEvent(keyEvent('keyup', 'KeyJ', 4));
      expect(events.map((e) => e.type)).toEqual(['lane-down', 'lane-up']);
    });

    it('mode kidal dari setBindings membuat D memicu lajur terakhir', () => {
      input.setMode('permainan');
      input.setBindings({ ...DEFAULT_SETTINGS.controls, leftHanded: true });
      window.dispatchEvent(keyEvent('keydown', 'KeyD', 1));
      expect(events[0]).toMatchObject({ type: 'lane-down', lane: 3 });
    });

    it('pindah ke menu melepas lajur yang ditahan lalu memancarkan aksi menu', () => {
      input.setMode('permainan');
      window.dispatchEvent(keyEvent('keydown', 'KeyD', 1));
      input.setMode('menu');
      window.dispatchEvent(keyEvent('keydown', 'Escape', 2));
      expect(events[1]).toMatchObject({ type: 'lane-up', lane: 0, source: 'keyboard' });
      expect(events[2]).toEqual({
        type: 'action',
        action: 'kembali',
        perfMs: 2,
        source: 'keyboard',
      });
    });

    it('blur jendela melepas lajur yang ditahan', () => {
      input.setMode('permainan');
      window.dispatchEvent(keyEvent('keydown', 'KeyK', 1));
      window.dispatchEvent(new Event('blur'));
      expect(events[1]).toMatchObject({ type: 'lane-up', lane: 3 });
    });

    it('berhenti memancarkan setelah pendengar dilepas', () => {
      input.setMode('permainan');
      off();
      window.dispatchEvent(keyEvent('keydown', 'KeyD', 1));
      expect(events).toEqual([]);
    });

    it('captureNextKey mengembalikan code dan Escape mengembalikan null', async () => {
      const first = input.captureNextKey();
      window.dispatchEvent(keyEvent('keydown', 'KeyL', 1));
      await expect(first).resolves.toBe('KeyL');
      const second = input.captureNextKey();
      window.dispatchEvent(keyEvent('keydown', 'Escape', 2));
      await expect(second).resolves.toBeNull();
      expect(events).toEqual([]);
    });

    it('captureNextKey bekerja tanpa pendengar lain', async () => {
      off();
      const pending = input.captureNextKey();
      window.dispatchEvent(keyEvent('keydown', 'KeyZ', 1));
      await expect(pending).resolves.toBe('KeyZ');
    });
  });

  describe('sentuh', () => {
    it('memasang touch-action none dan memulihkannya saat detach', () => {
      expect(el.style.touchAction).toBe('none');
      input.detach();
      expect(el.style.touchAction).toBe('');
    });

    it('dua jari di dua lajur menghasilkan dua lane-down', () => {
      input.setMode('permainan');
      el.dispatchEvent(pointer('pointerdown', 1, 50, 600, 2000));
      el.dispatchEvent(pointer('pointerdown', 2, 250, 650, 2001));
      expect(events).toEqual([
        { type: 'lane-down', lane: 0, perfMs: 2000, source: 'sentuh' },
        { type: 'lane-down', lane: 2, perfMs: 2001, source: 'sentuh' },
      ]);
      el.dispatchEvent(pointer('pointerup', 1, 50, 600, 2100));
      el.dispatchEvent(pointer('pointerup', 2, 250, 650, 2101));
      expect(events.slice(2)).toEqual([
        { type: 'lane-up', lane: 0, perfMs: 2100, source: 'sentuh' },
        { type: 'lane-up', lane: 2, perfMs: 2101, source: 'sentuh' },
      ]);
    });

    it('jari bergeser keluar lajur menghasilkan lane-up', () => {
      input.setMode('permainan');
      el.dispatchEvent(pointer('pointerdown', 1, 350, 600, 1));
      el.dispatchEvent(pointer('pointermove', 1, 380, 610, 2));
      el.dispatchEvent(pointer('pointermove', 1, 450, 610, 3));
      el.dispatchEvent(pointer('pointerup', 1, 450, 610, 4));
      expect(events).toEqual([
        { type: 'lane-down', lane: 3, perfMs: 1, source: 'sentuh' },
        { type: 'lane-up', lane: 3, perfMs: 3, source: 'sentuh' },
      ]);
    });

    it('jari bergeser ke lajur lain menghasilkan lane-up lalu lane-down', () => {
      input.setMode('permainan');
      el.dispatchEvent(pointer('pointerdown', 1, 150, 600, 1));
      el.dispatchEvent(pointer('pointermove', 1, 210, 600, 2));
      expect(events).toEqual([
        { type: 'lane-down', lane: 1, perfMs: 1, source: 'sentuh' },
        { type: 'lane-up', lane: 1, perfMs: 2, source: 'sentuh' },
        { type: 'lane-down', lane: 2, perfMs: 2, source: 'sentuh' },
      ]);
    });

    it('pointercancel menghasilkan lane-up', () => {
      input.setMode('permainan');
      el.dispatchEvent(pointer('pointerdown', 7, 150, 600, 1));
      el.dispatchEvent(pointer('pointercancel', 7, 150, 600, 2));
      expect(events[1]).toEqual({ type: 'lane-up', lane: 1, perfMs: 2, source: 'sentuh' });
    });

    it('zona bawah mengabaikan sentuhan jauh di atas gerbang, zona penuh menerimanya', () => {
      input.setMode('permainan');
      el.dispatchEvent(pointer('pointerdown', 1, 50, 100, 1));
      expect(events).toEqual([]);
      el.dispatchEvent(pointer('pointerup', 1, 50, 100, 2));
      input.setBindings({ ...DEFAULT_SETTINGS.controls, touchZone: 'penuh' });
      el.dispatchEvent(pointer('pointerdown', 2, 50, 100, 3));
      expect(events).toEqual([{ type: 'lane-down', lane: 0, perfMs: 3, source: 'sentuh' }]);
    });

    it('mode kidal memetakan kolom paling kiri ke lajur terakhir', () => {
      input.setMode('permainan');
      input.setBindings({ ...DEFAULT_SETTINGS.controls, leftHanded: true });
      el.dispatchEvent(pointer('pointerdown', 1, 50, 600, 1));
      expect(events[0]).toMatchObject({ type: 'lane-down', lane: 3 });
    });

    it('dua jari di lajur yang sama hanya dilepas saat jari terakhir diangkat', () => {
      input.setMode('permainan');
      el.dispatchEvent(pointer('pointerdown', 1, 20, 600, 1));
      el.dispatchEvent(pointer('pointerdown', 2, 80, 600, 2));
      el.dispatchEvent(pointer('pointerup', 1, 20, 600, 3));
      el.dispatchEvent(pointer('pointerup', 2, 80, 600, 4));
      expect(events.map((e) => `${e.type}@${e.perfMs}`)).toEqual(['lane-down@1', 'lane-up@4']);
    });

    it('sentuhan diabaikan di mode menu', () => {
      el.dispatchEvent(pointer('pointerdown', 1, 50, 600, 1));
      expect(events).toEqual([]);
    });
  });
});

describe('pollGamepads', () => {
  it('membaca sumber gamepad dan memancarkan lajur', () => {
    const pad: GamepadLike = {
      index: 0,
      connected: true,
      timestamp: 0,
      buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: i === 4, value: i === 4 ? 1 : 0 })),
      axes: [0, 0],
    };
    const input = createInputServiceWith(() => [pad]);
    const events: InputEvent[] = [];
    input.on((e) => events.push(e));
    input.setMode('permainan');
    input.pollGamepads();
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ type: 'lane-down', lane: 1, source: 'gamepad' });
  });

  it('aman bila navigator tidak punya gamepad', () => {
    const input = createInputService();
    expect(() => input.pollGamepads()).not.toThrow();
  });
});
