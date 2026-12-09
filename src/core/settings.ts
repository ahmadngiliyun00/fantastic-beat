// Kontrak bersama Fantastic Beat. Harus sama dengan docs/04-ARSITEKTUR.md Lampiran A.
import { DIFFICULTIES } from './types';
import type { LaneCount, Difficulty, Tolerance, QualityLevel } from './types';

export interface Bindings {
  /** KeyboardEvent.code per lajur. */
  lanes4: string[];
  lanes5: string[];
  skill: string[];
  jeda: string[];
  /** Indeks tombol Gamepad API (pemetaan standar) per lajur. */
  gamepadLanes4: number[];
  gamepadLanes5: number[];
  gamepadSkill: number;
  gamepadJeda: number;
}

export interface Settings {
  version: 1;
  gameplay: {
    /** 1 sampai 4, default 2. */
    noteSpeed: number;
    tolerance: Tolerance;
    noFail: boolean;
    laneCount: LaneCount;
    difficulty: Difficulty;
    showEarlyLate: boolean;
    haptics: boolean;
    autoPause: boolean;
    hitSounds: boolean;
  };
  controls: Bindings & { leftHanded: boolean; touchZone: 'bawah' | 'penuh' };
  audio: {
    /** 0 sampai 1. */
    music: number;
    sfx: number;
    /** Positif berarti audio terdengar lebih lambat dari yang dihitung. */
    audioOffsetMs: number;
    visualOffsetMs: number;
  };
  graphics: {
    quality: QualityLevel | 'otomatis';
    fpsCap: 30 | 60 | 0;
    flashes: boolean;
    reducedMotion: 'sistem' | 'ya' | 'tidak';
    showFps: boolean;
  };
  display: { colorblindGlyphs: boolean; hudScale: number };
  spotify: {
    clientIdOverride: string;
    preferredPlayer: 'otomatis' | 'browser' | 'connect';
    adaptiveSync: boolean;
  };
}

export const DEFAULT_SETTINGS: Settings = {
  version: 1,
  gameplay: {
    noteSpeed: 2,
    tolerance: 'normal',
    noFail: false,
    laneCount: 4,
    difficulty: 'mudah',
    showEarlyLate: true,
    haptics: true,
    autoPause: true,
    hitSounds: false,
  },
  controls: {
    lanes4: ['KeyD', 'KeyF', 'KeyJ', 'KeyK'],
    lanes5: ['KeyD', 'KeyF', 'Space', 'KeyJ', 'KeyK'],
    skill: ['Enter', 'ShiftRight'],
    jeda: ['Escape', 'KeyP'],
    gamepadLanes4: [6, 4, 5, 7],
    gamepadLanes5: [6, 4, 0, 5, 7],
    gamepadSkill: 3,
    gamepadJeda: 9,
    leftHanded: false,
    touchZone: 'bawah',
  },
  audio: { music: 0.9, sfx: 0.6, audioOffsetMs: 0, visualOffsetMs: 0 },
  graphics: {
    quality: 'otomatis',
    fpsCap: 60,
    flashes: true,
    reducedMotion: 'sistem',
    showFps: false,
  },
  display: { colorblindGlyphs: false, hudScale: 1 },
  spotify: { clientIdOverride: '', preferredPlayer: 'otomatis', adaptiveSync: true },
};

const TOLERANCES: readonly Tolerance[] = ['ketat', 'normal', 'santai'];
const QUALITIES: readonly Settings['graphics']['quality'][] = [
  'rendah',
  'sedang',
  'tinggi',
  'otomatis',
];
const FPS_CAPS: readonly Settings['graphics']['fpsCap'][] = [30, 60, 0];
const REDUCED: readonly Settings['graphics']['reducedMotion'][] = ['sistem', 'ya', 'tidak'];
const PLAYERS: readonly Settings['spotify']['preferredPlayer'][] = [
  'otomatis',
  'browser',
  'connect',
];
const TOUCH_ZONES: readonly Settings['controls']['touchZone'][] = ['bawah', 'penuh'];
const LANE_COUNTS: readonly LaneCount[] = [4, 5];

type Raw = Record<string, unknown>;

