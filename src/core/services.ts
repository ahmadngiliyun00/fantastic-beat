// Kontrak bersama Fantastic Beat. Harus sama dengan docs/04-ARSITEKTUR.md Lampiran A.
import type {
  LaneCount,
  StageId,
  SongAnalysis,
  ChartMeta,
  Chart,
  Judgement,
  Loadout,
  SessionModifiers,
  SessionConfig,
  NoteStatus,
  SessionState,
  SessionEvent,
  SessionSnapshot,
  Grade,
  ScoreKey,
  ScoreRecord,
  SaveSlotId,
  SavedGame,
  LocalSongRecord,
  SpotifyTrack,
  SpotifyPlaylist,
  SpotifyDevice,
  SpotifyUser,
  Page,
  SpotifyPrep,
  Profile,
  BuiltinSongInfo,
  CharacterInfo,
  GuitarInfo,
  TapTempoResult,
  InputEvent,
  LaneBounds,
  QualityLevel,
  SfxName,
  AnalysisStage,
} from './types';
import type { Bindings, Settings } from './settings';

/** Sumber waktu-lagu. Diimplementasikan oleh pemutar buffer (bawaan dan lokal) dan pemutar Spotify. */
export interface SongPlayer {
  readonly kind: 'buffer' | 'spotify-sdk' | 'spotify-connect';
  readonly syncQuality: 'tepat' | 'perkiraan';
  readonly durationSec: number;
  readonly playing: boolean;
  /** Waktu-lagu sekarang, sudah dikoreksi latensi keluaran dan offset audio pemain. */
  now(): number;
  /** Mengubah timestamp input (ms, domain performance.now()) menjadi waktu-lagu. */
  toSongTime(perfMs: number): number;
  /** Putar dari waktu-lagu tertentu. Nilai negatif berarti jeda hening sebelum lagu (lead-in). */
  play(fromSec: number): Promise<void>;
  pause(): Promise<void>;
  stop(): Promise<void>;
  /** Kecepatan putar untuk latihan (0,75 atau 1). Hanya pemutar buffer. */
  setRate(rate: number): void;
  /** Koreksi halus jam dalam ms (sinkron adaptif). Positif memundurkan waktu-lagu. */
  nudge(ms: number): void;
  onEnded(cb: () => void): () => void;
  dispose(): void;
}

export interface Metronome {
  /** Mulai klik metronom. Waktu klik dibaca lewat clickTimesPerfMs(). */
  start(bpm: number): void;
  stop(): void;
  /** Waktu klik yang sudah terdengar, ms domain performance.now(), sudah termasuk latensi keluaran. */
  clickTimesPerfMs(): number[];
}

export interface AudioService {
  readonly context: AudioContext | null;
  /** Panggil dari gesture pengguna pertama. Aman dipanggil berulang. */
  unlock(): Promise<void>;
  setVolumes(v: { music: number; sfx: number }): void;
  /** 'campur' dipakai saat Spotify Connect agar audio game tidak memotong audio Spotify. */
  setSessionMode(mode: 'mandiri' | 'campur'): void;
  decode(data: ArrayBuffer): Promise<AudioBuffer>;
  createBufferPlayer(buffer: AudioBuffer, opts: { audioOffsetMs: number }): SongPlayer;
  playSfx(name: SfxName, opts?: { lane?: number; volume?: number }): void;
  createMetronome(): Metronome;
  /** Latensi keluaran perkiraan dalam detik. */
  outputLatencySec(): number;
}

export interface BuiltinSongService {
  list(): BuiltinSongInfo[];
  /** Merender audio lagu dan mengembalikan analisis dari komposisinya. */
  prepare(
    id: string,
    onProgress?: (p: number) => void,
  ): Promise<{ buffer: AudioBuffer; analysis: SongAnalysis }>;
}

export interface ChartService {
  /** Deterministik: masukan dan seed sama menghasilkan chart yang sama. */
  generate(
    analysis: SongAnalysis,
    meta: Omit<ChartMeta, 'origin' | 'seed'> & { seed?: number },
  ): Chart;
  /** Daftar pelanggaran aturan main. Kosong berarti valid. */
  validate(chart: Chart): string[];
  estimateTempoFromTaps(tapTimesSec: number[]): TapTempoResult;
  /** Membuat analisis grid ketukan untuk lagu Spotify. */
  analysisFromGrid(input: {
    durationSec: number;
    bpm: number;
    firstBeatSec: number;
    beatsPerBar: number;
    seed: number;
  }): SongAnalysis;
  exportPack(pack: ChartPack): string;
  importPack(json: string): ChartPack;
}

export interface ChartPack {
  format: 'fantastic-beat-pack';
  version: 1;
  songId: string;
  title: string;
  artist: string;
  analysis: SongAnalysis;
}

export interface AnalysisService {
  /** Menganalisis audio lagu lokal di Web Worker. */
  analyze(
    buffer: AudioBuffer,
    onProgress?: (stage: AnalysisStage, p: number) => void,
  ): Promise<SongAnalysis>;
}

