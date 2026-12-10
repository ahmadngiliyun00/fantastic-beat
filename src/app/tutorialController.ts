import { signal, type ReadonlySignal } from '@preact/signals';
import type { FrameProvider, RenderFrame, Services, SongPlayer } from '../core/services';
import type { GameSession } from '../core/services';
import { beatPosition } from '../core/time';
import type { InputEvent, Loadout, SessionConfig, SessionEvent, SongAnalysis } from '../core/types';
import { createGameSession } from '../game/session';
import { pesanGalat } from '../ui/teks';
import { TEKS_TUTORIAL } from '../ui/teks/tutorial';
import { buildHud, cheerFor, timingOf } from './gameLogic';
import {
  banner,
  cheerPop,
  countdown,
  hud,
  judgementPop,
  nowPlaying,
  phase,
  resetGameView,
  skillName,
} from './gameState';
import { profile, settings, showToast } from './state';
import { LOADOUT_AWAL } from './startHook';
import { HUD_AWAL } from './types';
import { showScene } from './scene';
import {
  LAGU_TUTORIAL,
  LAJUR_TUTORIAL,
  adaBagan,
  aksiJatuhTempo,
  buatRencana,
  jadwalBot,
  type AksiBot,
  type RencanaLangkah,
} from './tutorialChart';
import {
  STATE_AWAL,
  STATS_AWAL,
  evaluateStep,
  jenisLangkah,
  reduce,
  type StepStats,
  type TutorialEvent,
  type TutorialState,
} from './tutorialSteps';

const HUD_INTERVAL_MS = 33;
const JUDGEMENT_MS = 400;
const CHEER_MS = 600;
/** Pemain tidak boleh menekan lajur selama demonstrasi hold, supaya nada bot tidak ikut terambil. */
const MARGIN_DEMO_SEC = 1.2;

export interface TutorialController {
  readonly state: ReadonlySignal<TutorialState>;
  readonly stats: ReadonlySignal<StepStats>;
  /** 0 sampai 1 saat lagu tutorial dirender. */
  readonly progress: ReadonlySignal<number>;
  readonly error: ReadonlySignal<string | null>;
  /** Lajur chart yang sedang tertekan, oleh pemain atau bot. */
  readonly lit: ReadonlySignal<readonly boolean[]>;
  /** true bila bot sedang menekan, supaya layar menampilkan tangan bayangan di perangkat sentuh. */
  readonly botMenekan: ReadonlySignal<boolean>;
  /** Merender lagu dan memulai langkah 1. Aman dipanggil ulang setelah galat. */
  load(): Promise<void>;
  send(event: TutorialEvent): void;
  pause(): void;
  resume(): void;
  /** Dipanggil saat dialog dibuka dan ditutup: langkah dijeda dan input permainan diabaikan. */
  tahan(aktif: boolean): void;
  activateSkill(): void;
  /** Menyimpan Profile.tutorialDone. true bila tersimpan atau sudah tersimpan. */
  tandaiSelesai(): Promise<boolean>;
  dispose(): void;
}

interface Putaran {
  rencana: RencanaLangkah;
  session: GameSession;
  jadwal: AksiBot[];
  kursor: number;
  playing: boolean;
  frozenT: number;
  unsubscribe: Array<() => void>;
  akhirDikirim: boolean;
}

interface Siap {
  analysis: SongAnalysis;
  player: SongPlayer;
  title: string;
  artist: string;
}

function lajurKosong(): boolean[] {
  return Array.from({ length: LAJUR_TUTORIAL }, () => false);
}

