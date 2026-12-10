import { effect } from '@preact/signals';
import { AppError } from '../core/errors';
import type {
  FrameProvider,
  GameSession,
  RenderFrame,
  Services,
  SongPlayer,
} from '../core/services';
import { hashString } from '../core/rng';
import { beatPosition } from '../core/time';
import type {
  Chart,
  Judgement,
  InputEvent,
  LaneBounds,
  SaveSlotId,
  SavedGame,
  SessionConfig,
  SessionEvent,
  SessionSnapshot,
  SongAnalysis,
  SpotifyTrack,
  StageId,
} from '../core/types';
import { createGameSession } from '../game/session';
import {
  createAdaptiveSync,
  type AdaptiveSync,
  type SpotifySongPlayer,
} from '../integrations/spotify';
import { TEKS_HASIL, TEKS_HUD, TEKS_JEDA, TEKS_PERSIAPAN, pesanGalat } from '../ui/teks';
import {
  advanceStage,
  buildHud,
  cheerFor,
  failStage,
  leadInStart,
  practiceSnapshot,
  resumeFromSec,
  songIdOf,
  spotifyMode,
  stageFor,
  timingOf,
  URUTAN_ANALISIS,
} from './gameLogic';
import {
  autoplayBlocked,
  banner,
  checkpointTick,
  cheerPop,
  countdown,
  failInfo,
  fps,
  hasCheckpoint,
  hud,
  jedaDialogOpen,
  judgementPop,
  nowPlaying,
  panggungGagal,
  pauseNotice,
  phase,
  resetGameView,
  result,
  skillName,
} from './gameState';
import { popTo, replace } from './router';
import { showScene } from './scene';
import { lastRequest, settings, showToast } from './state';
import type { NowPlaying, PlayRequest, PlayResult, PrepStage } from './types';
import { HUD_AWAL } from './types';

/** Token pembatalan untuk persiapan: Batal di layar Persiapan lagu mengubahnya jadi true. */
export interface CancelToken {
  cancelled: boolean;
}

export interface GameController {
  /** Menyiapkan audio, chart, sesi, pemutar, dan panggung. Tidak memutar apa pun kecuali Spotify. */
  prepare(
    request: PlayRequest,
    onStages: (stages: PrepStage[]) => void,
    token?: CancelToken,
  ): Promise<'selesai' | 'dibatalkan'>;
  /** Dipanggil layar Permainan saat tampil: memasang jalur frame, input, dan memulai lagu. */
  begin(): Promise<void>;
  pause(): void;
  resume(): Promise<void>;
  /** Membatalkan hitung mundur dan kembali ke menu jeda. */
  cancelCountdown(): void;
  restartFromCheckpoint(): Promise<void>;
  restartFromStart(): Promise<void>;
  continueAfterFail(): Promise<void>;
  showResultAfterFail(): void;
  saveToSlot(slot: SaveSlotId): Promise<void>;
  activateSkill(): void;
  /** Dipanggil dari gesture pemain setelah browser menahan putar otomatis (Spotify). */
  activateAutoplay(): Promise<void>;
  /** Membuang sesi dan pemutar yang sedang berjalan. Hasil terakhir tetap tersimpan. */
  exit(): void;
  hasRun(): boolean;
  /** Buka layar sebelum permainan: pustaka bila ada di riwayat, menu utama bila tidak. */
  leaveToLibrary(): void;
  dispose(): void;
}

interface Source {
  key: string;
  title: string;
  artist: string;
  durationSec: number;
  builtinStage: StageId | null;
  analysis: SongAnalysis;
  buffer: AudioBuffer | null;
  spotifyTrack: SpotifyTrack | null;
}

interface Run {
  id: number;
  request: PlayRequest;
  now: NowPlaying;
  source: Source;
  chart: Chart;
  config: SessionConfig;
  session: GameSession;
  player: SongPlayer;
  isSpotify: boolean;
  stage: StageId;
  sync: AdaptiveSync | null;
  checkpoint: SessionSnapshot | null;
  assisted: boolean;
  startSnapshot: SessionSnapshot | null;
  pauseSnapshot: SessionSnapshot | null;
  /** Waktu-lagu yang digambar saat jam berhenti (jeda, hitung mundur, gagal). */
  frozenT: number;
  /** Pemutar Spotify sudah diputar dari persiapan sehingga begin() tidak memutar ulang. */
  playerStarted: boolean;
  unsubscribe: Array<() => void>;
  stallSince: number | null;
  countdownToken: number;
  /** Teks Siap? tampil sampai waktu-lagu ini. */
  siapSampai: number;
}

