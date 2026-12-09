import type { AudioService, BuiltinSongService } from '../core/services';
import type { BuiltinSongInfo, SongAnalysis } from '../core/types';
import { AppError } from '../core/errors';
import {
  defaultOfflineFactory,
  renderSynth,
  type OfflineContextFactory,
} from '../audio/synth/render';
import { SONGS } from './catalog';
import { buildSongAnalysis, songDurationSec, toSynthNotes } from './sequencer';
import { BUILTIN_ARTIST, type SongDefinition } from './types';

export interface BuiltinSongDeps {
  factory: OfflineContextFactory;
}

interface Prepared {
  buffer: AudioBuffer;
  analysis: SongAnalysis;
}

function infoOf(song: SongDefinition): BuiltinSongInfo {
  const composition = song.compose();
  return {
    id: song.id,
    title: song.title,
    artist: BUILTIN_ARTIST,
    bpm: composition.bpm,
    durationSec: buildSongAnalysis(composition).durationSec,
    stage: song.stage,
    levels: { ...song.levels },
    tutorial: song.tutorial,
  };
}

export function createBuiltinSongServiceWith(
  // AudioBuffer hasil OfflineAudioContext bisa diputar di konteks mana pun, jadi layanan audio
  // belum dipakai; parameter dipertahankan sesuai kontrak Lampiran A.
  _audio: AudioService,
  deps: BuiltinSongDeps,
): BuiltinSongService {
  let infos: BuiltinSongInfo[] | null = null;
  // Hanya lagu terakhir yang disimpan: satu lagu stereo 44,1 kHz sekitar 40 MB.
  let cached: { id: string; result: Promise<Prepared> } | null = null;

  const render = async (
    song: SongDefinition,
    onProgress?: (p: number) => void,
  ): Promise<Prepared> => {
    onProgress?.(0);
    const composition = song.compose();
    const analysis = buildSongAnalysis(composition);
    const buffer = await renderSynth(
      {
        notes: toSynthNotes(composition),
        durationSec: songDurationSec(composition),
        bpm: composition.bpm,
        tone: composition.tone,
        seed: song.seed,
        onProgress: (p) => onProgress?.(Math.min(1, Math.max(0, p))),
      },
      deps.factory,
    );
    return { buffer, analysis };
  };

  return {
    list() {
      infos ??= SONGS.map(infoOf);
      return infos.map((info) => ({ ...info, levels: { ...info.levels } }));
    },
    async prepare(id, onProgress) {
      const song = SONGS.find((s) => s.id === id);
      if (!song) {
        throw new AppError('tidak-dikenal', 'Lagu bawaan ini tidak ditemukan. Pilih lagu lain.');
      }
      if (cached?.id === id) {
        const result = await cached.result;
        onProgress?.(1);
        return result;
      }
      const entry = { id, result: render(song, onProgress) };
      cached = entry;
      try {
        return await entry.result;
      } catch (error) {
        if (cached === entry) cached = null;
        if (error instanceof AppError) throw error;
        throw new AppError(
          'tidak-dikenal',
          'Lagu bawaan gagal disiapkan. Tutup aplikasi lain yang berat, lalu coba lagi.',
          { cause: error },
        );
      }
    },
  };
}

export function createBuiltinSongService(audio: AudioService): BuiltinSongService {
  return createBuiltinSongServiceWith(audio, { factory: defaultOfflineFactory });
}
