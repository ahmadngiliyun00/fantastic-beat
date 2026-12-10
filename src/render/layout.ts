import type { ChartNote, LaneBounds, LaneCount, NoteStatus } from '../core/types';

// Tata letak jalur dalam satuan dunia Three.js. Gerbang di z = 0, nada datang dari z negatif.
export const LANE_WIDTH = 1;
export const TRACK_LENGTH = 30;
/** Jarak di belakang gerbang tempat nada meleset masih digambar sebelum hilang. */
export const PAST_DISTANCE = 3;
/** Panjang lantai di depan gerbang; cukup sampai tepi bawah layar potret yang sangat tinggi. */
export const FLOOR_FRONT = 8;
/** Waktu tampak nada = VISIBLE_TIME_BASE / noteSpeed detik. */
export const VISIBLE_TIME_BASE = 2.4;
export const CAMERA_FOV = 60;
/** Sudut elevasi kamera terhadap gerbang, derajat. */
export const CAMERA_ELEVATION_DEG = 30;
/** Posisi gerbang di layar dalam NDC (-1 bawah, 1 atas); -0,45 berarti sekitar 72% dari atas. */
export const GATE_NDC_Y = -0.45;

export function clampNoteSpeed(noteSpeed: number): number {
  if (!Number.isFinite(noteSpeed)) return 2;
  return Math.min(4, Math.max(1, noteSpeed));
}

export function visibleSeconds(noteSpeed: number): number {
  return VISIBLE_TIME_BASE / clampNoteSpeed(noteSpeed);
}

/** Satuan dunia per detik waktu-lagu. */
export function trackSpeed(noteSpeed: number): number {
  return TRACK_LENGTH / visibleSeconds(noteSpeed);
}

export function noteZ(noteTime: number, songTime: number, speed: number): number {
  return -(noteTime - songTime) * speed;
}

export function trackWidth(laneCount: LaneCount): number {
  return laneCount * LANE_WIDTH;
}

/** Posisi lajur di layar (0 paling kiri). Mode kidal mencerminkan urutan. */
export function lanePosition(lane: number, laneCount: LaneCount, leftHanded: boolean): number {
  return leftHanded ? laneCount - 1 - lane : lane;
}

export function positionCenterX(position: number, laneCount: LaneCount): number {
  return (position - (laneCount - 1) / 2) * LANE_WIDTH;
}

export function laneCenterX(lane: number, laneCount: LaneCount, leftHanded: boolean): number {
  return positionCenterX(lanePosition(lane, laneCount, leftHanded), laneCount);
}

/** Bagian lebar layar yang diisi jalur di garis gerbang. Potret lebih lebar karena panel HUD ada di atas. */
export function trackScreenFraction(aspect: number): number {
  return aspect < 1 ? 0.74 : 0.42;
}

