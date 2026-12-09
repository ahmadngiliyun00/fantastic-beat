import type { InputService } from '../core/services';
import { DEFAULT_SETTINGS } from '../core/settings';
import type { InputEvent, LaneCount } from '../core/types';
import { createGamepadInput, navigatorGamepads } from './gamepad';
import type { GamepadSource } from './gamepad';
import { createKeyboardInput } from './keyboard';
import type { ControlBindings, InputContext, InputMode } from './mapping';
import { createTouchInput } from './touch';

export {
  assignKey,
  findKeyConflict,
  findKeyConflicts,
  listKeyConflicts,
  mirrorLane,
  laneAtPoint,
  TOUCH_ZONE_MARGIN_PX,
} from './mapping';
export type { KeyGroup, KeySlot, ControlBindings, InputMode } from './mapping';

function cloneBindings(b: ControlBindings): ControlBindings {
  return {
    ...b,
    lanes4: [...b.lanes4],
    lanes5: [...b.lanes5],
    skill: [...b.skill],
    jeda: [...b.jeda],
    gamepadLanes4: [...b.gamepadLanes4],
    gamepadLanes5: [...b.gamepadLanes5],
  };
}

/** Sama dengan createInputService, dengan sumber gamepad yang bisa diganti untuk tes. */
export function createInputServiceWith(gamepads: GamepadSource): InputService {
  let mode: InputMode = 'menu';
  let laneCount: LaneCount = DEFAULT_SETTINGS.gameplay.laneCount;
  let bindings = cloneBindings(DEFAULT_SETTINGS.controls);
  const listeners = new Set<(e: InputEvent) => void>();

  const ctx: InputContext = {
    mode: () => mode,
    laneCount: () => laneCount,
    bindings: () => bindings,
    emit(event) {
      for (const listener of [...listeners]) listener(event);
    },
  };

  const keyboard = createKeyboardInput(ctx);
  const touch = createTouchInput(ctx);
  const gamepad = createGamepadInput(ctx, gamepads);

  // Keyboard didengar di window hanya selama ada pendengar atau penangkapan tombol, supaya
  // layanan yang tidak dipakai tidak meninggalkan listener global.
  let windowTarget: Window | null = null;
  const onKeyDown = (e: KeyboardEvent): void => keyboard.handleKeyDown(e);
  const onKeyUp = (e: KeyboardEvent): void => keyboard.handleKeyUp(e);
  // Keyup tidak datang bila fokus pindah ke jendela lain saat tombol ditahan, jadi lajur dilepas di sini.
  const onBlur = (): void => releaseAll();

  function syncWindowListeners(): void {
    const wanted = listeners.size > 0 || keyboard.isCapturing();
    if (wanted && !windowTarget && typeof window !== 'undefined') {
      windowTarget = window;
      windowTarget.addEventListener('keydown', onKeyDown);
      windowTarget.addEventListener('keyup', onKeyUp);
      windowTarget.addEventListener('blur', onBlur);
    } else if (!wanted && windowTarget) {
      windowTarget.removeEventListener('keydown', onKeyDown);
      windowTarget.removeEventListener('keyup', onKeyUp);
      windowTarget.removeEventListener('blur', onBlur);
      windowTarget = null;
    }
  }

  function releaseAll(): void {
    const perfMs = performance.now();
    keyboard.releaseAll(perfMs);
    touch.releaseAll(perfMs);
    gamepad.releaseAll(perfMs);
  }

  return {
    attach(target) {
      touch.attach(target);
    },
    detach() {
      touch.detach(performance.now());
    },
    setMode(next) {
      if (next === mode) return;
      releaseAll();
      mode = next;
    },
    setLaneCount(n) {
      if (n === laneCount) return;
      releaseAll();
      laneCount = n;
    },
    setBindings(b) {
      // Lajur yang sedang ditahan dilepas karena pemetaannya bisa berubah.
      releaseAll();
      bindings = cloneBindings(b);
    },
    setTouchLayout(getBounds, getGateY) {
      touch.setLayout(getBounds, getGateY);
    },
    on(listener) {
      listeners.add(listener);
      syncWindowListeners();
      return () => {
        listeners.delete(listener);
        syncWindowListeners();
      };
    },
    captureNextKey() {
      const result = keyboard.captureNextKey();
      syncWindowListeners();
      return result.finally(syncWindowListeners);
    },
    pollGamepads() {
      gamepad.poll(performance.now());
    },
  };
}

export function createInputService(): InputService {
  return createInputServiceWith(navigatorGamepads);
}
