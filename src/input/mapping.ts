// Fungsi murni pemetaan input. Dipisah dari handler DOM supaya bisa diuji tanpa browser.
import type { Bindings } from '../core/settings';
import type { InputAction, InputEvent, LaneBounds, LaneCount } from '../core/types';

export type ControlBindings = Bindings & { leftHanded: boolean; touchZone: 'bawah' | 'penuh' };
export type InputMode = 'menu' | 'permainan';

/** Keadaan bersama yang dibaca handler keyboard, sentuh, dan gamepad saat event datang. */
export interface InputContext {
  mode(): InputMode;
  laneCount(): LaneCount;
  bindings(): ControlBindings;
  emit(event: InputEvent): void;
}

/**
 * Jarak px di atas garis gerbang yang masih dihitung zona sentuh bawah. Jari pemain sering
 * mendarat sedikit di atas gerbang saat mengejar kristal, jadi zona tidak dipotong tepat di gerbang.
 */
export const TOUCH_ZONE_MARGIN_PX = 48;

/** Ambang stik analog untuk dianggap ditekan, dengan histeresis supaya tidak berkedip di batas. */
export const STICK_PRESS_THRESHOLD = 0.6;
export const STICK_RELEASE_THRESHOLD = 0.4;

/** Nilai tombol analog (LT dan RT) yang dianggap ditekan. */
export const BUTTON_PRESS_THRESHOLD = 0.5;

/** Indeks tombol pemetaan standar W3C yang dipakai di menu. */
export const GAMEPAD_STANDARD = {
  a: 0,
  b: 1,
  start: 9,
  dpadUp: 12,
  dpadDown: 13,
  dpadLeft: 14,
  dpadRight: 15,
} as const;

const MENU_KEYS: Readonly<Record<string, InputAction>> = {
  ArrowUp: 'atas',
  ArrowDown: 'bawah',
  ArrowLeft: 'kiri',
  ArrowRight: 'kanan',
  Enter: 'pilih',
  NumpadEnter: 'pilih',
  Space: 'pilih',
  Escape: 'kembali',
  Backspace: 'kembali',
};

const MENU_GAMEPAD_BUTTONS: Readonly<Record<number, InputAction>> = {
  [GAMEPAD_STANDARD.a]: 'pilih',
  [GAMEPAD_STANDARD.b]: 'kembali',
  [GAMEPAD_STANDARD.start]: 'jeda',
  [GAMEPAD_STANDARD.dpadUp]: 'atas',
  [GAMEPAD_STANDARD.dpadDown]: 'bawah',
  [GAMEPAD_STANDARD.dpadLeft]: 'kiri',
  [GAMEPAD_STANDARD.dpadRight]: 'kanan',
};

/**
 * Renderer mencerminkan posisi lajur di mode kidal, jadi kontrol ke-i dari kiri harus memicu
 * lajur yang tampil ke-i dari kiri, yaitu lajur chart laneCount - 1 - i.
 */
export function mirrorLane(index: number, laneCount: number, leftHanded: boolean): number {
  return leftHanded ? laneCount - 1 - index : index;
}

export function laneKeys(bindings: Bindings, laneCount: LaneCount): readonly string[] {
  return laneCount === 5 ? bindings.lanes5 : bindings.lanes4;
}

export function laneButtons(bindings: Bindings, laneCount: LaneCount): readonly number[] {
  return laneCount === 5 ? bindings.gamepadLanes5 : bindings.gamepadLanes4;
}

/** Lajur chart untuk tombol keyboard di mode permainan, atau null bila tombol bukan tombol lajur. */
export function keyToLane(
  code: string,
  bindings: ControlBindings,
  laneCount: LaneCount,
): number | null {
  const keys = laneKeys(bindings, laneCount);
  const index = keys.indexOf(code);
  if (index < 0 || index >= laneCount) return null;
  return mirrorLane(index, laneCount, bindings.leftHanded);
}

/** Aksi keyboard di mode permainan selain lajur. */
export function gameKeyAction(code: string, bindings: Bindings): InputAction | null {
  if (bindings.skill.includes(code)) return 'skill';
  if (bindings.jeda.includes(code)) return 'jeda';
  return null;
}

/**
 * Aksi keyboard di mode menu. Escape tetap berarti kembali walau terikat ke jeda, sedangkan
 * tombol jeda lain (default P) memancarkan jeda.
 */
export function menuKeyAction(code: string, bindings: Bindings): InputAction | null {
  const fixed = MENU_KEYS[code];
  if (fixed) return fixed;
  if (bindings.jeda.includes(code)) return 'jeda';
  return null;
}

/** Lajur chart untuk tombol gamepad di mode permainan. */
export function buttonToLane(
  button: number,
  bindings: ControlBindings,
  laneCount: LaneCount,
): number | null {
  const index = laneButtons(bindings, laneCount).indexOf(button);
  if (index < 0 || index >= laneCount) return null;
  return mirrorLane(index, laneCount, bindings.leftHanded);
}

export function gameButtonAction(button: number, bindings: Bindings): InputAction | null {
  if (button === bindings.gamepadSkill) return 'skill';
  if (button === bindings.gamepadJeda) return 'jeda';
  return null;
}

