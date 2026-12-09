import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../core/settings';
import type { InputEvent, LaneCount } from '../core/types';
import { createGamepadInput } from './gamepad';
import type { GamepadLike } from './gamepad';
import type { ControlBindings, InputMode } from './mapping';

class FakePad implements GamepadLike {
  connected = true;
  timestamp = 0;
  buttons = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 }));
  axes = [0, 0, 0, 0];
  constructor(readonly index = 0) {}

  set(button: number, pressed: boolean, value = pressed ? 1 : 0): void {
    this.buttons[button] = { pressed, value };
  }
}

function setup(mode: InputMode = 'permainan', laneCount: LaneCount = 4) {
  const events: InputEvent[] = [];
  const pads: Array<FakePad | null> = [new FakePad(0)];
  const state = {
    mode,
    laneCount,
    bindings: { ...DEFAULT_SETTINGS.controls } as ControlBindings,
  };
  const gamepad = createGamepadInput(
    {
      mode: () => state.mode,
      laneCount: () => state.laneCount,
      bindings: () => state.bindings,
      emit: (e) => events.push(e),
    },
    () => pads,
  );
  const pad = pads[0] as FakePad;
  return { events, pads, pad, state, gamepad };
}

describe('gamepad saat bermain', () => {
  it('memancarkan event hanya pada tepi tekan dan lepas', () => {
    const { events, pad, gamepad } = setup();
    pad.set(6, true);
    gamepad.poll(100);
    gamepad.poll(116);
    gamepad.poll(132);
    pad.set(6, false);
    gamepad.poll(148);
    expect(events).toEqual([
      { type: 'lane-down', lane: 0, perfMs: 100, source: 'gamepad' },
      { type: 'lane-up', lane: 0, perfMs: 148, source: 'gamepad' },
    ]);
  });

  it('memakai Gamepad.timestamp bila masuk akal', () => {
    const { events, pad, gamepad } = setup();
    pad.set(4, true);
    pad.timestamp = 95;
    gamepad.poll(100);
    expect(events[0]).toMatchObject({ lane: 1, perfMs: 95 });
  });

  it('memetakan 5 lajur dan tombol analog sebagai tekan', () => {
    const { events, pad, gamepad } = setup('permainan', 5);
    pad.set(0, true);
    pad.set(7, false, 0.8);
    gamepad.poll(1);
    expect(events.map((e) => (e.type === 'lane-down' ? e.lane : -1))).toEqual([2, 4]);
  });

  it('mode kidal mencerminkan lajur gamepad', () => {
    const { events, pad, state, gamepad } = setup();
    state.bindings = { ...state.bindings, leftHanded: true };
    pad.set(6, true);
    gamepad.poll(1);
    expect(events[0]).toMatchObject({ type: 'lane-down', lane: 3 });
  });

  it('memancarkan skill dan jeda', () => {
    const { events, pad, gamepad } = setup();
    pad.set(3, true);
    pad.set(9, true);
    gamepad.poll(1);
    expect(events).toEqual([
      { type: 'action', action: 'skill', perfMs: 1, source: 'gamepad' },
      { type: 'action', action: 'jeda', perfMs: 1, source: 'gamepad' },
    ]);
  });

  it('gamepad yang terputus melepas lajurnya', () => {
    const { events, pads, pad, gamepad } = setup();
    pad.set(5, true);
    gamepad.poll(1);
    pads[0] = null;
    gamepad.poll(2);
    expect(events[1]).toEqual({ type: 'lane-up', lane: 2, perfMs: 2, source: 'gamepad' });
  });

  it('releaseAll melepas lajur dan tombol yang masih ditahan tidak menekan ulang', () => {
    const { events, pad, gamepad } = setup();
    pad.set(7, true);
    gamepad.poll(1);
    gamepad.releaseAll(5);
    gamepad.poll(6);
    pad.set(7, false);
    gamepad.poll(7);
    expect(events).toEqual([
      { type: 'lane-down', lane: 3, perfMs: 1, source: 'gamepad' },
      { type: 'lane-up', lane: 3, perfMs: 5, source: 'gamepad' },
    ]);
  });
});

describe('gamepad di menu', () => {
  it('memetakan D-pad, A, B, dan Start', () => {
    const { events, pad, gamepad } = setup('menu');
    for (const b of [12, 13, 14, 15, 0, 1, 9]) {
      pad.set(b, true);
      gamepad.poll(1);
      pad.set(b, false);
      gamepad.poll(2);
    }
    expect(events.map((e) => (e.type === 'action' ? e.action : e.type))).toEqual([
      'atas',
      'bawah',
      'kiri',
      'kanan',
      'pilih',
      'kembali',
      'jeda',
    ]);
  });

  it('stik kiri memancarkan arah sekali dengan histeresis', () => {
    const { events, pad, gamepad } = setup('menu');
    pad.axes = [0, 0.7, 0, 0];
    gamepad.poll(1);
    pad.axes = [0, 0.5, 0, 0];
    gamepad.poll(2);
    pad.axes = [0, 0.7, 0, 0];
    gamepad.poll(3);
    pad.axes = [0, 0.1, 0, 0];
    gamepad.poll(4);
    pad.axes = [-0.9, 0, 0, 0];
    gamepad.poll(5);
    expect(events).toEqual([
      { type: 'action', action: 'bawah', perfMs: 1, source: 'gamepad' },
      { type: 'action', action: 'kiri', perfMs: 5, source: 'gamepad' },
    ]);
  });

  it('tombol lajur tidak memancarkan lajur di menu', () => {
    const { events, pad, gamepad } = setup('menu');
    pad.set(6, true);
    gamepad.poll(1);
    expect(events).toEqual([]);
  });
});
