// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeCompositionAnalysis } from '../chart/fixtures';
import { createChartService } from '../chart';
import { DEFAULT_SETTINGS } from '../core/settings';
import type { FrameProvider, Services, SongPlayer } from '../core/services';
import type { InputEvent } from '../core/types';
import { createLoadoutService } from '../game/loadout';
import { createGameController, extendToEdges, type GameController } from './GameController';
import {
  autoplayBlocked,
  countdown,
  hasCheckpoint,
  hud,
  judgementPop,
  phase,
  result,
  resetGameView,
} from './gameState';
import { current, reset } from './router';
import { resetSceneCache } from './scene';
import { settings } from './state';
import type { PlayRequest, PrepStage } from './types';

const analysis = makeCompositionAnalysis({ bars: 24, offsetSec: 4 });

interface FakePlayer extends SongPlayer {
  time: number;
  calls: string[];
}

function fakePlayer(): FakePlayer {
  const player = {
    kind: 'buffer' as const,
    syncQuality: 'tepat' as const,
    durationSec: analysis.durationSec,
    playing: false,
    time: 0,
    calls: [] as string[],
    now() {
      return player.time;
    },
    toSongTime(perfMs: number) {
      return perfMs / 1000;
    },
    async play(from: number) {
      player.calls.push(`play:${from}`);
      player.playing = true;
      player.time = from;
    },
    async pause() {
      player.calls.push('pause');
      player.playing = false;
    },
    async stop() {
      player.calls.push('stop');
      player.playing = false;
    },
    setRate(rate: number) {
      player.calls.push(`rate:${rate}`);
    },
    nudge(ms: number) {
      player.calls.push(`nudge:${ms}`);
    },
    onEnded: () => () => undefined,
    dispose() {
      player.calls.push('dispose');
    },
  };
  return player;
}

interface Harness {
  controller: GameController;
  player: FakePlayer;
  provider: () => FrameProvider;
  emit: (e: InputEvent) => void;
  services: Services;
  saveGame: ReturnType<typeof vi.fn>;
  putScore: ReturnType<typeof vi.fn>;
  setScene: ReturnType<typeof vi.fn>;
  setMode: ReturnType<typeof vi.fn>;
  background: () => void;
}

function harness(): Harness {
  const player = fakePlayer();
  let listener: ((e: InputEvent) => void) | null = null;
  let provider: FrameProvider | null = null;
  let backgroundCb: () => void = () => undefined;
  const saveGame = vi.fn().mockResolvedValue(undefined);
  const putScore = vi.fn().mockResolvedValue({ isBest: true });
  const setScene = vi.fn();
  const setMode = vi.fn();
  const services = {
    platform: {
      haptic: vi.fn(),
      keepAwake: vi.fn().mockResolvedValue(undefined),
      setAudioSessionMode: vi.fn(),
      onBackground: (cb: () => void) => {
        backgroundCb = cb;
        return () => undefined;
      },
    },
    storage: {
      saveGame,
      putScore,
      listLocalSongs: vi.fn().mockResolvedValue([]),
    },
    audio: {
      createBufferPlayer: () => player,
      playSfx: vi.fn(),
    },
    songs: {
      list: () => [
        {
          id: 'uji',
          title: 'Lagu Uji',
          artist: 'Penguji',
          bpm: 120,
          durationSec: analysis.durationSec,
          stage: 'orbit-neon',
          levels: { mudah: 1, sedang: 2, sulit: 3, ahli: 4 },
          tutorial: false,
        },
      ],
      prepare: vi.fn(async (_id: string, onProgress?: (p: number) => void) => {
        onProgress?.(1);
        return { buffer: {} as AudioBuffer, analysis };
      }),
    },
    charts: createChartService(),
    analysis: {},
    loadouts: createLoadoutService(),
    input: {
      on: (cb: (e: InputEvent) => void) => {
        listener = cb;
        return () => undefined;
      },
      setMode,
      setLaneCount: vi.fn(),
      setBindings: vi.fn(),
      setTouchLayout: vi.fn(),
      pollGamepads: vi.fn(),
      attach: vi.fn(),
    },
    renderer: {
      setScene,
      setFrameProvider: (p: FrameProvider | null) => {
        provider = p;
      },
      onSessionEvent: vi.fn(),
      setLanePressed: vi.fn(),
      laneScreenBounds: () => [],
      gateScreenY: () => 600,
      stats: () => ({ fps: 60, drawCalls: 10, quality: 'sedang' }),
    },
    spotify: {},
  } as unknown as Services;
  const controller = createGameController(services);
  return {
    controller,
    player,
    provider: () => provider as FrameProvider,
    emit: (e) => listener?.(e),
    services,
    saveGame,
    putScore,
    setScene,
    setMode,
    background: () => backgroundCb(),
  };
}

