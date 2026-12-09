// Bahan bersama tes renderer. Tidak diimpor kode aplikasi, jadi tidak ikut bundel.
import type { RenderFrame } from '../core/services';
import type { Chart, ChartNote, LaneCount, NoteStatus, SessionState } from '../core/types';
import type { BeatPulse, FrameContext, VisualOptions } from './context';

export const VISUAL_DEFAULT: VisualOptions = {
  reducedMotion: false,
  flashes: true,
  colorblindGlyphs: false,
  leftHanded: false,
};

export function chartOf(laneCount: LaneCount, notes: Array<Omit<ChartNote, 'id'>>): Chart {
  const beats = Array.from({ length: 40 }, (_, i) => i * 0.5);
  return {
    meta: {
      songId: 'uji',
      title: 'Uji',
      artist: 'Uji',
      durationSec: 20,
      difficulty: 'sedang',
      laneCount,
      origin: 'komposisi',
      seed: 1,
    },
    notes: notes.map((n, id) => ({ ...n, id })),
    sections: [],
    beats,
    downbeats: beats.filter((_, i) => i % 4 === 0),
    energy: beats.map(() => 0.5),
  };
}

export function sessionStub(laneCount: LaneCount): SessionState {
  return {
    score: 0,
    combo: 0,
    maxCombo: 0,
    multiplier: 1,
    multiplierProgress: 0,
    energy: 0,
    life: 100,
    counts: { sempurna: 0, bagus: 0, oke: 0, meleset: 0 },
    accuracy: 1,
    skillActive: null,
    skillActiveUntil: null,
    shieldCharges: 0,
    failed: false,
    finished: false,
    judgedCount: 0,
    totalNotes: 0,
    lanesHeld: new Array<boolean>(laneCount).fill(false),
    t: 0,
  };
}

export function frameAt(
  songTime: number,
  laneCount: LaneCount,
  statuses: NoteStatus[] = [],
): RenderFrame {
  return {
    songTime,
    session: sessionStub(laneCount),
    noteStatus: (i) => statuses[i] ?? 'menunggu',
    beatPhase: 0,
    barPhase: 0,
    musicEnergy: 0.5,
  };
}

export function ctxOf(
  frame: RenderFrame | null,
  pulse: Partial<BeatPulse> = {},
  requestFlash: () => boolean = () => true,
  dt = 1 / 60,
): FrameContext {
  return {
    nowMs: 0,
    dt,
    frame,
    pulse: { beatPhase: 0, barPhase: 0, energy: 0.5, newBeat: false, newBar: false, ...pulse },
    requestFlash,
  };
}
