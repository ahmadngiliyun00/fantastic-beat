import type { Difficulty, StageId } from '../core/types';
import type { Composition } from './sequencer';

export const BUILTIN_ARTIST = 'Fantastic Beat';

export interface SongDefinition {
  id: string;
  title: string;
  stage: StageId;
  tutorial: boolean;
  /** Angka kesulitan 1 sampai 10 per tingkat untuk tampilan. */
  levels: Record<Difficulty, number>;
  /** Benih noise perkusi dan impuls reverb, agar render deterministik. */
  seed: number;
  compose(): Composition;
}
