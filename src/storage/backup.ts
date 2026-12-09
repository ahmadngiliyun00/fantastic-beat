import {
  DIFFICULTIES,
  migrateSettings,
  type CharacterId,
  type Grade,
  type GuitarId,
  type JudgementKind,
  type NoteStatus,
  type Profile,
  type SaveSlotId,
  type SavedGame,
  type ScoreRecord,
  type Settings,
  type SpotifyPrep,
} from '../core';
import { badBackup } from './errors';

export const BACKUP_FORMAT = 'fantastic-beat-cadangan';
export const BACKUP_VERSION = 1;

/** Isi berkas cadangan. Audio dan analisis lagu lokal sengaja tidak ikut karena besar. */
export interface Backup {
  format: typeof BACKUP_FORMAT;
  version: typeof BACKUP_VERSION;
  exportedAt: number;
  settings: Settings;
  profile: Profile | null;
  scores: ScoreRecord[];
  saves: Array<{ slot: SaveSlotId; data: SavedGame }>;
  spotifyPrep: SpotifyPrep[];
}

export const SAVE_SLOTS: readonly SaveSlotId[] = ['otomatis', 'slot-1', 'slot-2', 'slot-3'];

const CHARACTERS: readonly CharacterId[] = ['nara', 'bimo', 'zuzu', 'volta'];
const GUITARS: readonly GuitarId[] = ['komet', 'petir', 'aurora', 'kuasar'];
const GRADES: readonly Grade[] = ['S', 'A', 'B', 'C', 'D', 'gagal'];
const JUDGEMENTS: readonly JudgementKind[] = ['sempurna', 'bagus', 'oke', 'meleset'];
const NOTE_STATUSES: readonly NoteStatus[] = ['menunggu', 'kena', 'ditahan', 'meleset', 'selesai'];
const PREP_SOURCES: readonly SpotifyPrep['source'][] = [
  'ketuk',
  'manual',
  'pasangan-lokal',
  'impor',
  'layanan-tempo',
];

type Raw = Record<string, unknown>;