export function menuButtonAction(button: number): InputAction | null {
  return MENU_GAMEPAD_BUTTONS[button] ?? null;
}

/**
 * Lajur chart di titik sentuh. x dan y px relatif terhadap elemen; bounds menurut posisi layar
 * dari kiri ke kanan (seperti renderer.laneScreenBounds), sehingga mode kidal dicerminkan di sini.
 */
export function laneAtPoint(
  x: number,
  y: number,
  bounds: readonly LaneBounds[],
  gateY: number,
  touchZone: 'bawah' | 'penuh',
  leftHanded: boolean,
): number | null {
  if (touchZone === 'bawah' && y < gateY - TOUCH_ZONE_MARGIN_PX) return null;
  const index = bounds.findIndex((b) => x >= b.left && x < b.right);
  if (index < 0) return null;
  return mirrorLane(index, bounds.length, leftHanded);
}

// ─────────────────────────── bentrok tombol ───────────────────────────

export type KeyGroup = 'lanes4' | 'lanes5' | 'skill' | 'jeda';
export interface KeySlot {
  group: KeyGroup;
  index: number;
}

/** Kelompok yang aktif bersamaan; lanes4 dan lanes5 tidak pernah dipakai di saat yang sama. */
function groupsSharingMode(group: KeyGroup): readonly KeyGroup[] {
  switch (group) {
    case 'lanes4':
      return ['lanes4', 'skill', 'jeda'];
    case 'lanes5':
      return ['lanes5', 'skill', 'jeda'];
    default:
      return ['lanes4', 'lanes5', 'skill', 'jeda'];
  }
}

function sameSlot(a: KeySlot, b: KeySlot): boolean {
  return a.group === b.group && a.index === b.index;
}

/**
 * Semua slot lain di mode yang sama yang sudah memakai code. Tombol skill dan jeda bisa bentrok
 * dengan lanes4 dan lanes5 sekaligus, jadi hasilnya bisa lebih dari satu.
 */
export function findKeyConflicts(bindings: Bindings, slot: KeySlot, code: string): KeySlot[] {
  if (code === '') return [];
  const found: KeySlot[] = [];
  for (const group of groupsSharingMode(slot.group)) {
    bindings[group].forEach((existing, index) => {
      if (existing === code && !sameSlot({ group, index }, slot)) found.push({ group, index });
    });
  }
  return found;
}

/**
 * Slot pertama yang bentrok, atau null. Dipakai layar Pengaturan untuk menampilkan bentrok lalu
 * menawarkan tukar atau batal sebelum tombol baru disimpan.
 */
export function findKeyConflict(bindings: Bindings, slot: KeySlot, code: string): KeySlot | null {
  return findKeyConflicts(bindings, slot, code)[0] ?? null;
}

/** Semua pasangan slot yang memakai tombol sama di mode yang sama. */
export function listKeyConflicts(bindings: Bindings): Array<[KeySlot, KeySlot]> {
  const groups: KeyGroup[] = ['lanes4', 'lanes5', 'skill', 'jeda'];
  const slots: KeySlot[] = groups.flatMap((group) =>
    bindings[group].map((_, index) => ({ group, index })),
  );
  const pairs: Array<[KeySlot, KeySlot]> = [];
  for (let i = 0; i < slots.length; i++) {
    for (let j = i + 1; j < slots.length; j++) {
      const a = slots[i] as KeySlot;
      const b = slots[j] as KeySlot;
      if (!groupsSharingMode(a.group).includes(b.group)) continue;
      const code = bindings[a.group][a.index];
      if (code !== '' && code === bindings[b.group][b.index]) pairs.push([a, b]);
    }
  }
  return pairs;
}

/**
 * Bindings baru dengan code di slot (pilihan "tukar"). Setiap slot yang bentrok menerima tombol
 * lama slot ini. Objek masukan tidak diubah.
 */
export function assignKey<T extends Bindings>(bindings: T, slot: KeySlot, code: string): T {
  const conflicts = findKeyConflicts(bindings, slot, code);
  const previous = bindings[slot.group][slot.index];
  const next: T = {
    ...bindings,
    lanes4: [...bindings.lanes4],
    lanes5: [...bindings.lanes5],
    skill: [...bindings.skill],
    jeda: [...bindings.jeda],
  };
  next[slot.group][slot.index] = code;
  if (previous !== undefined) {
    for (const c of conflicts) next[c.group][c.index] = previous;
    return next;
  }
  // Slot baru (misalnya tombol skill tambahan) tidak punya tombol lama untuk ditukar. Di daftar
  // skill dan jeda tombolnya dilepas; daftar lajur harus tetap sepanjang jumlah lajur, jadi slotnya
  // dikosongkan dan layar Pengaturan menampilkannya sebagai belum diatur. Dihapus dari indeks
  // terbesar supaya indeks lain di daftar yang sama tidak bergeser.
  const ordered = [...conflicts].sort((a, b) => b.index - a.index);
  for (const c of ordered) {
    if (c.group === 'skill' || c.group === 'jeda') next[c.group].splice(c.index, 1);
    else next[c.group][c.index] = '';
  }
  return next;
}