export function createTutorialController(services: Services): TutorialController {
  const { audio, input, loadouts, platform, renderer, songs, storage } = services;
  const state = signal<TutorialState>(STATE_AWAL);
  const stats = signal<StepStats>(STATS_AWAL);
  const progress = signal(0);
  const error = signal<string | null>(null);
  const lit = signal<readonly boolean[]>(lajurKosong());
  const botMenekan = signal(false);

  let siap: Siap | null = null;
  let putaran: Putaran | null = null;
  let disposed = false;
  let memuat = false;
  let popId = 0;
  let judgementTimer: ReturnType<typeof setTimeout> | null = null;
  let cheerTimer: ReturnType<typeof setTimeout> | null = null;
  let lastHudMs = 0;
  let selesaiTersimpan = false;
  let frame: RenderFrame | null = null;
  let generasi = 0;
  let tertahan = false;
  let dijedaOlehTahan = false;
  /** true selama penyedia frame yang hanya membaca gamepad (langkah 6) terpasang. */
  let pemantauGamepad = false;

  // ───────────────────────────── tampilan ─────────────────────────────

  function setLit(lajur: number, nyala: boolean): void {
    const next = [...lit.value];
    next[lajur] = nyala;
    lit.value = next;
  }

  function haptic(jenis: 'ringan' | 'sedang'): void {
    if (settings.value.gameplay.haptics) platform.haptic(jenis);
  }

  function sfx(nama: Parameters<typeof audio.playSfx>[0], lajur?: number): void {
    if (!settings.value.gameplay.hitSounds) return;
    audio.playSfx(nama, lajur === undefined ? undefined : { lane: lajur });
  }

  function tampilkanPenilaian(e: Extract<SessionEvent, { type: 'judgement' }>): void {
    popId += 1;
    judgementPop.value = {
      id: popId,
      kind: e.judgement.kind,
      timing: settings.value.gameplay.showEarlyLate ? timingOf(e.judgement) : null,
    };
    if (judgementTimer) clearTimeout(judgementTimer);
    judgementTimer = setTimeout(() => (judgementPop.value = null), JUDGEMENT_MS);
  }

  function tampilkanSemangat(teks: string): void {
    popId += 1;
    cheerPop.value = { id: popId, text: teks, tone: 'tonggak' };
    if (cheerTimer) clearTimeout(cheerTimer);
    cheerTimer = setTimeout(() => (cheerPop.value = null), CHEER_MS);
  }

  function lepasLajur(): void {
    for (let i = 0; i < LAJUR_TUTORIAL; i++) renderer.setLanePressed(i, false);
    lit.value = lajurKosong();
    botMenekan.value = false;
  }

  // ───────────────────────────── kejadian sesi ─────────────────────────────

  function onSessionEvent(r: Putaran, e: SessionEvent): void {
    if (putaran !== r) return;
    renderer.onSessionEvent(e);
    const { senyap, botIds } = r.rencana;
    switch (e.type) {
      case 'judgement': {
        const milikBot = botIds.has(e.judgement.noteId);
        if (!milikBot) {
          const sekarang = stats.value;
          const kena = e.judgement.kind !== 'meleset';
          stats.value = {
            ...sekarang,
            hits: sekarang.hits + (kena ? 1 : 0),
            misses: sekarang.misses + (kena ? 0 : 1),
          };
          haptic(kena ? 'ringan' : 'sedang');
        }
        if (!senyap) {
          tampilkanPenilaian(e);
          if (e.judgement.kind === 'meleset') sfx('meleset');
          else sfx('ketuk', e.judgement.lane);
        }
        break;
      }
      case 'hold-end':
        if (e.complete && !botIds.has(e.noteId)) {
          stats.value = { ...stats.value, holdsCompleted: stats.value.holdsCompleted + 1 };
        }
        break;
      case 'combo-milestone': {
        const teks = cheerFor(e.combo);
        if (teks && !senyap) tampilkanSemangat(teks);
        sfx('tonggak');
        break;
      }
      case 'skill-start':
        stats.value = { ...stats.value, skillUsed: true };
        sfx('skill');
        break;
      case 'finish':
        // Dipindah keluar dari update() supaya tampilan tidak berganti di tengah frame.
        setTimeout(() => selesaikanLangkah(r), 0);
        break;
      default:
        break;
    }
  }

  function selesaikanLangkah(r: Putaran): void {
    if (putaran !== r || r.akhirDikirim) return;
    r.akhirDikirim = true;
    lepasLajur();
    input.setMode('menu');
    phase.value = 'kosong';
    // Frame berikutnya bisa terlambat, jadi bola dipadamkan langsung di sini.
    hud.value = { ...hud.value, skillReady: false };
    send({ type: 'langkahSelesai', lulus: evaluateStep(state.value.step, stats.value) });
  }

  // ───────────────────────────── jalur frame ─────────────────────────────

  function perbaruiHud(r: Putaran, t: number): void {
    const { rencana, session } = r;
    const rentang = Math.max(1, rencana.endSec - rencana.startSec);
    // Pengenalan hanya ditonton, jadi skor dan combo milik bot tidak ditampilkan.
    const dasar = rencana.senyap
      ? HUD_AWAL
      : buildHud(session.state, t, rencana.chart.meta.durationSec, 100);
    hud.value = {
      ...dasar,
      // Setelah langkah selesai skill tidak bisa dipakai lagi, jadi bola tidak boleh tampil siap.
      skillReady: dasar.skillReady && !r.akhirDikirim,
      songProgress: Math.min(1, Math.max(0, (t - rencana.startSec) / rentang)),
    };
  }

  function jalankanBot(r: Putaran, t: number): void {
    const due = aksiJatuhTempo(r.jadwal, r.kursor, t);
    r.kursor = due.kursor;
    for (const aksi of due.aksi) {
      const tekan = aksi.jenis === 'tekan';
      if (tekan) r.session.press(aksi.lajur, aksi.t);
      else r.session.release(aksi.lajur, aksi.t);
      if (r.rencana.senyap) continue;
      renderer.setLanePressed(aksi.lajur, tekan);
      setLit(aksi.lajur, tekan);
      botMenekan.value = tekan;
    }
  }

  const frameProvider: FrameProvider = (nowPerfMs) => {
    const r = putaran;
    const kesiapan = siap;
    if (!r || !kesiapan) return null;
    // Gamepad dibaca juga saat jeda dan setelah langkah selesai, supaya tombol layar bisa ditekan.
    input.pollGamepads();
    let t = r.frozenT;
    if (r.playing) {
      t = kesiapan.player.now();
      jalankanBot(r, t);
      r.session.update(t);
      if (putaran !== r) return null;
      if (nowPerfMs - lastHudMs >= HUD_INTERVAL_MS) {
        lastHudMs = nowPerfMs;
        perbaruiHud(r, t);
      }
    }
    const { chart } = r.rencana;
    const ketukan = beatPosition(chart.beats, t);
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
    out.beatPhase = ketukan.phase;
    out.barPhase = beatPosition(chart.downbeats, t).phase;
    out.musicEnergy = ketukan.index >= 0 ? (chart.energy[ketukan.index] ?? 0.5) : 0.5;
    return out;
  };

  // ───────────────────────────── langkah ─────────────────────────────

  function bebaskanPutaran(): void {
    const r = putaran;
    putaran = null;
    if (judgementTimer) clearTimeout(judgementTimer);
    if (cheerTimer) clearTimeout(cheerTimer);
    judgementTimer = cheerTimer = null;
    judgementPop.value = null;
    cheerPop.value = null;
    if (pemantauGamepad) {
      pemantauGamepad = false;
      renderer.setFrameProvider(null);
    }
    if (!r) return;
    r.unsubscribe.forEach((u) => u());
    r.unsubscribe = [];
    renderer.setFrameProvider(null);
    lepasLajur();
  }

  function loadoutPemain(): Loadout {
    return profile.value?.loadout ?? LOADOUT_AWAL;
  }

  async function mulaiLangkah(step: TutorialState['step']): Promise<void> {
    const kesiapan = siap;
    bebaskanPutaran();
    stats.value = STATS_AWAL;
    hud.value = HUD_AWAL;
    if (!kesiapan) return;
    const milik = ++generasi;
    await kesiapan.player.pause().catch(() => undefined);
    // Langkah lain sudah dimulai atau tutorial ditutup selama menunggu pemutar berhenti.
    if (milik !== generasi || disposed) return;
    if (!adaBagan(step)) {
      // Langkah 6 tidak punya bagan: latar menu perayaan dan musik berhenti. Penyedia frame yang
      // selalu null membuat renderer kembali ke animasi menu sambil tetap membaca gamepad.
      renderer.setFrameProvider(() => {
        input.pollGamepads();
        return null;
      });
      pemantauGamepad = true;
      input.setMode('menu');
      phase.value = 'kosong';
      showScene(renderer, { kind: 'menu', stage: 'orbit-neon', mood: 'hasil' });
      return;
    }
    const loadout = loadoutPemain();
    const rencana = buatRencana(step, kesiapan.analysis, {
      title: kesiapan.title,
      artist: kesiapan.artist,
    });
    const dasar = loadouts.modifiers(loadout);
    const config: SessionConfig = {
      chart: rencana.chart,
      tolerance: 'santai',
      noFail: true,
      tutorial: true,
      modifiers: {
        ...dasar,
        energyGainMultiplier: dasar.energyGainMultiplier * rencana.faktorEnergi,
      },
    };
    const session = createGameSession(config);
    const r: Putaran = {
      rencana,
      session,
      jadwal: jadwalBot(rencana.chart, rencana.botIds),
      kursor: 0,
      playing: true,
      frozenT: rencana.startSec,
      unsubscribe: [],
      akhirDikirim: false,
    };
    r.unsubscribe.push(session.on((e) => onSessionEvent(r, e)));
    putaran = r;
    skillName.value =
      loadouts.characters().find((c) => c.id === loadout.characterId)?.active.name ?? '';
    nowPlaying.value = null;
    banner.value = null;
    countdown.value = null;
    perbaruiHud(r, rencana.startSec);
    showScene(renderer, {
      kind: 'permainan',
      stage: 'orbit-neon',
      chart: rencana.chart,
      loadout,
      noteSpeed: settings.value.gameplay.noteSpeed,
    });
    input.setLaneCount(LAJUR_TUTORIAL);
    input.setBindings(settings.value.controls);
    renderer.setFrameProvider(frameProvider);
    const coba = jenisLangkah(step) === 'coba';
    input.setMode(coba ? 'permainan' : 'menu');
    phase.value = coba ? 'bermain' : 'kosong';
    // Tombol yang fokus akan ikut tertekan oleh Enter (tombol skill), jadi fokus dilepas.
    if (coba && document.activeElement instanceof HTMLElement) document.activeElement.blur();
    void platform.keepAwake(true).catch(() => undefined);
    try {
      await kesiapan.player.play(rencana.startSec);
    } catch (err) {
      showToast(pesanGalat(err), 'galat');
    }
    // Lagu bisa baru siap ketika dialog sudah terbuka.
    if (tertahan && putaran === r && state.value.phase === 'berjalan') {
      dijedaOlehTahan = true;
      pause();
    }
  }

  function pause(): void {
    const r = putaran;
    const kesiapan = siap;
    if (!r || !kesiapan || state.value.phase !== 'berjalan' || !r.playing) return;
    r.frozenT = kesiapan.player.now();
    r.playing = false;
    lepasLajur();
    input.setMode('menu');
    phase.value = 'kosong';
    void kesiapan.player.pause().catch(() => undefined);
    send({ type: 'jeda' });
  }

  function resume(): void {
    const r = putaran;
    const kesiapan = siap;
    if (!r || !kesiapan || state.value.phase !== 'jeda') return;
    send({ type: 'lanjutJeda' });
    const coba = jenisLangkah(state.value.step) === 'coba';
    r.playing = true;
    input.setMode(coba ? 'permainan' : 'menu');
    phase.value = coba ? 'bermain' : 'kosong';
    if (coba && document.activeElement instanceof HTMLElement) document.activeElement.blur();
    void kesiapan.player.play(r.frozenT).catch((err: unknown) => {
      showToast(pesanGalat(err), 'galat');
    });
  }

  function tahan(aktif: boolean): void {
    if (aktif === tertahan) return;
    tertahan = aktif;
    if (aktif) {
      dijedaOlehTahan = state.value.phase === 'berjalan';
      pause();
    } else if (dijedaOlehTahan) {
      dijedaOlehTahan = false;
      resume();
    }
  }

  /** Aplikasi pindah ke belakang: lagu berhenti, juga saat langkah sudah selesai. */
  function sembunyikan(): void {
    if (state.value.phase === 'berjalan') {
      if (settings.value.gameplay.autoPause) pause();
      return;
    }
    const r = putaran;
    const kesiapan = siap;
    if (!r || !kesiapan || !r.playing) return;
    r.frozenT = kesiapan.player.now();
    r.playing = false;
    void kesiapan.player.pause().catch(() => undefined);
  }

  function activateSkill(): void {
    const r = putaran;
    const kesiapan = siap;
    if (!r || !kesiapan || !r.playing || state.value.phase !== 'berjalan') return;
    if (r.session.activateSkill(kesiapan.player.now())) haptic('sedang');
  }

  // ───────────────────────────── input ─────────────────────────────

  function pemainBolehMenekan(r: Putaran, t: number): boolean {
    if (jenisLangkah(state.value.step) !== 'coba' || !r.playing) return false;
    const mulai = r.rencana.pemainMulaiSec;
    // Langkah 4 diawali demonstrasi bot; tekanan pemain baru dihitung menjelang nada miliknya.
    return mulai !== null && (r.rencana.botIds.size === 0 || t >= mulai - MARGIN_DEMO_SEC);
  }

  function onInput(e: InputEvent): void {
    const r = putaran;
    const kesiapan = siap;
    if (!r || !kesiapan || tertahan) return;
    if (e.type === 'action') {
      if (e.action === 'jeda') {
        if (state.value.phase === 'berjalan') pause();
        else if (state.value.phase === 'jeda') resume();
      } else if (e.action === 'skill') {
        activateSkill();
      }
      return;
    }
    const t = kesiapan.player.toSongTime(e.perfMs);
    if (!pemainBolehMenekan(r, t)) return;
    const nyala = e.type === 'lane-down';
    renderer.setLanePressed(e.lane, nyala);
    setLit(e.lane, nyala);
    if (nyala) r.session.press(e.lane, t);
    else r.session.release(e.lane, t);
  }

  // ───────────────────────────── alur ─────────────────────────────

  function send(event: TutorialEvent): void {
    if (disposed) return;
    const sebelum = state.value;
    const sesudah = reduce(sebelum, event);
    if (sesudah === sebelum) return;
    state.value = sesudah;
    if (sesudah.run !== sebelum.run) {
      void mulaiLangkah(sesudah.step);
      if (sesudah.phase === 'selesai') void tandaiSelesai();
    }
  }

  async function load(): Promise<void> {
    if (disposed || memuat) return;
    if (state.value.phase === 'galat') send({ type: 'ulangiMuat' });
    if (state.value.phase !== 'memuat') return;
    memuat = true;
    error.value = null;
    progress.value = 0;
    try {
      const info = songs.list().find((s) => s.id === LAGU_TUTORIAL);
      const hasil = await songs.prepare(LAGU_TUTORIAL, (p) => {
        if (!disposed) progress.value = p;
      });
      if (disposed) return;
      const player = audio.createBufferPlayer(hasil.buffer, {
        audioOffsetMs: settings.value.audio.audioOffsetMs,
      });
      siap = {
        analysis: hasil.analysis,
        player,
        title: info?.title ?? 'Langkah Pertama',
        artist: info?.artist ?? 'Fantastic Beat',
      };
      send({ type: 'siap' });
    } catch (err) {
      if (disposed) return;
      error.value = pesanGalat(err);
      send({ type: 'galat' });
    } finally {
      memuat = false;
    }
  }

  async function tandaiSelesai(): Promise<boolean> {
    const pemain = profile.value;
    if (!pemain || selesaiTersimpan || pemain.tutorialDone) return true;
    const berikut = { ...pemain, tutorialDone: true };
    try {
      await storage.saveProfile(berikut);
      profile.value = berikut;
      selesaiTersimpan = true;
      return true;
    } catch (err) {
      console.error('Penanda tutorial tidak tersimpan', err);
      showToast(TEKS_TUTORIAL.galatSimpan, 'galat');
      return false;
    }
  }

  const berhenti = input.on(onInput);
  const lepasLatar = platform.onBackground(sembunyikan);

  return {
    state,
    stats,
    progress,
    error,
    lit,
    botMenekan,
    load,
    send,
    pause,
    resume,
    tahan,
    activateSkill,
    tandaiSelesai,
    dispose() {
      if (disposed) return;
      disposed = true;
      berhenti();
      lepasLatar();
      bebaskanPutaran();
      void platform.keepAwake(false).catch(() => undefined);
      const kesiapan = siap;
      siap = null;
      if (kesiapan) {
        void kesiapan.player.stop().catch(() => undefined);
        kesiapan.player.dispose();
      }
      input.setMode('menu');
      resetGameView();
    },
  };
}
