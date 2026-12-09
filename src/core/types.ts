// Kontrak bersama Fantastic Beat. Harus sama dengan docs/04-ARSITEKTUR.md Lampiran A.
// Satuan waktu: detik untuk waktu-lagu, milidetik untuk timestamp input (domain performance.now()).

export type LaneCount = 4 | 5;
export const DIFFICULTIES = ['mudah', 'sedang', 'sulit', 'ahli'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];
export type Tolerance = 'ketat' | 'normal' | 'santai';
export type SongSource = 'bawaan' | 'lokal' | 'spotify';
export type ChartOrigin = 'komposisi' | 'analisis' | 'grid-ketuk' | 'impor';
export type StageId = 'orbit-neon' | 'planet-xylo' | 'badai-listrik';

/** Satu nada. Urut menurut t, lalu lane. */
export interface ChartNote {
  /** Unik dalam satu chart, sama dengan indeksnya di Chart.notes. */
  id: number;
  /** Waktu-lagu dalam detik saat nada tepat di gerbang. */
  t: number;
  /** 0 sampai laneCount - 1, kiri ke kanan (sebelum mode kidal dibalik di renderer dan input). */
  lane: number;
  /** Durasi hold dalam detik. 0 berarti nada tap. */
  dur: number;
}

export interface TempoPoint {
  t: number;
  bpm: number;
}
export interface Section {
  t: number;
  label: string;
}

export type EventLayer = 'kick' | 'snare' | 'hat' | 'bass' | 'lead' | 'chord' | 'onset';

/** Peristiwa musik dari komposisi atau analisis audio. Bahan mentah generator chart. */
export interface MusicEvent {
  t: number;
  /** Detik. 0 untuk bunyi perkusif. */
  dur: number;
  layer: EventLayer;
  /** Kekuatan relatif 0 sampai 1. */
  strength: number;
  /** Nomor nada MIDI bila diketahui (bass, lead, chord). */
  pitch?: number;
  /** Pita frekuensi dari analisis: 0 rendah, 1 rendah-tengah, 2 tengah, 3 tinggi. */
  band?: 0 | 1 | 2 | 3;
}

/** Ringkasan musikal satu lagu. Satu-satunya masukan generator chart. */
export interface SongAnalysis {
  version: 1;
  durationSec: number;
  /** Minimal satu titik. */
  tempo: TempoPoint[];
  beats: number[];
  downbeats: number[];
  beatsPerBar: number;
  sections: Section[];
  /** Urut menurut t. */
  events: MusicEvent[];
  /** Energi per ketukan 0 sampai 1, panjang sama dengan beats. */
  energy: number[];
  origin: ChartOrigin;
  /** Nama dan versi pembuat, contoh 'komposisi@1', 'analisis@1', 'grid-ketuk@1'. */
  generator: string;
}

export interface ChartMeta {
  /** 'bawaan:orbit-neon', 'lokal:<sha1>', atau 'spotify:<trackId>'. */
  songId: string;
  title: string;
  artist: string;
  durationSec: number;
  difficulty: Difficulty;
  laneCount: LaneCount;
  origin: ChartOrigin;
  seed: number;
}

export interface Chart {
  meta: ChartMeta;
  notes: ChartNote[];
  sections: Section[];
  beats: number[];
  downbeats: number[];
  energy: number[];
}

export type JudgementKind = 'sempurna' | 'bagus' | 'oke' | 'meleset';

export interface Judgement {
  kind: JudgementKind;
  noteId: number;
  lane: number;
  /** Waktu tekan dikurangi waktu nada, ms. Negatif berarti terlalu cepat. NaN untuk nada terlewat. */
  deltaMs: number;
  /** Waktu-lagu saat penilaian dibuat. */
  t: number;
}

export type CharacterId = 'nara' | 'bimo' | 'zuzu' | 'volta';
export type GuitarId = 'komet' | 'petir' | 'aurora' | 'kuasar';
export interface Loadout {
  characterId: CharacterId;
  guitarId: GuitarId;
}

