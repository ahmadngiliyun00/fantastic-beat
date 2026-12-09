import type { PerspectiveCamera, Scene } from 'three';
import type { RenderFrame } from '../core/services';
import type { LaneBounds, QualityLevel, SessionEvent } from '../core/types';
import type { QualityPreset } from './quality';

/** Opsi tampilan yang bisa berubah tanpa membangun ulang scene. */
export interface VisualOptions {
  reducedMotion: boolean;
  flashes: boolean;
  colorblindGlyphs: boolean;
  leftHanded: boolean;
}

/** Denyut musik yang dibaca panggung dan karakter. */
export interface BeatPulse {
  beatPhase: number;
  barPhase: number;
  /** 0 sampai 1. */
  energy: number;
  /** true pada frame pertama setelah ketukan baru dimulai. */
  newBeat: boolean;
  /** true pada frame pertama setelah birama baru dimulai. */
  newBar: boolean;
}

export interface FrameContext {
  nowMs: number;
  /** Detik sejak frame sebelumnya, dibatasi supaya animasi tidak melompat setelah tab tersembunyi. */
  dt: number;
  /** null bila tidak ada FrameProvider atau provider mengembalikan null. */
  frame: RenderFrame | null;
  pulse: BeatPulse;
  /**
   * Meminta izin kilatan area besar. false bila Efek kilat mati, Kurangi gerakan aktif, atau
   * kilatan terakhir belum lewat 350 ms. Pemanggil wajib melewatkan kilatan bila false.
   */
  requestFlash(): boolean;
}

export interface BuildContext {
  quality: QualityLevel;
  preset: QualityPreset;
  visual: VisualOptions;
}

/** Scene yang sedang tampil: menu, loadout, atau permainan. */
export interface ActiveScene {
  readonly scene: Scene;
  readonly camera: PerspectiveCamera;
  resize(width: number, height: number): void;
  update(ctx: FrameContext): void;
  setVisual(visual: VisualOptions): void;
  onSessionEvent(e: SessionEvent, nowMs: number): void;
  setLanePressed(lane: number, pressed: boolean, nowMs: number): void;
  laneScreenBounds(): LaneBounds[];
  gateScreenY(): number;
  dispose(): void;
}
