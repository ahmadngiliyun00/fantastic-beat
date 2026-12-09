import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../core/settings';
import type { InputEvent, LaneCount } from '../core/types';
import { createKeyboardInput } from './keyboard';
import type { KeyLike } from './keyboard';
import type { ControlBindings, InputMode } from './mapping';

interface FakeKey extends KeyLike {
  prevented: boolean;
}

function key(code: string, timeStamp: number, extra: Partial<KeyLike> = {}): FakeKey {
  const event: FakeKey = {
    code,
    timeStamp,
    repeat: false,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    target: null,
    prevented: false,
    preventDefault() {
      event.prevented = true;
    },
    ...extra,
  };
  return event;
}

function setup(mode: InputMode = 'permainan', laneCount: LaneCount = 4) {
  const events: InputEvent[] = [];
  const state = {
    mode,
    laneCount,
    bindings: { ...DEFAULT_SETTINGS.controls } as ControlBindings,
  };
  const keyboard = createKeyboardInput({
    mode: () => state.mode,
    laneCount: () => state.laneCount,
    bindings: () => state.bindings,
    emit: (e) => events.push(e),
  });
  return { events, state, keyboard };
}

describe('keyboard saat bermain', () => {
  it('memancarkan lane-down dan lane-up dengan timestamp dari event.timeStamp', () => {
    const { events, keyboard } = setup();
    const down = key('KeyF', 1234.5);
    keyboard.handleKeyDown(down);
    keyboard.handleKeyUp(key('KeyF', 1300.25));
    expect(events).toEqual([
      { type: 'lane-down', lane: 1, perfMs: 1234.5, source: 'keyboard' },
      { type: 'lane-up', lane: 1, perfMs: 1300.25, source: 'keyboard' },
    ]);
    expect(down.prevented).toBe(true);
  });

  it('mengabaikan pengulangan tombol saat ditahan', () => {
    const { events, keyboard } = setup();
    keyboard.handleKeyDown(key('KeyD', 10));
    const repeat = key('KeyD', 40, { repeat: true });
    keyboard.handleKeyDown(repeat);
    keyboard.handleKeyDown(key('KeyD', 70, { repeat: true }));
    expect(events).toHaveLength(1);
    expect(repeat.prevented).toBe(true);
  });

  it('memetakan Spasi ke lajur tengah di mode 5 lajur', () => {
    const { events, keyboard } = setup('permainan', 5);
    keyboard.handleKeyDown(key('Space', 5));
    expect(events).toEqual([{ type: 'lane-down', lane: 2, perfMs: 5, source: 'keyboard' }]);
  });

  it('mode kidal mencerminkan lajur', () => {
    const { events, state, keyboard } = setup();
    state.bindings = { ...state.bindings, leftHanded: true };
    keyboard.handleKeyDown(key('KeyD', 1));
    expect(events[0]).toMatchObject({ type: 'lane-down', lane: 3 });
  });

  it('memancarkan skill dan jeda serta mencegah aksi bawaan', () => {
    const { events, keyboard } = setup();
    const enter = key('Enter', 1);
    keyboard.handleKeyDown(enter);
    keyboard.handleKeyDown(key('Escape', 2));
    expect(events).toEqual([
      { type: 'action', action: 'skill', perfMs: 1, source: 'keyboard' },
      { type: 'action', action: 'jeda', perfMs: 2, source: 'keyboard' },
    ]);
    expect(enter.prevented).toBe(true);
  });

  it('tidak mencegah tombol yang tidak terikat atau pintasan dengan Ctrl', () => {
    const { events, keyboard } = setup();
    const other = key('KeyA', 1);
    const shortcut = key('KeyD', 2, { ctrlKey: true });
    keyboard.handleKeyDown(other);
    keyboard.handleKeyDown(shortcut);
    expect(events).toEqual([]);
    expect(other.prevented).toBe(false);
    expect(shortcut.prevented).toBe(false);
  });

  it('lane-up memakai lajur saat ditekan walau bindings berubah', () => {
    const { events, state, keyboard } = setup();
    keyboard.handleKeyDown(key('KeyD', 1));
    state.bindings = { ...state.bindings, leftHanded: true };
    keyboard.handleKeyUp(key('KeyD', 2));
    expect(events[1]).toMatchObject({ type: 'lane-up', lane: 0 });
  });

  it('releaseAll melepas semua lajur yang ditahan', () => {
    const { events, keyboard } = setup();
    keyboard.handleKeyDown(key('KeyD', 1));
    keyboard.handleKeyDown(key('KeyK', 2));
    keyboard.releaseAll(99);
    keyboard.handleKeyUp(key('KeyD', 100));
    expect(events.slice(2)).toEqual([
      { type: 'lane-up', lane: 0, perfMs: 99, source: 'keyboard' },
      { type: 'lane-up', lane: 3, perfMs: 99, source: 'keyboard' },
    ]);
  });
});

describe('keyboard di menu', () => {
  it('memancarkan aksi navigasi', () => {
    const { events, keyboard } = setup('menu');
    for (const code of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Space']) {
      keyboard.handleKeyDown(key(code, 1));
    }
    keyboard.handleKeyDown(key('Escape', 1));
    keyboard.handleKeyDown(key('Backspace', 1));
    keyboard.handleKeyDown(key('KeyP', 1));
    keyboard.handleKeyDown(key('KeyD', 1));
    expect(events.map((e) => (e.type === 'action' ? e.action : e.type))).toEqual([
      'atas',
      'bawah',
      'kiri',
      'kanan',
      'pilih',
      'pilih',
      'kembali',
      'kembali',
      'jeda',
    ]);
  });

  it('membiarkan Backspace dan Spasi di isian teks, tetapi Escape tetap kembali', () => {
    const { events, keyboard } = setup('menu');
    const input = { tagName: 'INPUT' } as unknown as EventTarget;
    keyboard.handleKeyDown(key('Backspace', 1, { target: input }));
    keyboard.handleKeyDown(key('Space', 2, { target: input }));
    keyboard.handleKeyDown(key('Escape', 3, { target: input }));
    expect(events).toEqual([{ type: 'action', action: 'kembali', perfMs: 3, source: 'keyboard' }]);
  });
});

describe('captureNextKey', () => {
  it('mengembalikan code tombol berikutnya tanpa memancarkan event', async () => {
    const { events, keyboard } = setup('menu');
    const pending = keyboard.captureNextKey();
    expect(keyboard.isCapturing()).toBe(true);
    keyboard.handleKeyDown(key('KeyL', 1));
    await expect(pending).resolves.toBe('KeyL');
    expect(events).toEqual([]);
    expect(keyboard.isCapturing()).toBe(false);
  });

  it('Escape membatalkan dengan null', async () => {
    const { events, keyboard } = setup('permainan');
    const pending = keyboard.captureNextKey();
    keyboard.handleKeyDown(key('Escape', 1));
    await expect(pending).resolves.toBeNull();
    expect(events).toEqual([]);
  });

  it('panggilan baru membatalkan penangkapan lama', async () => {
    const { keyboard } = setup('menu');
    const first = keyboard.captureNextKey();
    const second = keyboard.captureNextKey();
    keyboard.handleKeyDown(key('KeyQ', 1));
    await expect(first).resolves.toBeNull();
    await expect(second).resolves.toBe('KeyQ');
  });
});