export type ActiveSkillKind = 'gravitasi-nol' | 'perisai-kilat' | 'gema-ganda' | 'pemulihan';
export interface ActiveSkillSpec {
  kind: ActiveSkillKind;
  durationSec: number;
  /** Arti tergantung jenis: pengali jendela (1,4), jumlah perisai (6), pengali poin (2), tambahan Daya Panggung (40). */
  magnitude: number;
}

/** Pengubah aturan hasil gabungan karakter dan gitar. */
export interface SessionModifiers {
  windowBonusMs: number;
  scoreMultiplier: number;
  energyGainMultiplier: number;
  multiplierStep: number;
  holdScoreMultiplier: number;
  missLifeDrainMultiplier: number;
  skill: ActiveSkillSpec;
}

export interface SessionConfig {
  chart: Chart;
  tolerance: Tolerance;
  noFail: boolean;
  modifiers: SessionModifiers;
  /** Tutorial: nada meleset tidak mengurangi Daya Panggung dan tidak bisa gagal. */
  tutorial?: boolean;
}

export type NoteStatus = 'menunggu' | 'kena' | 'ditahan' | 'meleset' | 'selesai';

/** Keadaan sesi yang dibaca HUD dan renderer. Diperlakukan read-only di luar game/. */
export interface SessionState {
  score: number;
  combo: number;
  maxCombo: number;
  /** 1 sampai 4. */
  multiplier: number;
  /** 0 sampai 1 menuju tingkat pengali berikutnya. */
  multiplierProgress: number;
  /** 0 sampai 100. */
  energy: number;
  /** Daya Panggung 0 sampai 100. */
  life: number;
  counts: Record<JudgementKind, number>;
  /** 0 sampai 1. 1 bila belum ada nada yang dinilai. */
  accuracy: number;
  skillActive: ActiveSkillKind | null;
  skillActiveUntil: number | null;
  shieldCharges: number;
  failed: boolean;
  finished: boolean;
  judgedCount: number;
  totalNotes: number;
  lanesHeld: boolean[];
  /** Waktu-lagu terakhir yang diproses update(). */
  t: number;
}

export type SessionEvent =
  | { type: 'judgement'; judgement: Judgement }
  | { type: 'hold-tick'; noteId: number; lane: number; points: number }
  | { type: 'hold-end'; noteId: number; lane: number; complete: boolean }
  | { type: 'combo-milestone'; combo: number }
  | { type: 'combo-break'; previousCombo: number }
  | { type: 'multiplier'; value: number }
  | { type: 'energy-full' }
  | { type: 'skill-start'; kind: ActiveSkillKind; until: number }
  | { type: 'skill-end'; kind: ActiveSkillKind }
  | { type: 'shield-used'; remaining: number }
  | { type: 'section'; index: number; label: string; t: number }
  | { type: 'fail'; t: number }
  | { type: 'finish'; t: number };

export interface SessionSnapshot {
  version: 1;
  t: number;
  state: Omit<SessionState, 'lanesHeld'>;
  /** Status semua nada, indeks sama dengan Chart.notes. */
  noteStatuses: NoteStatus[];
  assisted: boolean;
}

export type Grade = 'S' | 'A' | 'B' | 'C' | 'D' | 'gagal';

export interface ScoreKey {
  songId: string;
  difficulty: Difficulty;
  laneCount: LaneCount;
}
export interface ScoreRecord extends ScoreKey {
  title: string;
  score: number;
  accuracy: number;
  maxCombo: number;
  grade: Grade;
  fullCombo: boolean;
  allPerfect: boolean;
  counts: Record<JudgementKind, number>;
  loadout: Loadout;
  assisted: boolean;
  playedAt: number;
}

