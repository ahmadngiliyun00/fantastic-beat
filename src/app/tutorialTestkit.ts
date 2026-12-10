// Layanan palsu untuk menguji pengendali dan layar Tutorial tanpa audio dan WebGL sungguhan.
// Hanya dipakai berkas tes; tidak diimpor kode produksi.
import { vi } from 'vitest';
import type { FrameProvider, Services, SongPlayer } from '../core/services';
import type { BuiltinSongInfo, InputEvent, SongAnalysis } from '../core/types';
import { createLoadoutService } from '../game/loadout';
import { SONGS } from '../songs/catalog';
import { buildSongAnalysis } from '../songs/sequencer';
import { hud } from './gameState';
import { aksiJatuhTempo, buatRencana, jadwalBot, type RencanaLangkah } from './tutorialChart';
import type { TutorialStep } from './tutorialSteps';

export const INFO_LAGU: BuiltinSongInfo = {
  id: 'langkah-pertama',
  title: 'Langkah Pertama',
  artist: 'Fantastic Beat',
  bpm: 92,
  durationSec: 62.5,
  stage: 'orbit-neon',
  levels: { mudah: 1, sedang: 2, sulit: 4, ahli: 6 },
  tutorial: true,
};

let analisisCache: SongAnalysis | null = null;

/** Analisis asli lagu Langkah Pertama dari komposisinya, tanpa merender audio. */
export function analisisLangkahPertama(): SongAnalysis {
  if (analisisCache) return analisisCache;
  const lagu = SONGS.find((s) => s.id === 'langkah-pertama');
  if (!lagu) throw new Error('Lagu langkah-pertama tidak ada di katalog.');
  analisisCache = buildSongAnalysis(lagu.compose());
  return analisisCache;
}

export interface PemutarPalsu extends SongPlayer {
  /** Waktu-lagu yang dikembalikan now(). Tes mengaturnya langsung. */
  time: number;
  isPlaying: boolean;
}

export function buatPemutarPalsu(): PemutarPalsu {
  const pemutar: PemutarPalsu = {
    kind: 'buffer',
    syncQuality: 'tepat',
    durationSec: 62.5,
    time: 0,
    isPlaying: false,
    get playing() {
      return pemutar.isPlaying;
    },
    now: () => pemutar.time,
    // Tes memberi timestamp input dalam ms sama dengan waktu-lagu x 1000.
    toSongTime: (perfMs: number) => perfMs / 1000,
    play: vi.fn(async (dari: number) => {
      pemutar.time = dari;
      pemutar.isPlaying = true;
    }),
    pause: vi.fn(async () => {
      pemutar.isPlaying = false;
    }),
    stop: vi.fn(async () => {
      pemutar.isPlaying = false;
    }),
    setRate: vi.fn(),
    nudge: vi.fn(),
    onEnded: () => () => undefined,
    dispose: vi.fn(),
  };
  return pemutar;
}

export interface LayananPalsu {
  services: Services;
  pemutar: PemutarPalsu;
  storage: { saveProfile: ReturnType<typeof vi.fn> };
  renderer: {
    setScene: ReturnType<typeof vi.fn>;
    setFrameProvider: ReturnType<typeof vi.fn>;
    setLanePressed: ReturnType<typeof vi.fn>;
    onSessionEvent: ReturnType<typeof vi.fn>;
    frame(): FrameProvider | null;
  };
  songs: { prepare: ReturnType<typeof vi.fn> };
  input: {
    setMode: ReturnType<typeof vi.fn>;
    pollGamepads: ReturnType<typeof vi.fn>;
    kirim(e: InputEvent): void;
  };
  platform: { mobile: boolean; keepAwake: ReturnType<typeof vi.fn>; keBelakang(): void };
}