function isObj(value: unknown): value is Raw {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isOneOf<T>(value: unknown, allowed: readonly T[]): value is T {
  return allowed.includes(value as T);
}

function isNum(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isCount(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0;
}

function isText(value: unknown): value is string {
  return typeof value === 'string';
}

function isId(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= 256;
}

function isNullable<T>(value: unknown, guard: (v: unknown) => v is T): boolean {
  return value === null || guard(value);
}

function isLoadout(value: unknown): boolean {
  return isObj(value) && isOneOf(value.characterId, CHARACTERS) && isOneOf(value.guitarId, GUITARS);
}

function isLaneCount(value: unknown): boolean {
  return value === 4 || value === 5;
}

function isCounts(value: unknown): boolean {
  return isObj(value) && JUDGEMENTS.every((kind) => isCount(value[kind]));
}

export function isScoreRecord(value: unknown): value is ScoreRecord {
  return (
    isObj(value) &&
    isId(value.songId) &&
    isOneOf(value.difficulty, DIFFICULTIES) &&
    isLaneCount(value.laneCount) &&
    isText(value.title) &&
    isNum(value.score) &&
    value.score >= 0 &&
    isNum(value.accuracy) &&
    value.accuracy >= 0 &&
    value.accuracy <= 1 &&
    isCount(value.maxCombo) &&
    isOneOf(value.grade, GRADES) &&
    typeof value.fullCombo === 'boolean' &&
    typeof value.allPerfect === 'boolean' &&
    isCounts(value.counts) &&
    isLoadout(value.loadout) &&
    typeof value.assisted === 'boolean' &&
    isNum(value.playedAt)
  );
}

function isSpotifyTrack(value: unknown): boolean {
  return (
    isObj(value) &&
    isId(value.id) &&
    isText(value.uri) &&
    isText(value.name) &&
    Array.isArray(value.artists) &&
    value.artists.every(isText) &&
    isText(value.album) &&
    isNullable(value.imageUrl, isText) &&
    isNum(value.durationMs) &&
    isNullable(value.isrc, isText) &&
    (value.isPlayable === null || typeof value.isPlayable === 'boolean')
  );
}

function isSongRef(value: unknown): boolean {
  if (!isObj(value)) return false;
  if (value.source === 'bawaan' || value.source === 'lokal') return isId(value.id);
  if (value.source === 'spotify') return isSpotifyTrack(value.track);
  return false;
}

// Isi state sesi diperiksa sebatas bentuk; nilai rinci divalidasi ulang oleh sesi saat dilanjutkan.
function isSnapshot(value: unknown): boolean {
  return (
    isObj(value) &&
    value.version === 1 &&
    isNum(value.t) &&
    isObj(value.state) &&
    Array.isArray(value.noteStatuses) &&
    value.noteStatuses.every((s) => isOneOf(s, NOTE_STATUSES)) &&
    typeof value.assisted === 'boolean'
  );
}

export function isSavedGame(value: unknown): value is SavedGame {
  return (
    isObj(value) &&
    isSongRef(value.song) &&
    isText(value.title) &&
    isOneOf(value.difficulty, DIFFICULTIES) &&
    isLaneCount(value.laneCount) &&
    isLoadout(value.loadout) &&
    isSnapshot(value.snapshot) &&
    isNum(value.savedAt)
  );
}

function isAnalysis(value: unknown): boolean {
  return (
    isObj(value) &&
    value.version === 1 &&
    isNum(value.durationSec) &&
    Array.isArray(value.tempo) &&
    value.tempo.length > 0 &&
    Array.isArray(value.beats) &&
    Array.isArray(value.downbeats) &&
    isCount(value.beatsPerBar) &&
    Array.isArray(value.sections) &&
    Array.isArray(value.events) &&
    Array.isArray(value.energy) &&
    isText(value.origin) &&
    isText(value.generator)
  );
}

export function isSpotifyPrep(value: unknown): value is SpotifyPrep {
  return (
    isObj(value) &&
    isId(value.trackId) &&
    isNum(value.bpm) &&
    value.bpm > 0 &&
    isNum(value.firstBeatSec) &&
    isCount(value.beatsPerBar) &&
    value.beatsPerBar > 0 &&
    isOneOf(value.source, PREP_SOURCES) &&
    (value.analysis === undefined || isAnalysis(value.analysis)) &&
    isNum(value.updatedAt)
  );
}

export function isProfile(value: unknown): value is Profile {
  return (
    isObj(value) &&
    isText(value.name) &&
    isNum(value.createdAt) &&
    isLoadout(value.loadout) &&
    typeof value.tutorialDone === 'boolean' &&
    typeof value.photosensitivityAcknowledged === 'boolean'
  );
}

function isSaveEntry(value: unknown): value is { slot: SaveSlotId; data: SavedGame } {
  return isObj(value) && isOneOf(value.slot, SAVE_SLOTS) && isSavedGame(value.data);
}

/**
 * Membaca dan memvalidasi seluruh berkas sebelum ada yang ditulis. Satu rekaman cacat
 * menolak seluruh berkas agar cadangan tidak pernah dipulihkan setengah.
 */
export function parseBackup(json: string): Backup {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch (error) {
    throw badBackup(error);
  }
  if (!isObj(raw) || raw.format !== BACKUP_FORMAT || raw.version !== BACKUP_VERSION) {
    throw badBackup();
  }
  const { settings, profile, scores, saves, spotifyPrep } = raw;
  const valid =
    isNum(raw.exportedAt) &&
    isObj(settings) &&
    (profile === null || isProfile(profile)) &&
    Array.isArray(scores) &&
    scores.every(isScoreRecord) &&
    Array.isArray(saves) &&
    saves.every(isSaveEntry) &&
    Array.isArray(spotifyPrep) &&
    spotifyPrep.every(isSpotifyPrep);
  if (!valid) throw badBackup();

  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: raw.exportedAt as number,
    settings: migrateSettings(settings),
    profile: profile as Profile | null,
    scores: scores as ScoreRecord[],
    saves: saves as Backup['saves'],
    spotifyPrep: spotifyPrep as SpotifyPrep[],
  };
}