const permintaan: PlayRequest = {
  song: { source: 'bawaan', id: 'uji' },
  difficulty: 'mudah',
  laneCount: 4,
  loadout: { characterId: 'nara', guitarId: 'komet' },
};

async function siapkan(h: Harness, request: PlayRequest = permintaan): Promise<PrepStage[]> {
  let tahap: PrepStage[] = [];
  const janji = h.controller.prepare(request, (s) => (tahap = s));
  // Persiapan menunggu satu frame gambar supaya tahap baru sempat tampil; jam palsu dimajukan.
  await vi.advanceTimersByTimeAsync(100);
  expect(await janji).toBe('selesai');
  return tahap;
}

beforeEach(() => {
  vi.useFakeTimers();
  resetGameView();
  resetSceneCache();
  result.value = null;
  // Tanpa gagal menyala di sebagian besar tes supaya lompatan waktu tidak menghabiskan Daya Panggung.
  settings.value = {
    ...DEFAULT_SETTINGS,
    gameplay: { ...DEFAULT_SETTINGS.gameplay, noFail: true },
  };
  reset({ id: 'permainan', params: undefined });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('prepare', () => {
  it('menyelesaikan semua tahap, memasang scene permainan, dan menunggu begin', async () => {
    const h = harness();
    const tahap = await siapkan(h);
    expect(tahap.map((t) => t.label)).toEqual(['Membuat audio', 'Menyusun nada', 'Siap']);
    expect(tahap.every((t) => t.state === 'selesai')).toBe(true);
    expect(h.setScene).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'permainan', stage: 'orbit-neon', noteSpeed: 2 }),
    );
    expect(phase.value).toBe('siap');
    expect(h.player.calls).toEqual([]);
  });

  it('menandai tahap gagal bila lagu bawaan tidak dikenal', async () => {
    const h = harness();
    let tahap: PrepStage[] = [];
    await expect(
      h.controller.prepare(
        { ...permintaan, song: { source: 'bawaan', id: 'tidak-ada' } },
        (s) => (tahap = s),
      ),
    ).rejects.toThrow('Lagu bawaan ini tidak ditemukan');
    expect(tahap.some((t) => t.state === 'gagal')).toBe(true);
    expect(phase.value).toBe('kosong');
  });

  it('dibatalkan lewat token tanpa membuat sesi', async () => {
    const h = harness();
    const token = { cancelled: true };
    const hasil = await h.controller.prepare(permintaan, () => undefined, token);
    expect(hasil).toBe('dibatalkan');
    expect(h.controller.hasRun()).toBe(false);
  });
});