export type SaveSlotId = 'otomatis' | 'slot-1' | 'slot-2' | 'slot-3';
export interface SavedGame {
  song: SongRef;
  title: string;
  difficulty: Difficulty;
  laneCount: LaneCount;
  loadout: Loadout;
  snapshot: SessionSnapshot;
  savedAt: number;
}

export interface LocalSongRecord {
  /** sha1 isi berkas, heksadesimal. */
  id: string;
  title: string;
  artist: string;
  durationSec: number;
  mime: string;
  size: number;
  addedAt: number;
}

export interface SpotifyTrack {
  id: string;
  uri: string;
  name: string;
  artists: string[];
  album: string;
  imageUrl: string | null;
  durationMs: number;
  isrc: string | null;
  isPlayable: boolean | null;
}
export interface SpotifyPlaylist {
  id: string;
  name: string;
  owner: string;
  imageUrl: string | null;
  trackCount: number;
}
export interface SpotifyDevice {
  id: string;
  name: string;
  type: string;
  isActive: boolean;
  isRestricted: boolean;
}
export interface SpotifyUser {
  id: string;
  displayName: string;
  product: string;
  imageUrl: string | null;
}
export interface Page<T> {
  items: T[];
  total: number;
  offset: number;
  limit: number;
  hasNext: boolean;
}

export interface SpotifyPrep {
  trackId: string;
  bpm: number;
  firstBeatSec: number;
  beatsPerBar: number;
  source: 'ketuk' | 'manual' | 'pasangan-lokal' | 'impor' | 'layanan-tempo';
  /** Ada bila chart berasal dari berkas lokal yang dipasangkan atau paket impor. */
  analysis?: SongAnalysis;
  updatedAt: number;
}

export type SongRef =
  | { source: 'bawaan'; id: string }
  | { source: 'lokal'; id: string }
  | { source: 'spotify'; track: SpotifyTrack };

export interface Profile {
  name: string;
  createdAt: number;
  loadout: Loadout;
  tutorialDone: boolean;
  photosensitivityAcknowledged: boolean;
}

export interface BuiltinSongInfo {
  id: string;
  title: string;
  artist: string;
  bpm: number;
  durationSec: number;
  stage: StageId;
  /** Angka kesulitan 1 sampai 10 untuk tampilan. */
  levels: Record<Difficulty, number>;
  tutorial: boolean;
}

export interface CharacterInfo {
  id: CharacterId;
  name: string;
  origin: string;
  bio: string;
  passive: { name: string; desc: string };
  active: { name: string; desc: string } & ActiveSkillSpec;
  colors: { primary: string; secondary: string };
}

export interface GuitarInfo {
  id: GuitarId;
  name: string;
  desc: string;
  stats: { daya: number; presisi: number; arus: number };
  colors: { body: string; accent: string };
}

export interface TapTempoResult {
  bpm: number;
  firstBeatSec: number;
  /** Simpangan baku sisa ketukan, ms. Di bawah 30 dianggap stabil. */
  stabilityMs: number;
  count: number;
}

export type InputSource = 'keyboard' | 'sentuh' | 'gamepad';
export type InputAction =
  'jeda' | 'skill' | 'kembali' | 'pilih' | 'atas' | 'bawah' | 'kiri' | 'kanan';
export type InputEvent =
  | { type: 'lane-down'; lane: number; perfMs: number; source: InputSource }
  | { type: 'lane-up'; lane: number; perfMs: number; source: InputSource }
  | { type: 'action'; action: InputAction; perfMs: number; source: InputSource };

export interface LaneBounds {
  left: number;
  right: number;
}

export type QualityLevel = 'rendah' | 'sedang' | 'tinggi';
export type SfxName =
  'ketuk' | 'meleset' | 'skill' | 'pilih' | 'kembali' | 'hitung' | 'tonggak' | 'metronom';
export type AnalysisStage =
  'menyiapkan' | 'spektrum' | 'onset' | 'tempo' | 'ketukan' | 'bass' | 'bagian' | 'selesai';