const HUD_INTERVAL_MS = 33;
const SKILL_READY_ENERGY = 100;
const JUDGEMENT_MS = 400;
const CHEER_MS = 600;
const COUNTDOWN_STEP_MS = 1000;
const SPOTIFY_SYNC_SEC = 3;
const SPOTIFY_STALL_MS = 1500;
const ENDED_GRACE_MS = 1500;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Memberi waktu pada browser untuk menggambar tahap baru sebelum pekerjaan sinkron yang berat. */
function nextPaint(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === 'function')
      requestAnimationFrame(() => setTimeout(resolve, 0));
    else setTimeout(resolve, 0);
  });
}

/** Lajur paling kiri dan kanan melebar sampai tepi container. */
export function extendToEdges(bounds: LaneBounds[]): LaneBounds[] {
  if (bounds.length === 0) return bounds;
  return bounds.map((b, i) => ({
    left: i === 0 ? Number.NEGATIVE_INFINITY : b.left,
    right: i === bounds.length - 1 ? Number.POSITIVE_INFINITY : b.right,
  }));
}

function isSpotifyPlayer(player: SongPlayer): player is SpotifySongPlayer {
  return player.kind === 'spotify-sdk' || player.kind === 'spotify-connect';
}

export function trackUrl(track: SpotifyTrack): string {
  return `https://open.spotify.com/track/${encodeURIComponent(track.id)}?utm_campaign=id.my.ngiliyun.fantasticbeat`;
}

