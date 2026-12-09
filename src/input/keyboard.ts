import { gameKeyAction, keyToLane, menuKeyAction } from './mapping';
import type { InputContext } from './mapping';

/** Bagian KeyboardEvent yang dipakai, supaya handler bisa diuji dengan objek biasa. */
export type KeyLike = Pick<
  KeyboardEvent,
  'code' | 'repeat' | 'timeStamp' | 'ctrlKey' | 'metaKey' | 'altKey' | 'target' | 'preventDefault'
>;

export interface KeyboardInput {
  handleKeyDown(event: KeyLike): void;
  handleKeyUp(event: KeyLike): void;
  /** Melepas semua lajur yang masih ditahan, misalnya saat mode berganti atau jendela kehilangan fokus. */
  releaseAll(perfMs: number): void;
  /** Menunggu satu tombol. Escape menghasilkan null; panggilan baru membatalkan yang lama. */
  captureNextKey(): Promise<string | null>;
  isCapturing(): boolean;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (typeof target !== 'object' || target === null) return false;
  const el = target as { tagName?: unknown; isContentEditable?: unknown };
  if (el.isContentEditable === true) return true;
  return el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT';
}

export function createKeyboardInput(ctx: InputContext): KeyboardInput {
  // Lajur dicatat saat ditekan supaya lane-up tetap tepat walau bindings berubah di tengah tahanan.
  const held = new Map<string, number>();
  let pendingCapture: ((code: string | null) => void) | null = null;

  function handleGameKeyDown(event: KeyLike): void {
    if (held.has(event.code)) {
      event.preventDefault();
      return;
    }
    const bindings = ctx.bindings();
    const lane = keyToLane(event.code, bindings, ctx.laneCount());
    if (lane !== null) {
      event.preventDefault();
      held.set(event.code, lane);
      ctx.emit({ type: 'lane-down', lane, perfMs: event.timeStamp, source: 'keyboard' });
      return;
    }
    const action = gameKeyAction(event.code, bindings);
    if (action) {
      event.preventDefault();
      ctx.emit({ type: 'action', action, perfMs: event.timeStamp, source: 'keyboard' });
    }
  }

  function handleMenuKeyDown(event: KeyLike): void {
    // Backspace dan Spasi di isian nama milik isian itu; hanya Escape yang tetap berarti kembali.
    if (event.code !== 'Escape' && isEditableTarget(event.target)) return;
    const action = menuKeyAction(event.code, ctx.bindings());
    if (action) ctx.emit({ type: 'action', action, perfMs: event.timeStamp, source: 'keyboard' });
  }

  return {
    handleKeyDown(event) {
      if (event.repeat) {
        // Pengulangan tombol lajur tetap ditahan agar halaman tidak menggulir saat Spasi ditahan.
        if (held.has(event.code)) event.preventDefault();
        return;
      }
      if (pendingCapture) {
        event.preventDefault();
        const resolve = pendingCapture;
        pendingCapture = null;
        resolve(event.code === 'Escape' ? null : event.code);
        return;
      }
      // Pintasan browser dan sistem (Ctrl, Cmd, Alt) dibiarkan lewat.
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (ctx.mode() === 'permainan') handleGameKeyDown(event);
      else handleMenuKeyDown(event);
    },
    handleKeyUp(event) {
      const lane = held.get(event.code);
      if (lane === undefined) return;
      held.delete(event.code);
      event.preventDefault();
      ctx.emit({ type: 'lane-up', lane, perfMs: event.timeStamp, source: 'keyboard' });
    },
    releaseAll(perfMs) {
      const lanes = [...held.values()];
      held.clear();
      for (const lane of lanes) ctx.emit({ type: 'lane-up', lane, perfMs, source: 'keyboard' });
    },
    captureNextKey() {
      pendingCapture?.(null);
      return new Promise((resolve) => {
        pendingCapture = resolve;
      });
    },
    isCapturing() {
      return pendingCapture !== null;
    },
  };
}
