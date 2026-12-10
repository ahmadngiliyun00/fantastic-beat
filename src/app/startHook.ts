import { DIFFICULTIES, type Difficulty, type LaneCount, type Loadout } from '../core/types';
import type { PlayRequest } from './types';

/** Loadout awal profil baru: Nara dengan gitar Komet (docs/03 bagian 3). */
export const LOADOUT_AWAL: Loadout = { characterId: 'nara', guitarId: 'komet' };

/**
 * Kait uji untuk pengembangan dan uji end-to-end: ?mulai=bawaan:orbit-neon&tingkat=mudah&lajur=4
 * masuk ke permainan setelah layar Judul. Hanya lagu bawaan dan lokal yang bisa dimulai lewat kait ini,
 * karena lagu Spotify butuh login dan persiapan ketukan.
 */
export function parseStartHook(
  search: string,
  loadout: Loadout = LOADOUT_AWAL,
): PlayRequest | null {
  const params = new URLSearchParams(search);
  const mulai = params.get('mulai');
  if (!mulai) return null;
  const pisah = mulai.indexOf(':');
  if (pisah <= 0 || pisah === mulai.length - 1) return null;
  const sumber = mulai.slice(0, pisah);
  const id = mulai.slice(pisah + 1);
  if (sumber !== 'bawaan' && sumber !== 'lokal') return null;

  const tingkat = params.get('tingkat');
  const difficulty: Difficulty = DIFFICULTIES.includes(tingkat as Difficulty)
    ? (tingkat as Difficulty)
    : 'mudah';
  const laneCount: LaneCount = params.get('lajur') === '5' ? 5 : 4;
  return { song: { source: sumber, id }, difficulty, laneCount, loadout };
}
