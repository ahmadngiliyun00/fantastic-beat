import { describe, expect, it } from 'vitest';
import { OfflineAudioContext as NodeOffline } from 'node-web-audio-api';
import type { AudioService } from '../core/services';
import { AppError } from '../core/errors';
import { DIFFICULTIES } from '../core/types';
import type { OfflineContextFactory } from '../audio/synth/render';
import { createBuiltinSongService, createBuiltinSongServiceWith } from './index';

const nodeFactory: OfflineContextFactory = (channels, length, sampleRate) =>
  new NodeOffline(channels, length, sampleRate) as unknown as OfflineAudioContext;

const audio = { context: null } as unknown as AudioService;

describe('layanan lagu bawaan', () => {
  it('daftar lima lagu sesuai 02-DESAIN-GAME bagian 12', () => {
    const list = createBuiltinSongService(audio).list();
    expect(list.map((s) => [s.id, s.bpm, s.stage])).toEqual([
      ['langkah-pertama', 92, 'orbit-neon'],
      ['orbit-neon', 118, 'orbit-neon'],
      ['planet-xylo', 104, 'planet-xylo'],
      ['badai-listrik', 128, 'badai-listrik'],
      ['hujan-meteor', 150, 'badai-listrik'],
    ]);
    for (const song of list) {
      expect(song.artist).toBe('Fantastic Beat');
      expect(song.title.length).toBeGreaterThan(0);
      for (const d of DIFFICULTIES) {
        expect(song.levels[d]).toBeGreaterThanOrEqual(1);
        expect(song.levels[d]).toBeLessThanOrEqual(10);
      }
    }
    expect(list.filter((s) => s.tutorial).map((s) => s.id)).toEqual(['langkah-pertama']);
  });

  it('daftar mengembalikan salinan agar pemanggil tidak mengubah katalog', () => {
    const service = createBuiltinSongService(audio);
    const first = service.list();
    first[0]!.levels.mudah = 99;
    expect(service.list()[0]!.levels.mudah).not.toBe(99);
  });

  it('id tidak dikenal ditolak dengan AppError berpesan Indonesia', async () => {
    const service = createBuiltinSongServiceWith(audio, { factory: nodeFactory });
    const error = await service.prepare('tidak-ada').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).message).toMatch(/lagu/i);
  });

  it('prepare merender lagu penuh dan mengembalikan analisis komposisi', async () => {
    const service = createBuiltinSongServiceWith(audio, { factory: nodeFactory });
    const progress: number[] = [];
    const started = performance.now();
    const { buffer, analysis } = await service.prepare('langkah-pertama', (p) => progress.push(p));
    const elapsedMs = performance.now() - started;
    // Dicetak agar waktu render Node bisa dicatat; target browser diukur di T16.
    console.info(`render penuh langkah-pertama di Node: ${Math.round(elapsedMs)} ms`);

    expect(buffer.numberOfChannels).toBe(2);
    expect(buffer.sampleRate).toBe(44100);
    expect(buffer.duration).toBeCloseTo(analysis.durationSec, 2);
    expect(analysis.origin).toBe('komposisi');
    expect(analysis.tempo).toEqual([{ t: 0, bpm: 92 }]);
    const info = service.list()[0]!;
    expect(info.durationSec).toBeCloseTo(analysis.durationSec, 6);

    expect(progress[0]).toBe(0);
    expect(progress.at(-1)).toBe(1);
    for (let i = 1; i < progress.length; i++) {
      expect(progress[i]!).toBeGreaterThanOrEqual(progress[i - 1]!);
    }

    // Hasil disimpan: persiapan ulang lagu yang sama tidak merender lagi.
    const again = await service.prepare('langkah-pertama');
    expect(again.buffer).toBe(buffer);
  }, 120_000);
});