export function createGameController(services: Services): GameController {
  const { audio, charts, input, loadouts, platform, renderer, songs, spotify, storage } = services;
  let run: Run | null = null;
  let runCounter = 0;
  let cache: Source | null = null;
  let popId = 0;
  let judgementTimer: ReturnType<typeof setTimeout> | null = null;
  let cheerTimer: ReturnType<typeof setTimeout> | null = null;
  let lastHudMs = 0;
  let fpsAt = 0;
  let endedTimer: ReturnType<typeof setTimeout> | null = null;
  const unsubscribeGlobal: Array<() => void> = [];

  // ───────────────────────────── persiapan ─────────────────────────────

  function stageList(request: PlayRequest, analyzed: boolean): PrepStage[] {
    const t = TEKS_PERSIAPAN.lagu;
    const make = (id: string, label: string): PrepStage => ({ id, label, state: 'belum' });
    if (request.song.source === 'bawaan') {
      return [make('audio', t.membuatAudio), make('nada', t.menyusunNada), make('siap', t.siap)];
    }
    if (request.song.source === 'spotify') {
      return [
        make('pemutar', t.menyambungkanPemutar),
        make('putar', t.memulaiPemutaran),
        make('nada', t.menyusunNada),
      ];
    }
    if (analyzed) return [make('audio', t.memuatAudio), make('nada', t.menyusunNada)];
    return [
      make('menyiapkan', t.membacaBerkas),
      make('spektrum', t.menghitungSpektrum),
      make('onset', t.mencariAwalBunyi),
      make('tempo', t.menghitungTempo),
      make('ketukan', t.melacakKetukan),
      make('bass', t.membacaBass),
      make('bagian', t.membagiBagian),
      make('simpan', t.menyimpan),
      make('nada', t.menyusunNada),
    ];
  }

  async function loadSource(
    request: PlayRequest,
    emit: (change: (s: PrepStage[]) => PrepStage[]) => void,
    setList: (list: PrepStage[]) => void,
    alive: () => boolean,
  ): Promise<{ source: Source; player: SongPlayer | null }> {
    const song = request.song;
    const key = songIdOf(song);
    const offset = settings.value.audio.audioOffsetMs;

    if (cache && cache.key === key && song.source !== 'spotify') {
      setList(stageList(request, true));
      emit((s) => advanceStage(s, 'nada'));
      return { source: cache, player: null };
    }

    if (song.source === 'bawaan') {
      const info = songs.list().find((s) => s.id === song.id);
      if (!info) {
        throw new AppError('tidak-dikenal', 'Lagu bawaan ini tidak ditemukan. Pilih lagu lain.');
      }
      emit((s) => advanceStage(s, 'audio', 0));
      const prepared = await songs.prepare(song.id, (p) => {
        if (alive()) emit((s) => advanceStage(s, 'audio', p));
      });
      return {
        source: {
          key,
          title: info.title,
          artist: info.artist,
          durationSec: prepared.analysis.durationSec,
          builtinStage: info.stage,
          analysis: prepared.analysis,
          buffer: prepared.buffer,
          spotifyTrack: null,
        },
        player: null,
      };
    }

    if (song.source === 'lokal') {
      const record = (await storage.listLocalSongs()).find((r) => r.id === song.id);
      if (!record) {
        throw new AppError(
          'tidak-dikenal',
          TEKS_PERSIAPAN.galatLaguLokalHilang(song.id.slice(0, 8)),
        );
      }
      const saved = await storage.getAnalysis(song.id);
      setList(stageList(request, saved !== null));
      emit((s) => advanceStage(s, saved ? 'audio' : 'menyiapkan'));
      const blob = await storage.getLocalSongAudio(song.id);
      if (!blob) throw new AppError('tidak-dikenal', TEKS_PERSIAPAN.galatAudioHilang);
      const buffer = await audio.decode(await blob.arrayBuffer());
      let analysis = saved;
      if (!analysis) {
        analysis = await services.analysis.analyze(buffer, (stage, p) => {
          if (!alive()) return;
          if (stage === 'selesai') emit((s) => advanceStage(s, 'simpan'));
          else if (URUTAN_ANALISIS.includes(stage)) emit((s) => advanceStage(s, stage, p));
        });
        if (!alive()) throw new AppError('tidak-dikenal', 'Persiapan dibatalkan.');
        emit((s) => advanceStage(s, 'simpan'));
        await storage.putAnalysis(song.id, analysis);
      }
      return {
        source: {
          key,
          title: record.title,
          artist: record.artist,
          durationSec: analysis.durationSec,
          builtinStage: null,
          analysis,
          buffer,
          spotifyTrack: null,
        },
        player: null,
      };
    }

    // Spotify
    const track = song.track;
    if (!spotify.connected)
      throw new AppError('spotify-login', TEKS_PERSIAPAN.galatSpotifyTerputus);
    const prep = await storage.getSpotifyPrep(track.id);
    if (!prep) {
      throw new AppError('tidak-dikenal', TEKS_PERSIAPAN.galatPersiapanKetukanBelumAda);
    }
    const durationSec = track.durationMs / 1000;
    const analysis =
      prep.analysis ??
      charts.analysisFromGrid({
        durationSec,
        bpm: prep.bpm,
        firstBeatSec: prep.firstBeatSec,
        beatsPerBar: prep.beatsPerBar,
        seed: hashString(key),
      });
    emit((s) => advanceStage(s, 'pemutar'));
    const mode = spotifyMode(
      settings.value.spotify.preferredPlayer,
      spotify.canUseBrowserPlayer(),
      request.spotify?.mode,
    );
    const player = await spotify.createPlayer(track, {
      mode,
      deviceId: request.spotify?.deviceId,
      audioOffsetMs: offset,
    });
    emit((s) => advanceStage(s, 'putar'));
    try {
      await player.play(0);
    } catch (error) {
      player.dispose();
      throw error;
    }
    return {
      source: {
        key,
        title: track.name,
        artist: track.artists.join(', '),
        durationSec,
        builtinStage: null,
        analysis,
        buffer: null,
        spotifyTrack: track,
      },
      player,
    };
  }

  async function prepare(
    request: PlayRequest,
    onStages: (stages: PrepStage[]) => void,
    token: CancelToken = { cancelled: false },
  ): Promise<'selesai' | 'dibatalkan'> {
    disposeRun();
    resetGameView();
    const alive = (): boolean => !token.cancelled;
    let stages = stageList(request, true);
    const setList = (list: PrepStage[]): void => {
      stages = list;
      onStages(stages);
    };
    const emit = (change: (s: PrepStage[]) => PrepStage[]): void => {
      if (!alive()) return;
      stages = change(stages);
      onStages(stages);
    };
    // Daftar awal untuk lagu lokal memakai versi paling panjang sampai analisis tersimpan diperiksa.
    setList(stageList(request, request.song.source !== 'lokal'));
    const held: { player: SongPlayer | null } = { player: null };
    try {
      if (panggungGagal.value) {
        throw new AppError('tidak-dikenal', TEKS_PERSIAPAN.galatPanggungTidakAda);
      }
      const source = await (async () => {
        const loaded = await loadSource(request, emit, setList, alive);
        held.player = loaded.player;
        return loaded.source;
      })();
      if (!alive()) {
        held.player?.dispose();
        return 'dibatalkan';
      }
      emit((s) => advanceStage(s, 'nada'));
      await nextPaint();
      const chart = charts.generate(source.analysis, {
        songId: source.key,
        title: source.title,
        artist: source.artist,
        durationSec: source.durationSec,
        difficulty: request.difficulty,
        laneCount: request.laneCount,
      });
      if (!alive()) {
        held.player?.dispose();
        return 'dibatalkan';
      }
      if (request.song.source !== 'spotify') cache = source;

      const isSpotify = source.spotifyTrack !== null;
      const player =
        held.player ??
        audio.createBufferPlayer(source.buffer as AudioBuffer, {
          audioOffsetMs: settings.value.audio.audioOffsetMs,
        });
      const practice = request.practice;
      const config: SessionConfig = {
        chart,
        tolerance: isSpotify ? 'santai' : settings.value.gameplay.tolerance,
        noFail: settings.value.gameplay.noFail || practice !== undefined,
        modifiers: loadouts.modifiers(request.loadout),
      };
      const stage = stageFor(source.key, source.builtinStage);
      const session = createGameSession(config);
      const now: NowPlaying = {
        request,
        title: source.title,
        artist: source.artist,
        durationSec: source.durationSec,
        spotify: source.spotifyTrack
          ? { imageUrl: source.spotifyTrack.imageUrl, url: trackUrl(source.spotifyTrack) }
          : null,
        tolerance: config.tolerance,
        noFail: config.noFail,
      };
      let startSnapshot: SessionSnapshot | null = null;
      if (request.resume) {
        startSnapshot = { ...request.resume, assisted: true };
      } else if (practice && practice.startSec > 0) {
        const base = session.snapshot(0);
        startSnapshot = practiceSnapshot(
          base,
          chart.notes.map((n) => n.t),
          practice.startSec,
        );
      }
      const next: Run = {
        id: ++runCounter,
        request,
        now,
        source,
        chart,
        config,
        session,
        player,
        isSpotify,
        stage,
        sync: isSpotify && settings.value.spotify.adaptiveSync ? createAdaptiveSync() : null,
        checkpoint: null,
        assisted: request.resume !== undefined,
        startSnapshot,
        pauseSnapshot: null,
        frozenT: startSnapshot ? startSnapshot.t - 2 : leadInStart(chart.notes[0]?.t ?? 3),
        playerStarted: isSpotify,
        unsubscribe: [],
        stallSince: null,
        countdownToken: 0,
        siapSampai: Math.min(2, Math.max(0, (chart.notes[0]?.t ?? 3) - 1.5)),
      };
      run = next;
      wireRun(next);
      platform.setAudioSessionMode(isSpotify ? 'campur' : 'mandiri');
      if (practice) player.setRate(practice.rate);
      applyScene(next);
      emit((s) => s.map((x) => ({ ...x, state: 'selesai' as const, progress: undefined })));
      nowPlaying.value = now;
      skillName.value =
        loadouts.characters().find((c) => c.id === request.loadout.characterId)?.active.name ?? '';
      lastRequest.value = { ...request, resume: undefined };
      phase.value = 'siap';
      return 'selesai';
    } catch (error) {
      held.player?.dispose();
      if (stages.length > 0) onStages(failStage(stages));
      throw error;
    }
  }

  function applyScene(r: Run): void {
    showScene(renderer, {
      kind: 'permainan',
      stage: r.stage,
      chart: r.chart,
      loadout: r.request.loadout,
      noteSpeed: settings.value.gameplay.noteSpeed,
    });
  }

  function wireRun(r: Run): void {
    r.unsubscribe.push(r.session.on((e) => onSessionEvent(r, e)));
    r.unsubscribe.push(
      r.player.onEnded(() => {
        if (run !== r || phase.value !== 'bermain') return;
        // Bila audio habis lebih dulu daripada akhir sesi, sesi diselesaikan supaya tidak menggantung.
        if (endedTimer) clearTimeout(endedTimer);
        endedTimer = setTimeout(() => {
          if (run === r && phase.value === 'bermain') r.session.update(r.source.durationSec + 5);
        }, ENDED_GRACE_MS);
      }),
    );
    if (isSpotifyPlayer(r.player)) {
      r.unsubscribe.push(
        r.player.onError((error) => {
          if (run !== r) return;
          pauseWithNotice(r, error.message);
        }),
      );
      r.unsubscribe.push(
        r.player.onAutoplayBlocked(() => {
          if (run === r) autoplayBlocked.value = true;
        }),
      );
    }
  }

  // ───────────────────────────── kejadian sesi ─────────────────────────────

  function haptic(kind: 'ringan' | 'sedang'): void {
    if (settings.value.gameplay.haptics) platform.haptic(kind);
  }

  function sfx(name: Parameters<typeof audio.playSfx>[0], lane?: number): void {
    if (!run || run.isSpotify || !settings.value.gameplay.hitSounds) return;
    audio.playSfx(name, lane === undefined ? undefined : { lane });
  }

  function showJudgement(j: Judgement): void {
    popId += 1;
    judgementPop.value = {
      id: popId,
      kind: j.kind,
      timing: settings.value.gameplay.showEarlyLate ? timingOf(j) : null,
    };
    if (judgementTimer) clearTimeout(judgementTimer);
    judgementTimer = setTimeout(() => (judgementPop.value = null), JUDGEMENT_MS);
  }

  function showCheer(text: string, tone: 'tonggak' | 'putus'): void {
    popId += 1;
    cheerPop.value = { id: popId, text, tone };
    if (cheerTimer) clearTimeout(cheerTimer);
    cheerTimer = setTimeout(() => (cheerPop.value = null), CHEER_MS);
  }

  function onSessionEvent(r: Run, e: SessionEvent): void {
    if (run !== r) return;
    renderer.onSessionEvent(e);
    switch (e.type) {
      case 'judgement': {
        showJudgement(e.judgement);
        if (e.judgement.kind === 'meleset') {
          haptic('sedang');
          sfx('meleset');
        } else {
          haptic('ringan');
          sfx('ketuk', e.judgement.lane);
        }
        const nudge = r.sync?.push(e.judgement) ?? null;
        if (nudge !== null) r.player.nudge(nudge);
        break;
      }
      case 'combo-milestone': {
        const text = cheerFor(e.combo);
        if (text) showCheer(text, 'tonggak');
        haptic('sedang');
        sfx('tonggak');
        break;
      }
      case 'combo-break':
        if (e.previousCombo >= 10) showCheer(TEKS_HUD.comboPutus, 'putus');
        break;
      case 'skill-start':
        sfx('skill');
        break;
      case 'section':
        // Bagian pertama adalah awal lagu, bukan titik yang berguna untuk dilanjutkan.
        if (e.index > 0) saveCheckpoint(r, e.t);
        break;
      case 'fail':
        handleFail(r, e.t);
        break;
      case 'finish':
        // Selesai dipindah keluar dari update() supaya layar tidak berganti di tengah frame.
        setTimeout(() => {
          if (run === r) void finishRun(r, false);
        }, 0);
        break;
      default:
        break;
    }
  }

  function snapshotOf(r: Run, t: number): SessionSnapshot {
    return { ...r.session.snapshot(t), assisted: r.assisted };
  }

  function saveCheckpoint(r: Run, t: number): void {
    r.checkpoint = snapshotOf(r, t);
    hasCheckpoint.value = true;
    checkpointTick.value += 1;
    const saved: SavedGame = {
      song: r.request.song,
      title: r.source.title,
      difficulty: r.request.difficulty,
      laneCount: r.request.laneCount,
      loadout: r.request.loadout,
      snapshot: r.checkpoint,
      savedAt: Date.now(),
    };
    // Slot otomatis tidak boleh mengganggu permainan bila penyimpanan gagal.
    storage
      .saveGame('otomatis', saved)
      .catch((error) => console.warn('Checkpoint tidak tersimpan', error));
  }

  function handleFail(r: Run, t: number): void {
    r.frozenT = t;
    phase.value = 'gagal';
    failInfo.value = { at: t, total: r.source.durationSec };
    input.setMode('menu');
    releaseLanes(r);
    void r.player.pause().catch(() => undefined);
    renderHud(r, t);
  }

  async function finishRun(r: Run, failed: boolean): Promise<void> {
    if (run !== r) return;
    const state = r.session.state;
    const grade = failed ? 'gagal' : r.session.grade();
    const counts = { ...state.counts };
    const practice = r.request.practice !== undefined;
    const playResult: PlayResult = {
      now: r.now,
      score: state.score,
      accuracy: state.accuracy,
      maxCombo: state.maxCombo,
      counts,
      grade,
      fullCombo: counts.meleset === 0,
      allPerfect: counts.bagus + counts.oke + counts.meleset === 0 && counts.sempurna > 0,
      assisted: r.assisted,
      isBest: null,
      saveError: null,
      record: null,
      practice,
    };
    phase.value = 'selesai';
    input.setMode('menu');
    releaseLanes(r);
    void platform.keepAwake(false).catch(() => undefined);
    void r.player.stop().catch(() => undefined);
    if (!practice && !failed) {
      const record = {
        songId: r.source.key,
        difficulty: r.request.difficulty,
        laneCount: r.request.laneCount,
        title: r.source.title,
        score: state.score,
        accuracy: state.accuracy,
        maxCombo: state.maxCombo,
        grade,
        fullCombo: playResult.fullCombo,
        allPerfect: playResult.allPerfect,
        counts,
        loadout: r.request.loadout,
        assisted: r.assisted,
        playedAt: Date.now(),
      };
      playResult.record = record;
      try {
        playResult.isBest = (await storage.putScore(record)).isBest;
      } catch (error) {
        playResult.saveError = pesanGalat(error);
      }
    }
    if (run !== r) return;
    result.value = playResult;
    renderer.setFrameProvider(null);
    if (practice) {
      showToast(TEKS_HASIL.latihanSelesai);
      popTo('detailLagu', [
        { id: 'menuUtama', params: undefined },
        { id: 'pustaka', params: undefined },
      ]);
      return;
    }
    replace('hasil');
  }

  // ───────────────────────────── input ─────────────────────────────

  function releaseLanes(r: Run): void {
    for (let lane = 0; lane < r.request.laneCount; lane++) renderer.setLanePressed(lane, false);
  }

  function onInput(e: InputEvent): void {
    const r = run;
    if (!r) return;
    if (e.type === 'action') {
      if (e.action === 'jeda') {
        if (phase.value === 'bermain') pause();
        else if (phase.value === 'jeda' && !jedaDialogOpen.value) void resume();
      } else if (e.action === 'skill' && phase.value === 'bermain') {
        activateSkill();
      }
      return;
    }
    if (phase.value !== 'bermain') return;
    const t = r.player.toSongTime(e.perfMs);
    if (e.type === 'lane-down') {
      renderer.setLanePressed(e.lane, true);
      r.session.press(e.lane, t);
    } else {
      renderer.setLanePressed(e.lane, false);
      r.session.release(e.lane, t);
    }
  }

  // ───────────────────────────── jalur frame ─────────────────────────────

  // Satu objek dipakai ulang tiap frame supaya jalur frame tidak membuat sampah memori.
  let frame: RenderFrame | null = null;

  const frameProvider: FrameProvider = (nowPerfMs) => {
    const r = run;
    if (!r) return null;
    let t = r.frozenT;
    if (phase.value === 'bermain') {
      input.pollGamepads();
      t = r.player.now();
      r.session.update(t);
      if (run !== r) return null;
      if (nowPerfMs - lastHudMs >= HUD_INTERVAL_MS) {
        lastHudMs = nowPerfMs;
        renderHud(r, t);
        watchSpotify(r, t, nowPerfMs);
        if (settings.value.graphics.showFps && nowPerfMs - fpsAt > 500) {
          fpsAt = nowPerfMs;
          fps.value = Math.round(renderer.stats().fps);
        }
      }
    }
    const beat = beatPosition(r.chart.beats, t);
    const out: RenderFrame = (frame ??= {
      songTime: 0,
      session: r.session.state,
      noteStatus: (i) => r.session.noteStatus(i),
      beatPhase: 0,
      barPhase: 0,
      musicEnergy: 0.5,
    });
    out.songTime = t + settings.value.audio.visualOffsetMs / 1000;
    out.session = r.session.state;
    out.noteStatus = (i) => r.session.noteStatus(i);
    out.beatPhase = beat.phase;
    out.barPhase = beatPosition(r.chart.downbeats, t).phase;
    out.musicEnergy = beat.index >= 0 ? (r.chart.energy[beat.index] ?? 0.5) : 0.5;
    return out;
  };

  function renderHud(r: Run, t: number): void {
    hud.value = buildHud(r.session.state, t, r.source.durationSec, SKILL_READY_ENERGY);
    if (phase.value === 'bermain') {
      if (r.isSpotify) banner.value = t < SPOTIFY_SYNC_SEC ? 'sinkron' : null;
      else banner.value = t < r.siapSampai ? 'siap' : null;
    } else {
      banner.value = null;
    }
  }

  /** Spotify berhenti dari luar (dijeda di aplikasi Spotify) menjeda permainan dengan pesan. */
  function watchSpotify(r: Run, t: number, nowMs: number): void {
    if (!r.isSpotify || t < SPOTIFY_SYNC_SEC + 0.5 || t > r.source.durationSec - 2) {
      r.stallSince = null;
      return;
    }
    if (r.player.playing) {
      r.stallSince = null;
      return;
    }
    r.stallSince ??= nowMs;
    if (nowMs - r.stallSince > SPOTIFY_STALL_MS) {
      pauseWithNotice(r, TEKS_JEDA.spotifyBerhenti);
    }
  }

  // ───────────────────────────── jeda dan lanjut ─────────────────────────────

  function pauseWithNotice(r: Run, message: string): void {
    pause();
    if (run === r) pauseNotice.value = message;
  }

  function pause(): void {
    const r = run;
    if (!r || phase.value !== 'bermain') return;
    const t = r.player.now();
    r.frozenT = t;
    r.pauseSnapshot = snapshotOf(r, t);
    phase.value = 'jeda';
    input.setMode('menu');
    releaseLanes(r);
    judgementPop.value = null;
    cheerPop.value = null;
    renderHud(r, t);
    void r.player.pause().catch(() => undefined);
  }

  async function startFresh(r: Run): Promise<void> {
    input.setMode('permainan');
    phase.value = 'bermain';
    if (!(r.isSpotify && r.playerStarted)) {
      await r.player.play(r.isSpotify ? 0 : leadInStart(r.chart.notes[0]?.t ?? 3));
    }
    r.playerStarted = true;
  }

  async function begin(): Promise<void> {
    const r = run;
    if (!r || phase.value !== 'siap') return;
    result.value = null;
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    input.setLaneCount(r.request.laneCount);
    input.setBindings(settings.value.controls);
    renderer.setFrameProvider(frameProvider);
    void platform.keepAwake(true).catch(() => undefined);
    try {
      if (r.startSnapshot) {
        r.pauseSnapshot = r.startSnapshot;
        phase.value = 'jeda';
        await resume();
      } else {
        await startFresh(r);
      }
    } catch (error) {
      if (run === r) pauseWithErrorOnStart(r, error);
    }
  }

  function pauseWithErrorOnStart(r: Run, error: unknown): void {
    phase.value = 'jeda';
    input.setMode('menu');
    r.pauseSnapshot ??= snapshotOf(r, Math.max(0, r.frozenT));
    pauseNotice.value = pesanGalat(error);
  }

  async function resume(): Promise<void> {
    const r = run;
    if (!r || phase.value !== 'jeda') return;
    const snapshot = r.pauseSnapshot;
    if (!snapshot) return;
    pauseNotice.value = null;
    autoplayBlocked.value = false;
    // Pemulihan dipakai juga untuk jeda biasa: nada sebelum titik jeda ditandai selesai dan tidak
    // dinilai. Penanda dibantu dijaga sendiri lewat r.assisted, bukan lewat sesi.
    r.session.restore(snapshot);
    r.frozenT = resumeFromSec(snapshot.t, !r.isSpotify);
    r.countdownToken += 1;
    const token = r.countdownToken;
    phase.value = 'hitung-mundur';
    renderHud(r, snapshot.t);
    for (const angka of [3, 2, 1]) {
      countdown.value = angka;
      if (!r.isSpotify) audio.playSfx('hitung');
      await wait(COUNTDOWN_STEP_MS);
      if (run !== r || r.countdownToken !== token || phase.value !== 'hitung-mundur') return;
    }
    countdown.value = null;
    try {
      await r.player.play(resumeFromSec(snapshot.t, !r.isSpotify));
    } catch (error) {
      if (run === r) pauseWithErrorOnStart(r, error);
      return;
    }
    if (run !== r || r.countdownToken !== token || phase.value !== 'hitung-mundur') return;
    r.playerStarted = true;
    input.setMode('permainan');
    phase.value = 'bermain';
  }

  function cancelCountdown(): void {
    const r = run;
    if (!r || phase.value !== 'hitung-mundur') return;
    r.countdownToken += 1;
    countdown.value = null;
    phase.value = 'jeda';
    void r.player.pause().catch(() => undefined);
  }

  async function restartFromCheckpoint(): Promise<void> {
    const r = run;
    if (!r || (phase.value !== 'jeda' && phase.value !== 'gagal')) return;
    if (!r.checkpoint) {
      await restartFromStart();
      return;
    }
    failInfo.value = null;
    r.assisted = true;
    r.pauseSnapshot = { ...r.checkpoint, assisted: true };
    phase.value = 'jeda';
    await resume();
  }

  /** Lagu diulang dari awal dengan sesi baru. Tidak ditandai dibantu. */
  async function restartFromStart(): Promise<void> {
    const r = run;
    if (!r || (phase.value !== 'jeda' && phase.value !== 'gagal')) return;
    failInfo.value = null;
    r.unsubscribe.forEach((u) => u());
    r.unsubscribe = [];
    r.session = createGameSession(r.config);
    r.assisted = false;
    r.checkpoint = null;
    hasCheckpoint.value = false;
    r.playerStarted = false;
    r.pauseSnapshot = null;
    r.frozenT = leadInStart(r.chart.notes[0]?.t ?? 3);
    wireRun(r);
    hud.value = HUD_AWAL;
    pauseNotice.value = null;
    await r.player.pause().catch(() => undefined);
    await startFresh(r);
  }

  async function continueAfterFail(): Promise<void> {
    await restartFromCheckpoint();
  }

  function showResultAfterFail(): void {
    const r = run;
    if (!r || phase.value !== 'gagal') return;
    void finishRun(r, true);
  }

  async function saveToSlot(slot: SaveSlotId): Promise<void> {
    const r = run;
    if (!r || !r.pauseSnapshot)
      throw new AppError('tidak-dikenal', 'Permainan harus dijeda dulu sebelum disimpan.');
    const saved: SavedGame = {
      song: r.request.song,
      title: r.source.title,
      difficulty: r.request.difficulty,
      laneCount: r.request.laneCount,
      loadout: r.request.loadout,
      snapshot: r.pauseSnapshot,
      savedAt: Date.now(),
    };
    await storage.saveGame(slot, saved);
  }

  function activateSkill(): void {
    const r = run;
    if (!r || phase.value !== 'bermain') return;
    const activated = r.session.activateSkill(r.player.now());
    if (activated) haptic('sedang');
  }

  async function activateAutoplay(): Promise<void> {
    const r = run;
    if (!r || !isSpotifyPlayer(r.player)) return;
    await r.player.activate();
    autoplayBlocked.value = false;
  }

  // ───────────────────────────── pembuangan ─────────────────────────────

  function disposeRun(): void {
    const r = run;
    run = null;
    if (judgementTimer) clearTimeout(judgementTimer);
    if (cheerTimer) clearTimeout(cheerTimer);
    if (endedTimer) clearTimeout(endedTimer);
    judgementTimer = cheerTimer = endedTimer = null;
    if (!r) return;
    r.countdownToken += 1;
    r.unsubscribe.forEach((u) => u());
    r.unsubscribe = [];
    renderer.setFrameProvider(null);
    releaseLanes(r);
    void r.player.stop().catch(() => undefined);
    r.player.dispose();
    input.setMode('menu');
    void platform.keepAwake(false).catch(() => undefined);
    platform.setAudioSessionMode('mandiri');
  }

  function exit(): void {
    disposeRun();
    resetGameView();
    nowPlaying.value = null;
  }

  function leaveToLibrary(): void {
    exit();
    popTo('pustaka', [
      { id: 'menuUtama', params: undefined },
      { id: 'pustaka', params: undefined },
    ]);
  }

  // ───────────────────────────── pemasangan ─────────────────────────────

  unsubscribeGlobal.push(input.on(onInput));
  unsubscribeGlobal.push(
    platform.onBackground(() => {
      if (settings.value.gameplay.autoPause) pause();
    }),
  );
  // Lajur terluar diperlebar sampai tepi layar: ibu jari di tepi tetap kena lajur (DESIGN.md, Ukuran sentuh).
  input.setTouchLayout(
    () => extendToEdges(renderer.laneScreenBounds()),
    () => renderer.gateScreenY(),
  );

  // Pengaturan cepat di menu jeda: kecepatan nada membangun ulang panggung, offset audio menggeser jam.
  let previousSpeed = settings.value.gameplay.noteSpeed;
  let previousOffset = settings.value.audio.audioOffsetMs;
  const stopSettingsWatch = effect(() => {
    const s = settings.value;
    const r = run;
    if (r && phase.value === 'jeda' && s.gameplay.noteSpeed !== previousSpeed) applyScene(r);
    if (
      r &&
      (phase.value === 'jeda' || phase.value === 'bermain') &&
      s.audio.audioOffsetMs !== previousOffset
    ) {
      r.player.nudge(s.audio.audioOffsetMs - previousOffset);
    }
    previousSpeed = s.gameplay.noteSpeed;
    previousOffset = s.audio.audioOffsetMs;
  });
  unsubscribeGlobal.push(stopSettingsWatch);

  return {
    prepare,
    begin,
    pause,
    resume,
    cancelCountdown,
    restartFromCheckpoint,
    restartFromStart,
    continueAfterFail,
    showResultAfterFail,
    saveToSlot,
    activateSkill,
    activateAutoplay,
    exit,
    hasRun: () => run !== null,
    leaveToLibrary,
    dispose() {
      exit();
      unsubscribeGlobal.forEach((u) => u());
    },
  };
}