export interface GameSession {
  readonly config: SessionConfig;
  readonly state: SessionState;
  press(lane: number, t: number): Judgement | null;
  release(lane: number, t: number): void;
  /** true bila skill aktif berhasil dipakai (energi penuh). */
  activateSkill(t: number): boolean;
  /** Dipanggil tiap frame: menandai nada terlewat, tick hold, berakhirnya skill, akhir lagu. */
  update(t: number): void;
  noteStatus(index: number): NoteStatus;
  /** Indeks nada pertama dan terakhir (inklusif) yang waktunya di rentang [fromT, toT]. [0, -1] bila kosong. */
  visibleRange(fromT: number, toT: number): [number, number];
  on(listener: (e: SessionEvent) => void): () => void;
  snapshot(t: number): SessionSnapshot;
  /** Memulihkan snapshot dan menandai sesi sebagai dibantu. */
  restore(s: SessionSnapshot): void;
  grade(): Grade;
}

export interface LoadoutService {
  characters(): CharacterInfo[];
  guitars(): GuitarInfo[];
  modifiers(loadout: Loadout): SessionModifiers;
}

export interface RenderOptions {
  quality: QualityLevel | 'otomatis';
  reducedMotion: boolean;
  flashes: boolean;
  colorblindGlyphs: boolean;
  leftHanded: boolean;
  showFps: boolean;
  fpsCap: 30 | 60 | 0;
}

export interface RenderFrame {
  /** Waktu-lagu untuk menggambar, sudah ditambah offset visual. */
  songTime: number;
  session: SessionState;
  noteStatus: (index: number) => NoteStatus;
  /** 0 sampai 1 posisi di dalam ketukan sekarang. */
  beatPhase: number;
  barPhase: number;
  /** 0 sampai 1 energi musik pada ketukan sekarang. */
  musicEnergy: number;
}

export type SceneSpec =
  | { kind: 'menu'; stage: StageId; mood: 'judul' | 'menu' | 'hasil' }
  | { kind: 'loadout'; stage: StageId; loadout: Loadout }
  | { kind: 'permainan'; stage: StageId; chart: Chart; loadout: Loadout; noteSpeed: number };

export type FrameProvider = (nowPerfMs: number) => RenderFrame | null;

export interface GameRenderer {
  /** Membuat kanvas WebGL di dalam container dan memulai loop render. */
  mount(container: HTMLElement): void;
  setOptions(o: RenderOptions): void;
  setScene(spec: SceneSpec): void;
  /** Dipanggil tiap frame selama scene permainan. null kembali ke animasi menu. */
  setFrameProvider(p: FrameProvider | null): void;
  onSessionEvent(e: SessionEvent): void;
  setLanePressed(lane: number, pressed: boolean): void;
  /** Batas lajur pada garis gerbang, px relatif terhadap container. */
  laneScreenBounds(): LaneBounds[];
  /** Posisi vertikal garis gerbang, px relatif terhadap container. */
  gateScreenY(): number;
  resize(): void;
  stats(): { fps: number; drawCalls: number; quality: QualityLevel };
  dispose(): void;
}

export interface InputService {
  /** Elemen yang menerima sentuhan permainan (biasanya container kanvas). */
  attach(target: HTMLElement): void;
  detach(): void;
  setMode(mode: 'menu' | 'permainan'): void;
  setLaneCount(n: LaneCount): void;
  setBindings(b: Bindings & { leftHanded: boolean; touchZone: 'bawah' | 'penuh' }): void;
  setTouchLayout(getBounds: () => LaneBounds[], getGateY: () => number): void;
  on(listener: (e: InputEvent) => void): () => void;
  /** Menunggu satu tombol untuk pengaturan ulang. Escape membatalkan (mengembalikan null). */
  captureNextKey(): Promise<string | null>;
  /** Dipanggil tiap frame untuk membaca gamepad. */
  pollGamepads(): void;
}

export interface StorageService {
  init(): Promise<void>;
  addLocalSong(
    file: File,
    meta: { title: string; artist: string; durationSec: number },
  ): Promise<LocalSongRecord>;
  listLocalSongs(): Promise<LocalSongRecord[]>;
  getLocalSongAudio(id: string): Promise<Blob | null>;
  deleteLocalSong(id: string): Promise<void>;
  getAnalysis(songId: string): Promise<SongAnalysis | null>;
  putAnalysis(songId: string, analysis: SongAnalysis): Promise<void>;
  getBest(key: ScoreKey): Promise<ScoreRecord | null>;
  putScore(record: ScoreRecord): Promise<{ isBest: boolean }>;
  listScores(songId: string): Promise<ScoreRecord[]>;
  saveGame(slot: SaveSlotId, data: SavedGame): Promise<void>;
  loadGame(slot: SaveSlotId): Promise<SavedGame | null>;
  listSaves(): Promise<Array<{ slot: SaveSlotId; data: SavedGame }>>;
  deleteSave(slot: SaveSlotId): Promise<void>;
  getSpotifyPrep(trackId: string): Promise<SpotifyPrep | null>;
  putSpotifyPrep(prep: SpotifyPrep): Promise<void>;
  /** Sinkron dari localStorage. */
  loadSettings(): Settings;
  saveSettings(settings: Settings): void;
  loadProfile(): Promise<Profile | null>;
  saveProfile(profile: Profile): Promise<void>;
  /** Cadangan JSON tanpa audio. */
  exportAll(): Promise<string>;
  importAll(json: string): Promise<void>;
  clearAll(): Promise<void>;
}

