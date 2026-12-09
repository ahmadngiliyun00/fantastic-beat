import type { LaneBounds } from '../core/types';
import { laneAtPoint } from './mapping';
import type { InputContext } from './mapping';

export interface TouchInput {
  attach(target: HTMLElement): void;
  detach(perfMs: number): void;
  setLayout(getBounds: () => LaneBounds[], getGateY: () => number): void;
  /** Melepas semua jari yang dilacak; jari itu diabaikan sampai diangkat lalu menyentuh lagi. */
  releaseAll(perfMs: number): void;
}

const POINTER_EVENTS = [
  'pointerdown',
  'pointermove',
  'pointerup',
  'pointercancel',
  'lostpointercapture',
] as const;

export function createTouchInput(ctx: InputContext): TouchInput {
  let element: HTMLElement | null = null;
  let previousTouchAction = '';
  let getBounds: () => LaneBounds[] = () => [];
  let getGateY: () => number = () => 0;
  /** Lajur tiap pointerId; null berarti jari ada di luar zona lajur. */
  const pointers = new Map<number, number | null>();
  // Dua jari di lajur yang sama dihitung satu tekanan, supaya lajur baru dilepas saat jari terakhir diangkat.
  const laneHolds = new Map<number, number>();

  function press(lane: number, perfMs: number): void {
    const count = laneHolds.get(lane) ?? 0;
    laneHolds.set(lane, count + 1);
    if (count === 0) ctx.emit({ type: 'lane-down', lane, perfMs, source: 'sentuh' });
  }

  function release(lane: number, perfMs: number): void {
    const count = laneHolds.get(lane) ?? 0;
    if (count <= 0) return;
    if (count === 1) {
      laneHolds.delete(lane);
      ctx.emit({ type: 'lane-up', lane, perfMs, source: 'sentuh' });
    } else {
      laneHolds.set(lane, count - 1);
    }
  }

  function locate(event: PointerEvent): number | null {
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    return laneAtPoint(
      event.clientX - rect.left,
      event.clientY - rect.top,
      getBounds(),
      getGateY(),
      ctx.bindings().touchZone,
      ctx.bindings().leftHanded,
    );
  }

  function onDown(event: PointerEvent): void {
    if (ctx.mode() !== 'permainan') return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault();
    // pointerdown ganda tanpa pointerup di antaranya tidak boleh meninggalkan lajur tertahan.
    onEnd(event);
    // Tangkapan pointer menjaga pointermove tetap datang walau jari keluar dari elemen.
    try {
      element?.setPointerCapture?.(event.pointerId);
    } catch {
      // Beberapa browser menolak tangkapan untuk pointer yang sudah tidak aktif; pelacakan tetap jalan.
    }
    const lane = locate(event);
    pointers.set(event.pointerId, lane);
    if (lane !== null) press(lane, event.timeStamp);
  }

  function onMove(event: PointerEvent): void {
    if (!pointers.has(event.pointerId)) return;
    const previous = pointers.get(event.pointerId) ?? null;
    const lane = locate(event);
    if (lane === previous) return;
    pointers.set(event.pointerId, lane);
    if (previous !== null) release(previous, event.timeStamp);
    if (lane !== null) press(lane, event.timeStamp);
  }

  function onEnd(event: PointerEvent): void {
    if (!pointers.has(event.pointerId)) return;
    const previous = pointers.get(event.pointerId) ?? null;
    pointers.delete(event.pointerId);
    if (previous !== null) release(previous, event.timeStamp);
  }

  function handleEvent(event: Event): void {
    const pointer = event as PointerEvent;
    switch (event.type) {
      case 'pointerdown':
        onDown(pointer);
        break;
      case 'pointermove':
        onMove(pointer);
        break;
      default:
        onEnd(pointer);
    }
  }

  function releaseAll(perfMs: number): void {
    pointers.clear();
    const lanes = [...laneHolds.keys()];
    laneHolds.clear();
    for (const lane of lanes) ctx.emit({ type: 'lane-up', lane, perfMs, source: 'sentuh' });
  }

  function detach(perfMs: number): void {
    if (!element) return;
    for (const type of POINTER_EVENTS) element.removeEventListener(type, handleEvent);
    element.style.touchAction = previousTouchAction;
    element = null;
    releaseAll(perfMs);
  }

  return {
    attach(target) {
      if (element) detach(performance.now());
      element = target;
      previousTouchAction = target.style.touchAction;
      // Tanpa touch-action none, browser memakai geseran jari untuk menggulir atau memperbesar.
      target.style.touchAction = 'none';
      for (const type of POINTER_EVENTS) target.addEventListener(type, handleEvent);
    },
    detach,
    setLayout(bounds, gateY) {
      getBounds = bounds;
      getGateY = gateY;
    },
    releaseAll,
  };
}
