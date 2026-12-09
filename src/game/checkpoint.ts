import { AppError } from '../core/errors';
import type { ChartNote, NoteStatus, SessionSnapshot, SessionState } from '../core/types';

const NOTE_STATUSES: ReadonlySet<string> = new Set<NoteStatus>([
  'menunggu',
  'kena',
  'ditahan',
  'meleset',
  'selesai',
]);

const SNAPSHOT_MISMATCH = 'Simpanan permainan ini rusak atau tidak cocok dengan chart lagu ini.';

type SnapshotState = SessionSnapshot['state'];

function copyState(state: SessionState | SnapshotState, t: number): SnapshotState {
  return {
    score: state.score,
    combo: state.combo,
    maxCombo: state.maxCombo,
    multiplier: state.multiplier,
    multiplierProgress: state.multiplierProgress,
    energy: state.energy,
    life: state.life,
    counts: { ...state.counts },
    accuracy: state.accuracy,
    skillActive: state.skillActive,
    skillActiveUntil: state.skillActiveUntil,
    shieldCharges: state.shieldCharges,
    failed: state.failed,
    finished: state.finished,
    judgedCount: state.judgedCount,
    totalNotes: state.totalNotes,
    t,
  };
}

/**
 * Membuat snapshot yang bisa dilanjutkan dari titik t.
 *
 * Aturan lanjut (02-DESAIN-GAME bagian 13.2): hold yang sedang ditahan dianggap selesai di titik
 * itu, dan nada sebelum titik itu tidak dinilai lagi. Keduanya dicatat sebagai `selesai` di
 * snapshot karena posisi lajur yang ditahan tidak ikut disimpan.
 */
export function createSnapshot(input: {
  t: number;
  state: SessionState;
  notes: readonly ChartNote[];
  statuses: readonly NoteStatus[];
  assisted: boolean;
}): SessionSnapshot {
  const { t, state, notes, statuses, assisted } = input;
  const noteStatuses = statuses.map((status, i): NoteStatus => {
    if (status === 'ditahan') return 'selesai';
    if (status === 'menunggu' && (notes[i] as ChartNote).t < t) return 'selesai';
    return status;
  });
  return { version: 1, t, state: copyState(state, t), noteStatuses, assisted };
}

export function copySnapshot(s: SessionSnapshot): SessionSnapshot {
  return {
    version: 1,
    t: s.t,
    state: copyState(s.state, s.state.t),
    noteStatuses: [...s.noteStatuses],
    assisted: s.assisted,
  };
}

/** Memeriksa bentuk snapshot dari penyimpanan sebelum dipulihkan. */
export function validateSnapshot(s: SessionSnapshot, noteCount: number): void {
  const ok =
    typeof s === 'object' &&
    s !== null &&
    s.version === 1 &&
    Number.isFinite(s.t) &&
    typeof s.state === 'object' &&
    s.state !== null &&
    typeof s.state.counts === 'object' &&
    s.state.counts !== null &&
    Array.isArray(s.noteStatuses) &&
    s.noteStatuses.length === noteCount &&
    s.noteStatuses.every((status) => NOTE_STATUSES.has(status));
  if (!ok) throw new AppError('tidak-dikenal', SNAPSHOT_MISMATCH);
}
