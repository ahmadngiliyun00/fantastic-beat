import type {
  ActiveSkillKind,
  Difficulty,
  Grade,
  JudgementKind,
  LaneCount,
  Loadout,
  ScoreRecord,
  SessionSnapshot,
  SongRef,
  Tolerance,
} from '../core/types';

/** Satu permintaan main. Dibuat oleh Detail lagu, Muat permainan, Hasil, atau kait uji. */
export interface PlayRequest {
  song: SongRef;
  difficulty: Difficulty;
  laneCount: LaneCount;
  loadout: Loadout;
  /** Latihan: mulai dari detik tertentu dengan kecepatan 75% atau 100%. Tanpa gagal dan tanpa rekor. */
  practice?: { startSec: number; rate: 0.75 | 1 };
  /** Lanjut dari simpanan: snapshot dipulihkan dan sesi ditandai dibantu. */
  resume?: SessionSnapshot;
  /** Hanya untuk lagu Spotify. Kosong berarti ikut pengaturan pemutar pilihan. */
  spotify?: { mode?: 'browser' | 'connect'; deviceId?: string };
}

/** Tahap di layar Persiapan lagu. */
export type StageState = 'belum' | 'berjalan' | 'selesai' | 'gagal';
export interface PrepStage {
  id: string;
  label: string;
  state: StageState;
  /** 0 sampai 1 bila progres diketahui. */
  progress?: number;
}

/** Fase permainan yang dibaca layar Permainan. */
export type GamePhase =
  'kosong' | 'siap' | 'bermain' | 'jeda' | 'hitung-mundur' | 'gagal' | 'selesai';

/** Nilai HUD yang diperbarui paling banyak 30 kali per detik. */
export interface HudState {
  score: number;
  accuracy: number;
  combo: number;
  multiplier: number;
  multiplierProgress: number;
  energy: number;
  life: number;
  songProgress: number;
  songTime: number;
  skillActive: ActiveSkillKind | null;
  skillRemainingSec: number;
  shieldCharges: number;
  skillReady: boolean;
}

export const HUD_AWAL: HudState = {
  score: 0,
  accuracy: 1,
  combo: 0,
  multiplier: 1,
  multiplierProgress: 0,
  energy: 0,
  life: 60,
  songProgress: 0,
  songTime: 0,
  skillActive: null,
  skillRemainingSec: 0,
  shieldCharges: 0,
  skillReady: false,
};

/** Kata penilaian yang sedang tampil. id naik tiap kejadian supaya animasi dimulai ulang. */
export interface JudgementPop {
  id: number;
  kind: JudgementKind;
  timing: 'cepat' | 'lambat' | null;
}

export interface CheerPop {
  id: number;
  text: string;
  /** Combo putus memakai gaya tenang, bukan gaya tonggak. */
  tone: 'tonggak' | 'putus';
}

/** Metadata lagu yang sedang dimainkan, dipakai HUD dan layar hasil. */
export interface NowPlaying {
  request: PlayRequest;
  title: string;
  artist: string;
  durationSec: number;
  spotify: null | {
    imageUrl: string | null;
    url: string;
  };
  tolerance: Tolerance;
  noFail: boolean;
}

export interface PlayResult {
  now: NowPlaying;
  score: number;
  accuracy: number;
  maxCombo: number;
  counts: Record<JudgementKind, number>;
  grade: Grade;
  fullCombo: boolean;
  allPerfect: boolean;
  assisted: boolean;
  /** true bila rekor baru, null bila belum diketahui atau tidak disimpan. */
  isBest: boolean | null;
  /** Pesan bila rekor gagal disimpan. */
  saveError: string | null;
  record: ScoreRecord | null;
  practice: boolean;
}
