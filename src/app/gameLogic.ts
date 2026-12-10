import type { Settings } from '../core/settings';
import { hashString } from '../core/rng';
import type {
  AnalysisStage,
  Judgement,
  SavedGame,
  SessionSnapshot,
  SessionState,
  SongRef,
  StageId,
} from '../core/types';
import { TEKS_HUD } from '../ui/teks';
import type { HudState, PlayRequest, PrepStage, StageState } from './types';

// Logika murni GameController yang bisa diuji tanpa browser.

export function songIdOf(song: SongRef): string {
  if (song.source === 'spotify') return `spotify:${song.track.id}`;
  return `${song.source}:${song.id}`;
}

const PANGGUNG: readonly StageId[] = ['orbit-neon', 'planet-xylo', 'badai-listrik'];

/** Lagu lokal dan Spotify tidak punya panggung sendiri, jadi dipilih tetap dari id lagunya. */
export function stageFor(songId: string, builtinStage: StageId | null): StageId {
  if (builtinStage) return builtinStage;
  return PANGGUNG[hashString(songId) % PANGGUNG.length] as StageId;
}

/** Kata semangat untuk tonggak combo, null bila bukan tonggak. */
export function cheerFor(combo: number): string | null {
  if (combo === 10) return TEKS_HUD.semangat[10];
  if (combo === 25) return TEKS_HUD.semangat[25];
  if (combo === 50) return TEKS_HUD.semangat[50];
  if (combo >= 100 && combo % 100 === 0) return TEKS_HUD.semangat.seratus;
  return null;
}

/** Cepat atau Lambat. Sempurna dan Meleset tidak menampilkan penanda. */
export function timingOf(judgement: Judgement): 'cepat' | 'lambat' | null {
  if (judgement.kind === 'sempurna' || judgement.kind === 'meleset') return null;
  if (!Number.isFinite(judgement.deltaMs) || judgement.deltaMs === 0) return null;
  return judgement.deltaMs < 0 ? 'cepat' : 'lambat';
}

export function buildHud(
  state: SessionState,
  songTime: number,
  durationSec: number,
  skillReadyEnergy: number,
): HudState {
  const remaining =
    state.skillActive !== null && state.skillActiveUntil !== null
      ? Math.max(0, state.skillActiveUntil - songTime)
      : 0;
  return {
    score: state.score,
    accuracy: state.accuracy,
    combo: state.combo,
    multiplier: state.multiplier,
    multiplierProgress: state.multiplierProgress,
    energy: state.energy,
    life: state.life,
    songProgress: durationSec > 0 ? Math.min(1, Math.max(0, songTime / durationSec)) : 0,
    songTime: Math.max(0, songTime),
    skillActive: state.skillActive,
    skillRemainingSec: Math.ceil(remaining),
    shieldCharges: state.shieldCharges,
    skillReady: state.skillActive === null && state.energy >= skillReadyEnergy,
  };
}

/** Jumlah sel Daya Panggung yang menyala dari 10. */
export function dayaSel(life: number): number {
  return Math.max(0, Math.min(10, Math.ceil(life / 10)));
}

export const DAYA_RENDAH = 25;

/** Mode pemutar Spotify dari pengaturan, kemampuan perangkat, dan pilihan di permintaan. */
export function spotifyMode(
  preferred: Settings['spotify']['preferredPlayer'],
  canUseBrowser: boolean,
  requested?: 'browser' | 'connect',
): 'browser' | 'connect' {
  const wanted =
    requested ?? (preferred === 'otomatis' ? (canUseBrowser ? 'browser' : 'connect') : preferred);
  return wanted === 'browser' && !canUseBrowser ? 'connect' : wanted;
}

// Urutan tahap analisis lokal sesuai AnalysisStage (docs/03 bagian 7).
export const URUTAN_ANALISIS: readonly AnalysisStage[] = [
  'menyiapkan',
  'spektrum',
  'onset',
  'tempo',
  'ketukan',
  'bass',
  'bagian',
];

export function setStage(
  stages: readonly PrepStage[],
  id: string,
  state: StageState,
  progress?: number,
): PrepStage[] {
  return stages.map((s) => (s.id === id ? { ...s, state, progress } : s));
}

/** Menandai semua tahap sebelum id sebagai selesai dan id sebagai berjalan. */
export function advanceStage(
  stages: readonly PrepStage[],
  id: string,
  progress?: number,
): PrepStage[] {
  const index = stages.findIndex((s) => s.id === id);
  return stages.map((s, i): PrepStage => {
    if (i < index) return { ...s, state: 'selesai', progress: undefined };
    if (i === index) return { ...s, state: 'berjalan', progress };
    return s;
  });
}

/** Tahap yang sedang berjalan menjadi gagal, atau tahap pertama yang belum selesai. */
export function failStage(stages: readonly PrepStage[]): PrepStage[] {
  const index = stages.findIndex((s) => s.state === 'berjalan');
  const target = index >= 0 ? index : stages.findIndex((s) => s.state === 'belum');
  return stages.map((s, i) => (i === target ? { ...s, state: 'gagal', progress: undefined } : s));
}

/** Latihan: semua nada sebelum startSec dianggap selesai dan tidak dinilai. */
export function practiceSnapshot(
  base: SessionSnapshot,
  noteTimes: readonly number[],
  startSec: number,
): SessionSnapshot {
  return {
    ...base,
    t: startSec,
    state: { ...base.state, t: startSec },
    noteStatuses: base.noteStatuses.map((status, i) =>
      status === 'menunggu' && (noteTimes[i] ?? Infinity) < startSec ? 'selesai' : status,
    ),
  };
}

/** Nada pada waktu t yang mundur 2 detik, dipakai saat lanjut setelah jeda atau muat. */
export const MUNDUR_LANJUT_SEC = 2;

export function resumeFromSec(pointSec: number, canBeNegative: boolean): number {
  const from = pointSec - MUNDUR_LANJUT_SEC;
  return canBeNegative ? from : Math.max(0, from);
}

/** Lead-in awal lagu: nada pertama selalu minimal 3 detik setelah putar (04 bagian 4). */
export function leadInStart(firstNoteSec: number): number {
  return Math.min(0, firstNoteSec - 3);
}

/** Permintaan main untuk melanjutkan simpanan: snapshot dipulihkan dan sesi ditandai dibantu. */
export function requestFromSave(saved: SavedGame): PlayRequest {
  return {
    song: saved.song,
    difficulty: saved.difficulty,
    laneCount: saved.laneCount,
    loadout: saved.loadout,
    resume: saved.snapshot,
  };
}