describe('bermain', () => {
  it('begin memutar lagu dari lead-in dan beralih ke mode permainan', async () => {
    const h = harness();
    await siapkan(h);
    await h.controller.begin();
    expect(phase.value).toBe('bermain');
    expect(h.setMode).toHaveBeenCalledWith('permainan');
    expect(h.player.calls[0]).toMatch(/^play:/);
    expect(h.services.platform.keepAwake).toHaveBeenCalledWith(true);
  });

  it('tekanan tepat menilai dengan waktu lagu dari timestamp input dan memperbarui HUD', async () => {
    const h = harness();
    await siapkan(h);
    await h.controller.begin();
    const lajur0 = 1;
    // Nada pertama chart Mudah dicari lewat sesi yang sama: tekan semua lajur di waktu yang sama.
    h.player.time = 0;
    const provider = h.provider();
    provider(0);
    const first = h.services.charts.generate(analysis, {
      songId: 'bawaan:uji',
      title: 'Lagu Uji',
      artist: 'Penguji',
      durationSec: analysis.durationSec,
      difficulty: 'mudah',
      laneCount: 4,
    }).notes[0] as { t: number; lane: number };
    h.player.time = first.t;
    provider(1000);
    h.emit({ type: 'lane-down', lane: first.lane, perfMs: first.t * 1000, source: 'keyboard' });
    expect(judgementPop.value?.kind).toBe('sempurna');
    provider(1100);
    expect(hud.value.score).toBeGreaterThan(0);
    expect(hud.value.combo).toBe(1);
    expect(h.services.renderer.onSessionEvent).toHaveBeenCalled();
    void lajur0;
  });

  it('input lajur diabaikan di luar fase bermain', async () => {
    const h = harness();
    await siapkan(h);
    h.emit({ type: 'lane-down', lane: 0, perfMs: 1000, source: 'keyboard' });
    expect(judgementPop.value).toBeNull();
  });

  it('efek suara dan haptik mengikuti pengaturan', async () => {
    settings.value = {
      ...DEFAULT_SETTINGS,
      gameplay: { ...DEFAULT_SETTINGS.gameplay, hitSounds: true, haptics: true },
    };
    const h = harness();
    await siapkan(h);
    await h.controller.begin();
    h.provider()(0);
    const chart = h.services.charts.generate(analysis, {
      songId: 'bawaan:uji',
      title: 'Lagu Uji',
      artist: 'Penguji',
      durationSec: analysis.durationSec,
      difficulty: 'mudah',
      laneCount: 4,
    });
    const n = chart.notes[0] as { t: number; lane: number };
    h.player.time = n.t;
    h.provider()(500);
    h.emit({ type: 'lane-down', lane: n.lane, perfMs: n.t * 1000, source: 'keyboard' });
    expect(h.services.audio.playSfx).toHaveBeenCalledWith('ketuk', { lane: n.lane });
    expect(h.services.platform.haptic).toHaveBeenCalledWith('ringan');
  });

  it('efek suara mati secara bawaan', async () => {
    const h = harness();
    await siapkan(h);
    await h.controller.begin();
    h.provider()(0);
    h.emit({ type: 'lane-down', lane: 0, perfMs: 0, source: 'keyboard' });
    expect(h.services.audio.playSfx).not.toHaveBeenCalled();
  });
});