export interface PlatformService {
  readonly native: boolean;
  readonly os: 'ios' | 'android' | 'web';
  readonly mobile: boolean;
  openExternal(url: string): Promise<void>;
  /**
   * Membuka sesi login OAuth. Tautan balik (skema fantasticbeat) dikirim lewat onDeepLink. Di iOS
   * memakai ASWebAuthenticationSession; bila tidak ada, pakai openExternal.
   */
  openAuth?(url: string): Promise<void>;
  onDeepLink(cb: (url: string) => void): () => void;
  haptic(kind: 'ringan' | 'sedang'): void;
  keepAwake(on: boolean): Promise<void>;
  onBackground(cb: () => void): () => void;
  onForeground(cb: () => void): () => void;
  /**
   * Tombol atau gestur Kembali Android. Penangan mengembalikan true bila sudah menangani;
   * bila false, aplikasi diminimalkan (bukan ditutup). Tidak ada di web dan iOS.
   */
  onBack?(cb: () => boolean): () => void;
  /** 'mandiri' untuk lagu bawaan dan lokal, 'campur' saat audio diputar aplikasi Spotify. */
  setAudioSessionMode(mode: 'mandiri' | 'campur'): void;
  hideSplash(): void;
  pickAudioFile(): Promise<File | null>;
  /** Mengunduh atau membagikan berkas teks (ekspor chart, cadangan). */
  shareText(filename: string, text: string): Promise<void>;
}

export interface SpotifyService {
  /** Ada Client ID dari build atau pengaturan. */
  readonly configured: boolean;
  readonly connected: boolean;
  user(): SpotifyUser | null;
  /** Memulai login PKCE: redirect di web, browser sistem di aplikasi native. */
  connect(): Promise<void>;
  /** Menyelesaikan login bila URL berisi kode otorisasi. true bila URL ditangani. */
  handleRedirect(url: string): Promise<boolean>;
  disconnect(): void;
  likedTracks(offset: number, limit: number): Promise<Page<SpotifyTrack>>;
  playlists(offset: number, limit: number): Promise<Page<SpotifyPlaylist>>;
  playlistTracks(playlistId: string, offset: number, limit: number): Promise<Page<SpotifyTrack>>;
  search(query: string, offset: number, limit: number): Promise<Page<SpotifyTrack>>;
  devices(): Promise<SpotifyDevice[]>;
  /** Web Playback SDK hanya untuk browser desktop yang mendukung. */
  canUseBrowserPlayer(): boolean;
  createPlayer(
    track: SpotifyTrack,
    opts: { mode: 'browser' | 'connect'; deviceId?: string; audioOffsetMs: number },
  ): Promise<SongPlayer>;
  openSpotifyApp(): Promise<void>;
}

export interface SpotifyDeps {
  platform: PlatformService;
  getSettings: () => Settings;
  /** URL redirect untuk web; native memakai fantasticbeat://spotify-callback. */
  webRedirectUri: string;
}

export interface Services {
  platform: PlatformService;
  storage: StorageService;
  audio: AudioService;
  songs: BuiltinSongService;
  charts: ChartService;
  analysis: AnalysisService;
  loadouts: LoadoutService;
  input: InputService;
  renderer: GameRenderer;
  spotify: SpotifyService;
}

// Nama fungsi pabrik yang wajib diekspor tiap modul (dipakai src/app/services.ts):
//   src/platform/index.ts            createPlatformService(): PlatformService
//   src/storage/index.ts             createStorageService(): StorageService
//   src/audio/index.ts               createAudioService(platform: PlatformService): AudioService
//   src/songs/index.ts               createBuiltinSongService(audio: AudioService): BuiltinSongService
//   src/chart/index.ts               createChartService(): ChartService
//   src/analysis/index.ts            createAnalysisService(): AnalysisService
//   src/game/loadout.ts              createLoadoutService(): LoadoutService
//   src/game/session.ts              createGameSession(config: SessionConfig): GameSession
//   src/input/index.ts               createInputService(): InputService
//   src/render/index.ts              createGameRenderer(): GameRenderer
//   src/integrations/spotify/index.ts createSpotifyService(deps: SpotifyDeps): SpotifyService