function isObj(value: unknown): value is Raw {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function obj(value: unknown): Raw {
  return isObj(value) ? value : {};
}

function pick<T>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function num(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function int(value: unknown, min: number, max: number, fallback: number): number {
  return Math.round(num(value, min, max, fallback));
}

/** Daftar KeyboardEvent.code dengan panjang tetap dan tanpa duplikat. */
function codes(value: unknown, length: number, fallback: readonly string[]): string[] {
  const valid =
    Array.isArray(value) &&
    value.length === length &&
    value.every((c) => typeof c === 'string' && c.length > 0 && c.length <= 32) &&
    new Set(value).size === value.length;
  return valid ? [...(value as string[])] : [...fallback];
}

/** Daftar tombol cadangan (skill, jeda): 1 sampai 4 kode. */
function keyList(value: unknown, fallback: readonly string[]): string[] {
  const valid =
    Array.isArray(value) &&
    value.length >= 1 &&
    value.length <= 4 &&
    value.every((c) => typeof c === 'string' && c.length > 0 && c.length <= 32);
  return valid ? [...(value as string[])] : [...fallback];
}

function buttons(value: unknown, length: number, fallback: readonly number[]): number[] {
  const valid =
    Array.isArray(value) &&
    value.length === length &&
    value.every((b) => Number.isInteger(b) && b >= 0 && b <= 31) &&
    new Set(value).size === value.length;
  return valid ? [...(value as number[])] : [...fallback];
}

function clientId(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value
    .trim()
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(0, 64);
}

/** Menerima data mentah dari localStorage atau impor; mengembalikan Settings valid lengkap. */
export function migrateSettings(raw: unknown): Settings {
  const d = DEFAULT_SETTINGS;
  const r = isObj(raw) && (raw.version === 1 || raw.version === undefined) ? raw : {};
  const g = obj(r.gameplay);
  const c = obj(r.controls);
  const a = obj(r.audio);
  const gr = obj(r.graphics);
  const ds = obj(r.display);
  const sp = obj(r.spotify);

  return {
    version: 1,
    gameplay: {
      noteSpeed: Math.round(num(g.noteSpeed, 1, 4, d.gameplay.noteSpeed) * 10) / 10,
      tolerance: pick(g.tolerance, TOLERANCES, d.gameplay.tolerance),
      noFail: bool(g.noFail, d.gameplay.noFail),
      laneCount: pick(g.laneCount, LANE_COUNTS, d.gameplay.laneCount),
      difficulty: pick<Difficulty>(g.difficulty, DIFFICULTIES, d.gameplay.difficulty),
      showEarlyLate: bool(g.showEarlyLate, d.gameplay.showEarlyLate),
      haptics: bool(g.haptics, d.gameplay.haptics),
      autoPause: bool(g.autoPause, d.gameplay.autoPause),
      hitSounds: bool(g.hitSounds, d.gameplay.hitSounds),
    },
    controls: {
      lanes4: codes(c.lanes4, 4, d.controls.lanes4),
      lanes5: codes(c.lanes5, 5, d.controls.lanes5),
      skill: keyList(c.skill, d.controls.skill),
      jeda: keyList(c.jeda, d.controls.jeda),
      gamepadLanes4: buttons(c.gamepadLanes4, 4, d.controls.gamepadLanes4),
      gamepadLanes5: buttons(c.gamepadLanes5, 5, d.controls.gamepadLanes5),
      gamepadSkill: int(c.gamepadSkill, 0, 31, d.controls.gamepadSkill),
      gamepadJeda: int(c.gamepadJeda, 0, 31, d.controls.gamepadJeda),
      leftHanded: bool(c.leftHanded, d.controls.leftHanded),
      touchZone: pick(c.touchZone, TOUCH_ZONES, d.controls.touchZone),
    },
    audio: {
      music: num(a.music, 0, 1, d.audio.music),
      sfx: num(a.sfx, 0, 1, d.audio.sfx),
      audioOffsetMs: int(a.audioOffsetMs, -300, 300, d.audio.audioOffsetMs),
      visualOffsetMs: int(a.visualOffsetMs, -300, 300, d.audio.visualOffsetMs),
    },
    graphics: {
      quality: pick(gr.quality, QUALITIES, d.graphics.quality),
      fpsCap: pick(gr.fpsCap, FPS_CAPS, d.graphics.fpsCap),
      flashes: bool(gr.flashes, d.graphics.flashes),
      reducedMotion: pick(gr.reducedMotion, REDUCED, d.graphics.reducedMotion),
      showFps: bool(gr.showFps, d.graphics.showFps),
    },
    display: {
      colorblindGlyphs: bool(ds.colorblindGlyphs, d.display.colorblindGlyphs),
      hudScale: Math.round(num(ds.hudScale, 0.8, 1.25, d.display.hudScale) * 100) / 100,
    },
    spotify: {
      clientIdOverride: clientId(sp.clientIdOverride),
      preferredPlayer: pick(sp.preferredPlayer, PLAYERS, d.spotify.preferredPlayer),
      adaptiveSync: bool(sp.adaptiveSync, d.spotify.adaptiveSync),
    },
  };
}