describe('jeda dan lanjut', () => {
  it('jeda membekukan jam dan lanjut menghitung 3, 2, 1 lalu memutar dari 2 detik sebelum titik jeda', async () => {
    const h = harness();
    await siapkan(h);
    await h.controller.begin();
    h.player.time = 20;
    h.provider()(0);
    h.controller.pause();
    expect(phase.value).toBe('jeda');
    expect(h.player.calls).toContain('pause');
    expect(h.setMode).toHaveBeenLastCalledWith('menu');

    const lanjut = h.controller.resume();
    await vi.advanceTimersByTimeAsync(0);
    expect(phase.value).toBe('hitung-mundur');
    expect(countdown.value).toBe(3);
    await vi.advanceTimersByTimeAsync(1000);
    expect(countdown.value).toBe(2);
    await vi.advanceTimersByTimeAsync(1000);
    expect(countdown.value).toBe(1);
    await vi.advanceTimersByTimeAsync(1000);
    await lanjut;
    expect(countdown.value).toBeNull();
    expect(phase.value).toBe('bermain');
    expect(h.player.calls.at(-1)).toBe('play:18');
    expect(h.setMode).toHaveBeenLastCalledWith('permainan');
  });

  it('membatalkan hitung mundur kembali ke menu jeda', async () => {
    const h = harness();
    await siapkan(h);
    await h.controller.begin();
    h.player.time = 20;
    h.provider()(0);
    h.controller.pause();
    void h.controller.resume();
    await vi.advanceTimersByTimeAsync(500);
    h.controller.cancelCountdown();
    expect(phase.value).toBe('jeda');
    expect(countdown.value).toBeNull();
    await vi.advanceTimersByTimeAsync(5000);
    expect(phase.value).toBe('jeda');
  });

  it('jeda otomatis saat aplikasi ke latar bila pengaturannya menyala', async () => {
    const h = harness();
    await siapkan(h);
    await h.controller.begin();
    h.background();
    expect(phase.value).toBe('jeda');
  });

  it('tidak menjeda saat aplikasi ke latar bila Jeda otomatis dimatikan', async () => {
    settings.value = {
      ...DEFAULT_SETTINGS,
      gameplay: { ...DEFAULT_SETTINGS.gameplay, autoPause: false },
    };
    const h = harness();
    await siapkan(h);
    await h.controller.begin();
    h.background();
    expect(phase.value).toBe('bermain');
  });

  it('aksi jeda dari input membuka dan menutup jeda', async () => {
    const h = harness();
    await siapkan(h);
    await h.controller.begin();
    h.emit({ type: 'action', action: 'jeda', perfMs: 0, source: 'keyboard' });
    expect(phase.value).toBe('jeda');
    h.emit({ type: 'action', action: 'jeda', perfMs: 0, source: 'keyboard' });
    await vi.advanceTimersByTimeAsync(0);
    expect(phase.value).toBe('hitung-mundur');
  });

  it('simpan menulis SavedGame dengan snapshot titik jeda', async () => {
    const h = harness();
    await siapkan(h);
    await h.controller.begin();
    h.player.time = 12;
    h.provider()(0);
    h.controller.pause();
    await h.controller.saveToSlot('slot-2');
    expect(h.saveGame).toHaveBeenCalledWith(
      'slot-2',
      expect.objectContaining({
        title: 'Lagu Uji',
        difficulty: 'mudah',
        laneCount: 4,
        snapshot: expect.objectContaining({ t: 12, assisted: false }),
      }),
    );
  });

  it('simpan ditolak saat permainan belum dijeda', async () => {
    const h = harness();
    await siapkan(h);
    await h.controller.begin();
    await expect(h.controller.saveToSlot('slot-1')).rejects.toThrow('dijeda');
  });
});