export interface CameraPose {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

/**
 * Pose kamera permainan. Jarak dihitung analitis supaya lebar jalur di gerbang mengisi
 * trackScreenFraction(aspect) dari lebar layar dan gerbang tetap di GATE_NDC_Y.
 */
export function gameCameraPose(aspect: number, laneCount: LaneCount): CameraPose {
  const safeAspect = aspect > 0 && Number.isFinite(aspect) ? aspect : 1;
  const tanHalfFov = Math.tan(((CAMERA_FOV / 2) * Math.PI) / 180);
  const gateOffset = Math.atan(-GATE_NDC_Y * tanHalfFov);
  const elevation = (CAMERA_ELEVATION_DEG * Math.PI) / 180;
  const halfWidth = trackWidth(laneCount) / 2;
  const fraction = trackScreenFraction(safeAspect);
  const distance = halfWidth / (fraction * Math.cos(gateOffset) * safeAspect * tanHalfFov);
  const y = distance * Math.sin(elevation);
  const z = distance * Math.cos(elevation);
  // Arah pandang menunduk lebih landai dari arah ke gerbang sehingga gerbang berada di bawah tengah layar.
  const pitch = elevation - gateOffset;
  const ahead = 10;
  return {
    position: [0, y, z],
    target: [0, y - Math.tan(pitch) * ahead, z - ahead],
    fov: CAMERA_FOV,
  };
}

/** Mengubah NDC menjadi piksel relatif container. */
export function ndcToPixels(
  ndcX: number,
  ndcY: number,
  width: number,
  height: number,
): { x: number; y: number } {
  return { x: ((ndcX + 1) / 2) * width, y: ((1 - ndcY) / 2) * height };
}

/** Batas lajur urut posisi layar dari kiri ke kanan, dari daftar x tepi kiri sampai kanan (laneCount + 1 nilai). */
export function boundsFromEdges(edgesPx: readonly number[]): LaneBounds[] {
  const bounds: LaneBounds[] = [];
  for (let i = 0; i + 1 < edgesPx.length; i++) {
    bounds.push({ left: edgesPx[i] as number, right: edgesPx[i + 1] as number });
  }
  return bounds;
}

/** x dunia tepi lajur pada posisi layar 0 sampai laneCount. */
export function laneEdgesX(laneCount: LaneCount): number[] {
  const edges: number[] = [];
  for (let p = 0; p <= laneCount; p++) edges.push((p - laneCount / 2) * LANE_WIDTH);
  return edges;
}

/** Indeks pertama dengan nilai >= t pada array urut naik. */
export function lowerBound(sorted: ArrayLike<number>, t: number): number {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if ((sorted[mid] as number) < t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * Rentang indeks nada yang mungkin terlihat: kepala di [fromT, toT] atau hold yang ekornya masih
 * di jendela. maxDur adalah durasi hold terpanjang di chart. Mengembalikan [awal, akhir) setengah terbuka.
 */
export function visibleNoteRange(
  noteTimes: ArrayLike<number>,
  fromT: number,
  toT: number,
  maxDur: number,
): [number, number] {
  const start = lowerBound(noteTimes, fromT - Math.max(0, maxDur));
  let end = lowerBound(noteTimes, toT);
  while (end < noteTimes.length && (noteTimes[end] as number) <= toT) end++;
  return [start, Math.max(start, end)];
}

export type NoteLook = 'normal' | 'redup' | 'ditahan';

export interface NotePlacement {
  /** null bila kepala tidak digambar. */
  headZ: number | null;
  /** Rentang badan hold [zJauh, zDekat], null bila tidak ada badan. */
  body: [number, number] | null;
  look: NoteLook;
}

/**
 * Posisi kepala dan badan satu nada. Badan hold memendek saat ditahan karena ujung dekatnya
 * dikunci di gerbang. Nada meleset tetap bergerak melewati gerbang dengan tampilan redup.
 */
export function placeNote(
  note: Pick<ChartNote, 't' | 'dur'>,
  status: NoteStatus,
  songTime: number,
  speed: number,
): NotePlacement {
  const none: NotePlacement = { headZ: null, body: null, look: 'normal' };
  if (status === 'kena' && note.dur <= 0) return none;
  if (status === 'selesai') {
    // Hold yang dilepas terlalu awal juga berstatus selesai. Sisa badannya tetap tampil redup
    // sampai gerbang supaya pemain melihat bahwa ia melepas terlalu cepat.
    if (note.dur <= 0) return none;
    const tail = noteZ(note.t + note.dur, songTime, speed);
    const near = Math.min(0, noteZ(note.t, songTime, speed));
    const far = Math.max(tail, -TRACK_LENGTH);
    return near > far ? { headZ: null, body: [far, near], look: 'redup' } : none;
  }

  const look: NoteLook =
    status === 'meleset' || status === 'kena'
      ? 'redup'
      : status === 'ditahan'
        ? 'ditahan'
        : 'normal';
  const rawHead = noteZ(note.t, songTime, speed);
  const head = status === 'ditahan' ? 0 : rawHead;
  const headVisible = status !== 'kena' && head <= PAST_DISTANCE && head >= -TRACK_LENGTH;

  let body: [number, number] | null = null;
  if (note.dur > 0) {
    const tail = noteZ(note.t + note.dur, songTime, speed);
    const near = Math.min(head, PAST_DISTANCE);
    const far = Math.max(tail, -TRACK_LENGTH);
    if (near > far) body = [far, near];
  }
  if (!headVisible && body === null) return none;
  return { headZ: headVisible ? head : null, body, look };
}