export function buatLayananPalsu(opsi: { mobile?: boolean } = {}): LayananPalsu {
  const pemutar = buatPemutarPalsu();
  let penyedia: FrameProvider | null = null;
  const pendengar = new Set<(e: InputEvent) => void>();
  const storage = { saveProfile: vi.fn(async () => undefined) };
  const renderer = {
    setScene: vi.fn(),
    setFrameProvider: vi.fn((p: FrameProvider | null) => {
      penyedia = p;
    }),
    setLanePressed: vi.fn(),
    onSessionEvent: vi.fn(),
    laneScreenBounds: () => [
      { left: 100, right: 160 },
      { left: 160, right: 220 },
      { left: 220, right: 280 },
      { left: 280, right: 340 },
    ],
    gateScreenY: () => 600,
    frame: () => penyedia,
  };
  const songs = {
    list: () => [INFO_LAGU],
    prepare: vi.fn(async (_id: string, onProgress?: (p: number) => void) => {
      onProgress?.(0.5);
      onProgress?.(1);
      return { buffer: {} as AudioBuffer, analysis: analisisLangkahPertama() };
    }),
  };
  const input = {
    setMode: vi.fn(),
    setLaneCount: vi.fn(),
    setBindings: vi.fn(),
    pollGamepads: vi.fn(),
    on: (cb: (e: InputEvent) => void) => {
      pendengar.add(cb);
      return () => pendengar.delete(cb);
    },
    kirim(e: InputEvent) {
      for (const cb of [...pendengar]) cb(e);
    },
  };
  const pendengarLatar = new Set<() => void>();
  const platform = {
    mobile: opsi.mobile ?? false,
    haptic: vi.fn(),
    keepAwake: vi.fn(async () => undefined),
    onBackground: (cb: () => void) => {
      pendengarLatar.add(cb);
      return () => pendengarLatar.delete(cb);
    },
    keBelakang() {
      for (const cb of [...pendengarLatar]) cb();
    },
    os: 'web' as const,
  };
  const audio = {
    createBufferPlayer: vi.fn(() => pemutar),
    playSfx: vi.fn(),
  };
  const services = {
    storage,
    renderer,
    songs,
    input,
    platform,
    audio,
    loadouts: createLoadoutService(),
  } as unknown as Services;
  return { services, pemutar, storage, renderer, songs, input, platform };
}

export function rencanaUji(step: Exclude<TutorialStep, 6>): RencanaLangkah {
  return buatRencana(step, analisisLangkahPertama(), { title: 't', artist: 'a' });
}

/** Jam performance.now() tiruan; harus selalu maju seperti loop render sungguhan. */
let jamFrame = 0;

/** Maju waktu-lagu ke t lalu menjalankan satu frame. */
export function jalankanFrame(palsu: LayananPalsu, t: number): void {
  palsu.pemutar.time = t;
  jamFrame += 40;
  palsu.renderer.frame()?.(jamFrame);
}

export function tekanLajur(palsu: LayananPalsu, lane: number, t: number): void {
  palsu.input.kirim({ type: 'lane-down', lane, perfMs: t * 1000, source: 'keyboard' });
}

export function lepasLajur(palsu: LayananPalsu, lane: number, t: number): void {
  palsu.input.kirim({ type: 'lane-up', lane, perfMs: t * 1000, source: 'keyboard' });
}

/**
 * Memutar satu bagan sampai habis. Dengan pemain true, tiap nada milik pemain ditekan dan dilepas
 * tepat waktu lewat input, dan skill dipakai begitu bola energi penuh. true bila skill dipakai.
 */
export function mainkanBagan(
  palsu: LayananPalsu,
  step: Exclude<TutorialStep, 6>,
  opsi: { pemain?: boolean; skill?: boolean } = {},
): boolean {
  const r = rencanaUji(step);
  const aksi = jadwalBot(r.chart, new Set(r.pemainIds));
  let kursor = 0;
  let skillDipakai = false;
  for (let t = r.startSec; t <= r.endSec + 0.5; t += 0.01) {
    palsu.pemutar.time = t;
    if (opsi.pemain) {
      const due = aksiJatuhTempo(aksi, kursor, t);
      kursor = due.kursor;
      for (const a of due.aksi) {
        (a.jenis === 'tekan' ? tekanLajur : lepasLajur)(palsu, a.lajur, a.t);
      }
      if (opsi.skill !== false && !skillDipakai && hud.value.skillReady) {
        palsu.input.kirim({ type: 'action', action: 'skill', perfMs: 0, source: 'keyboard' });
        skillDipakai = true;
      }
    }
    jalankanFrame(palsu, t);
  }
  return skillDipakai;
}