describe('selesai dan hasil', () => {
  function chartNotes(h: Harness) {
    return h.services.charts.generate(analysis, {
      songId: 'bawaan:uji',
      title: 'Lagu Uji',
      artist: 'Penguji',
      durationSec: analysis.durationSec,
      difficulty: 'mudah',
      laneCount: 4,
    }).notes;
  }

  it('lagu selesai menyimpan rekor dan berpindah ke Hasil', async () => {
    const h = harness();
    await siapkan(h);
    await h.controller.begin();
    for (const n of chartNotes(h)) {
      h.player.time = n.t;
      h.provider()(n.t * 1000);
      h.emit({ type: 'lane-down', lane: n.lane, perfMs: n.t * 1000, source: 'keyboard' });
      h.emit({ type: 'lane-up', lane: n.lane, perfMs: n.t * 1000 + 50, source: 'keyboard' });
    }
    h.player.time = analysis.durationSec + 5;
    h.provider()(1e7);
    await vi.advanceTimersByTimeAsync(10);
    expect(h.putScore).toHaveBeenCalledWith(
      expect.objectContaining({
        songId: 'bawaan:uji',
        difficulty: 'mudah',
        laneCount: 4,
        assisted: false,
      }),
    );
    expect(current.value?.id).toBe('hasil');
    expect(result.value?.isBest).toBe(true);
    expect(result.value?.counts.meleset).toBe(0);
    expect(result.value?.fullCombo).toBe(true);
    expect(result.value?.assisted).toBe(false);
  });

  it('galat menyimpan rekor tidak menahan layar Hasil', async () => {
    const h = harness();
    h.putScore.mockRejectedValueOnce(new Error('penuh'));
    await siapkan(h);
    await h.controller.begin();
    h.player.time = analysis.durationSec + 5;
    h.provider()(0);
    h.provider()(1e7);
    await vi.advanceTimersByTimeAsync(10);
    expect(current.value?.id).toBe('hasil');
    expect(result.value?.saveError).not.toBeNull();
    expect(result.value?.isBest).toBeNull();
  });

  it('Daya habis memicu Panggung padam dan Lihat hasil menampilkan peringkat Gagal tanpa rekor', async () => {
    settings.value = DEFAULT_SETTINGS;
    const h = harness();
    await siapkan(h, { ...permintaan, difficulty: 'sulit' });
    await h.controller.begin();
    h.player.time = analysis.durationSec * 0.5;
    h.provider()(0);
    h.provider()(100);
    expect(phase.value).toBe('gagal');
    h.controller.showResultAfterFail();
    await vi.advanceTimersByTimeAsync(10);
    expect(result.value?.grade).toBe('gagal');
    expect(h.putScore).not.toHaveBeenCalled();
    expect(current.value?.id).toBe('hasil');
  });

  it('Tanpa gagal menyelesaikan lagu walau semua nada meleset', async () => {
    settings.value = {
      ...DEFAULT_SETTINGS,
      gameplay: { ...DEFAULT_SETTINGS.gameplay, noFail: true },
    };
    const h = harness();
    await siapkan(h, { ...permintaan, difficulty: 'sulit' });
    await h.controller.begin();
    h.player.time = analysis.durationSec + 5;
    h.provider()(0);
    h.provider()(100);
    await vi.advanceTimersByTimeAsync(10);
    expect(phase.value).toBe('selesai');
    expect(current.value?.id).toBe('hasil');
  });
});

