import type { InputAction } from '../core/types';
import {
  BUTTON_PRESS_THRESHOLD,
  STICK_PRESS_THRESHOLD,
  STICK_RELEASE_THRESHOLD,
  buttonToLane,
  gameButtonAction,
  menuButtonAction,
} from './mapping';
import type { InputContext } from './mapping';

/** Bagian Gamepad yang dibaca, supaya poller bisa diuji dengan objek biasa. */
export interface GamepadLike {
  readonly index: number;
  readonly connected: boolean;
  readonly timestamp: number;
  readonly buttons: ReadonlyArray<{ readonly pressed: boolean; readonly value: number }>;
  readonly axes: ReadonlyArray<number>;
}

export type GamepadSource = () => ReadonlyArray<GamepadLike | null>;

export interface GamepadInput {
  /** Membaca semua gamepad dan memancarkan event hanya pada tepi tekan dan lepas. */
  poll(nowMs: number): void;
  releaseAll(perfMs: number): void;
}

/** Arah stik kiri berurutan atas, bawah, kiri, kanan. */
const STICK_ACTIONS: readonly InputAction[] = ['atas', 'bawah', 'kiri', 'kanan'];

/** Batas umur timestamp gamepad yang masih dipercaya, ms. */
const MAX_TIMESTAMP_AGE_MS = 100;

interface PadState {
  buttons: boolean[];
  stick: boolean[];
}

/** Sumber default dari navigator. Bisa melempar di konteks tanpa izin gamepad, jadi dibungkus. */
export function navigatorGamepads(): ReadonlyArray<GamepadLike | null> {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return [];
  try {
    return navigator.getGamepads();
  } catch {
    return [];
  }
}

function isPressed(button: { pressed: boolean; value: number }): boolean {
  return button.pressed || button.value >= BUTTON_PRESS_THRESHOLD;
}

function stickState(axes: ReadonlyArray<number>, previous: readonly boolean[]): boolean[] {
  const x = axes[0] ?? 0;
  const y = axes[1] ?? 0;
  const values = [-y, y, -x, x];
  return values.map((v, i) =>
    previous[i] ? v > STICK_RELEASE_THRESHOLD : v > STICK_PRESS_THRESHOLD,
  );
}

/**
 * Gamepad.timestamp sedomain dengan performance.now() dan lebih dekat ke saat tombol ditekan
 * daripada waktu frame. Nilai yang tidak masuk akal (0, di masa depan, atau terlalu lama) diganti waktu poll.
 */
function eventTime(pad: GamepadLike, nowMs: number): number {
  const age = nowMs - pad.timestamp;
  return pad.timestamp > 0 && age >= 0 && age <= MAX_TIMESTAMP_AGE_MS ? pad.timestamp : nowMs;
}

export function createGamepadInput(ctx: InputContext, source: GamepadSource): GamepadInput {
  const pads = new Map<number, PadState>();
  // Lajur dicatat per pad dan tombol saat ditekan supaya lane-up tepat walau bindings berubah.
  const held = new Map<string, { pad: number; lane: number }>();

  function emitAction(action: InputAction, perfMs: number): void {
    ctx.emit({ type: 'action', action, perfMs, source: 'gamepad' });
  }

  function buttonDown(pad: number, button: number, perfMs: number): void {
    if (ctx.mode() === 'menu') {
      const action = menuButtonAction(button);
      if (action) emitAction(action, perfMs);
      return;
    }
    const bindings = ctx.bindings();
    const lane = buttonToLane(button, bindings, ctx.laneCount());
    if (lane !== null) {
      held.set(`${pad}:${button}`, { pad, lane });
      ctx.emit({ type: 'lane-down', lane, perfMs, source: 'gamepad' });
      return;
    }
    const action = gameButtonAction(button, bindings);
    if (action) emitAction(action, perfMs);
  }

  function buttonUp(pad: number, button: number, perfMs: number): void {
    const key = `${pad}:${button}`;
    const entry = held.get(key);
    if (!entry) return;
    held.delete(key);
    ctx.emit({ type: 'lane-up', lane: entry.lane, perfMs, source: 'gamepad' });
  }

  function releasePad(pad: number, perfMs: number): void {
    for (const [key, entry] of [...held]) {
      if (entry.pad !== pad) continue;
      held.delete(key);
      ctx.emit({ type: 'lane-up', lane: entry.lane, perfMs, source: 'gamepad' });
    }
  }

  return {
    poll(nowMs) {
      const seen = new Set<number>();
      for (const pad of source()) {
        if (!pad || !pad.connected) continue;
        seen.add(pad.index);
        const perfMs = eventTime(pad, nowMs);
        const previous = pads.get(pad.index) ?? { buttons: [], stick: [] };
        const buttons = pad.buttons.map(isPressed);
        buttons.forEach((down, i) => {
          const wasDown = previous.buttons[i] ?? false;
          if (down && !wasDown) buttonDown(pad.index, i, perfMs);
          else if (!down && wasDown) buttonUp(pad.index, i, perfMs);
        });
        const stick = stickState(pad.axes, previous.stick);
        if (ctx.mode() === 'menu') {
          stick.forEach((down, i) => {
            const action = STICK_ACTIONS[i];
            if (down && !previous.stick[i] && action) emitAction(action, perfMs);
          });
        }
        pads.set(pad.index, { buttons, stick });
      }
      for (const index of [...pads.keys()]) {
        if (seen.has(index)) continue;
        pads.delete(index);
        releasePad(index, nowMs);
      }
    },
    releaseAll(perfMs) {
      const lanes = [...held.values()].map((entry) => entry.lane);
      held.clear();
      for (const lane of lanes) ctx.emit({ type: 'lane-up', lane, perfMs, source: 'gamepad' });
    },
  };
}
