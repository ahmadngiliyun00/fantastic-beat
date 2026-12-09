import type { AudioService, Metronome, PlatformService, SongPlayer } from '../core/services';
import type { SfxName } from '../core/types';
import { AppError } from '../core/errors';
import { clamp } from '../core/time';
import { latencyOf, readOutputStamp } from './clock';
import { createMetronomeCore } from './metronome';
import { createBufferPlayer } from './player';
import { laneToPan, playSynthSfx } from './sfx';

/** Ketergantungan lingkungan, dipisah agar layanan bisa diuji dengan konteks dan jam palsu. */
export interface AudioEnv {
  createContext(): AudioContext;
  perfNow(): number;
  setTimer(cb: () => void, ms: number): unknown;
  clearTimer(handle: unknown): void;
}

type AudioContextCtor = new (options?: AudioContextOptions) => AudioContext;

function findAudioContext(): AudioContextCtor | undefined {
  const scope = globalThis as typeof globalThis & {
    AudioContext?: AudioContextCtor;
    webkitAudioContext?: AudioContextCtor;
  };
  // Safari lama hanya menyediakan nama berawalan webkit.
  return scope.AudioContext ?? scope.webkitAudioContext;
}

export const browserAudioEnv: AudioEnv = {
  createContext() {
    const Ctor = findAudioContext();
    if (!Ctor) {
      throw new AppError(
        'audio-terkunci',
        'Browser ini tidak bisa memutar suara permainan. Coba browser lain yang lebih baru.',
      );
    }
    return new Ctor({ latencyHint: 'interactive' });
  },
  perfNow: () => performance.now(),
  setTimer: (cb, ms) => setInterval(cb, ms),
  clearTimer: (handle) => clearInterval(handle as ReturnType<typeof setInterval>),
};

const UNLOCK_FAILED =
  'Suara belum bisa dinyalakan. Ketuk layar sekali lagi, lalu pastikan mode senyap mati.';

export function createAudioServiceWith(platform: PlatformService, env: AudioEnv): AudioService {
  let ctx: AudioContext | null = null;
  let musicBus: GainNode | null = null;
  let sfxBus: GainNode | null = null;
  let volumes = { music: 0.9, sfx: 0.6 };
  let unlocking: Promise<void> | null = null;

  const applyVolumes = (): void => {
    if (musicBus) musicBus.gain.value = volumes.music;
    if (sfxBus) sfxBus.gain.value = volumes.sfx;
  };

  // Konteks dibuat sekali. Biasanya di unlock() pertama; bila dekode atau pemutar diminta lebih
  // dulu, konteks yang sama dibuat dalam keadaan tertangguh dan unlock() melanjutkannya.
  const ensureContext = (): AudioContext => {
    if (ctx) return ctx;
    let created: AudioContext;
    try {
      created = env.createContext();
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('audio-terkunci', UNLOCK_FAILED, { cause: error });
    }
    musicBus = created.createGain();
    sfxBus = created.createGain();
    musicBus.connect(created.destination);
    sfxBus.connect(created.destination);
    ctx = created;
    applyVolumes();
    return created;
  };

  // WebKit di iOS baru membuka jalur audio setelah ada bunyi yang dijadwalkan di dalam gesture.
  const primeOutput = (context: AudioContext): void => {
    const source = context.createBufferSource();
    source.buffer = context.createBuffer(1, 1, context.sampleRate || 44100);
    source.connect(context.destination);
    source.start(0);
  };

  const doUnlock = async (): Promise<void> => {
    const context = ensureContext();
    if (context.state !== 'running') {
      try {
        await context.resume();
      } catch (error) {
        throw new AppError('audio-terkunci', UNLOCK_FAILED, { cause: error });
      }
    }
    primeOutput(context);
  };

  return {
    get context() {
      return ctx;
    },
    unlock() {
      if (ctx?.state === 'running') return Promise.resolve();
      unlocking ??= doUnlock().finally(() => {
        unlocking = null;
      });
      return unlocking;
    },
    setVolumes(v) {
      volumes = { music: clamp(v.music, 0, 1), sfx: clamp(v.sfx, 0, 1) };
      applyVolumes();
    },
    setSessionMode(mode) {
      platform.setAudioSessionMode(mode);
    },
    async decode(data) {
      const context = ensureContext();
      try {
        // decodeAudioData melepas ArrayBuffer asli; salinan menjaga data pemanggil tetap utuh.
        return await context.decodeAudioData(data.slice(0));
      } catch (error) {
        throw new AppError(
          'audio-format',
          'Berkas audio ini tidak bisa dibaca. Coba berkas MP3, M4A, atau WAV lain.',
          { cause: error },
        );
      }
    },
    createBufferPlayer(buffer, opts): SongPlayer {
      const context = ensureContext();
      return createBufferPlayer(buffer, opts, {
        ctx: context,
        destination: musicBus as GainNode,
        perfNow: env.perfNow,
      });
    },
    playSfx(name: SfxName, opts) {
      if (!ctx || !sfxBus || ctx.state !== 'running') return;
      const volume = clamp(opts?.volume ?? 1, 0, 1);
      if (volumes.sfx <= 0 || volume <= 0) return;
      playSynthSfx(ctx, sfxBus, name, {
        when: ctx.currentTime,
        pan: laneToPan(opts?.lane),
        volume,
        accent: false,
      });
    },
    createMetronome(): Metronome {
      const context = ensureContext();
      return createMetronomeCore({
        currentTime: () => context.currentTime,
        perfNow: env.perfNow,
        stamp: () => readOutputStamp(context, env.perfNow()),
        // Klik lewat bus musik: kalibrasi mengukur jalur yang sama dengan lagu, dan tetap
        // terdengar walau volume efek dimatikan.
        click: (when, accent) =>
          playSynthSfx(context, musicBus as GainNode, 'metronom', {
            when,
            pan: 0,
            volume: 1,
            accent,
          }),
        setTimer: env.setTimer,
        clearTimer: env.clearTimer,
      });
    },
    outputLatencySec() {
      return ctx ? latencyOf(ctx) : 0;
    },
  };
}

export function createAudioService(platform: PlatformService): AudioService {
  return createAudioServiceWith(platform, browserAudioEnv);
}