describe('checkpoint dan dibantu', () => {
  it('menyimpan checkpoint otomatis di awal bagian berikutnya', async () => {
    const h = harness();
    await siapkan(h);
    await h.controller.begin();
    const bagian2 = analysis.sections[1]?.t as number;
    h.player.time = bagian2 + 0.1;
    h.provider()(0);
    h.provider()(100);
    expect(hasCheckpoint.value).toBe(true);
    expect(h.saveGame).toHaveBeenCalledWith(
      'otomatis',
      expect.objectContaining({ snapshot: expect.objectContaining({ assisted: false }) }),
    );
  });

  it('tidak membuat checkpoint di awal lagu', async () => {
    const h = harness();
    await siapkan(h);
    await h.controller.begin();
    h.player.time = 0.5;
    h.provider()(0);
    h.provider()(100);
    expect(hasCheckpoint.value).toBe(false);
  });

  it('ulang dari checkpoint menandai dibantu pada hasil', async () => {
    const h = harness();
    await siapkan(h);
    await h.controller.begin();
    const bagian2 = analysis.sections[1]?.t as number;
    h.player.time = bagian2 + 0.1;
    h.provider()(0);
    h.provider()(100);
    h.controller.pause();
    const ulang = h.controller.restartFromCheckpoint();
    await vi.advanceTimersByTimeAsync(3100);
    await ulang;
    expect(phase.value).toBe('bermain');
    expect(h.player.calls.at(-1)).toBe(`play:${bagian2 - 2}`);
    h.player.time = analysis.durationSec + 5;
    h.provider()(1e7);
    h.provider()(1e7 + 100);
    await vi.advanceTimersByTimeAsync(10);
    expect(result.value?.assisted).toBe(true);
  });

  it('ulang dari awal tanpa checkpoint tidak menandai dibantu', async () => {
    const h = harness();
    await siapkan(h);
    await h.controller.begin();
    h.player.time = 10;
    h.provider()(0);
    h.controller.pause();
    await h.controller.restartFromCheckpoint();
    expect(phase.value).toBe('bermain');
    expect(hud.value.score).toBe(0);
    h.player.time = analysis.durationSec + 5;
    h.provider()(1e7);
    h.provider()(1e7 + 100);
    await vi.advanceTimersByTimeAsync(10);
    expect(result.value?.assisted).toBe(false);
  });

  it('melanjutkan simpanan memulihkan snapshot dan menandai dibantu', async () => {
    const h = harness();
    await siapkan(h);
    await h.controller.begin();
    h.player.time = 14;
    h.provider()(0);
    h.controller.pause();
    await h.controller.saveToSlot('slot-1');
    const saved = h.saveGame.mock.calls.at(-1)?.[1] as { snapshot: PlayRequest['resume'] };
    h.controller.exit();

    const h2 = harness();
    await siapkan(h2, { ...permintaan, resume: saved.snapshot });
    const mulai = h2.controller.begin();
    await vi.advanceTimersByTimeAsync(3100);
    await mulai;
    expect(phase.value).toBe('bermain');
    expect(h2.player.calls.at(-1)).toBe('play:12');
    h2.player.time = analysis.durationSec + 5;
    h2.provider()(0);
    h2.provider()(100);
    await vi.advanceTimersByTimeAsync(10);
    expect(result.value?.assisted).toBe(true);
  });
});

describe('latihan', () => {
  it('memutar dengan kecepatan pilihan, tanpa gagal, dan tidak menyimpan rekor', async () => {
    const h = harness();
    await siapkan(h, { ...permintaan, practice: { startSec: 10, rate: 0.75 } });
    expect(h.player.calls).toContain('rate:0.75');
    const mulai = h.controller.begin();
    await vi.advanceTimersByTimeAsync(3100);
    await mulai;
    expect(h.player.calls.at(-1)).toBe('play:8');
    h.player.time = analysis.durationSec + 5;
    h.provider()(0);
    h.provider()(100);
    await vi.advanceTimersByTimeAsync(10);
    expect(h.putScore).not.toHaveBeenCalled();
    expect(result.value?.practice).toBe(true);
  });
});

describe('exit', () => {
  it('membuang pemutar dan mengembalikan input ke mode menu', async () => {
    const h = harness();
    await siapkan(h);
    await h.controller.begin();
    h.controller.exit();
    expect(h.player.calls).toContain('dispose');
    expect(h.setMode).toHaveBeenLastCalledWith('menu');
    expect(h.controller.hasRun()).toBe(false);
    expect(phase.value).toBe('kosong');
  });

  it('autoplay yang ditahan hanya berlaku untuk pemutar Spotify', async () => {
    const h = harness();
    await siapkan(h);
    await h.controller.activateAutoplay();
    expect(autoplayBlocked.value).toBe(false);
  });
});

describe('extendToEdges', () => {
  it('melebarkan lajur terluar sampai tepi dan membiarkan lajur tengah', () => {
    const hasil = extendToEdges([
      { left: 50, right: 120 },
      { left: 120, right: 200 },
      { left: 200, right: 280 },
    ]);
    expect(hasil[0]?.left).toBe(Number.NEGATIVE_INFINITY);
    expect(hasil[0]?.right).toBe(120);
    expect(hasil[1]).toEqual({ left: 120, right: 200 });
    expect(hasil[2]?.right).toBe(Number.POSITIVE_INFINITY);
  });

  it('mengembalikan daftar kosong apa adanya', () => {
    expect(extendToEdges([])).toEqual([]);
  });
});
