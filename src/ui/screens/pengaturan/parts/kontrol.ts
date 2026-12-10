import type { Bindings } from '../../../../core/settings';
import type { KeySlot } from '../../../../input/mapping';

// Logika murni layar Kontrol: nama tombol untuk pemain dan tukar tombol gamepad.
// Tombol keyboard memakai findKeyConflict dan assignKey dari src/input/mapping.ts.

const NAMA_KODE: Readonly<Record<string, string>> = {
  Space: 'Spasi',
  Enter: 'Enter',
  NumpadEnter: 'Enter numpad',
  Escape: 'Esc',
  Tab: 'Tab',
  Backspace: 'Backspace',
  ShiftLeft: 'Shift kiri',
  ShiftRight: 'Shift kanan',
  ControlLeft: 'Ctrl kiri',
  ControlRight: 'Ctrl kanan',
  AltLeft: 'Alt kiri',
  AltRight: 'Alt kanan',
  ArrowUp: 'Panah atas',
  ArrowDown: 'Panah bawah',
  ArrowLeft: 'Panah kiri',
  ArrowRight: 'Panah kanan',
  Semicolon: ';',
  Comma: ',',
  Period: '.',
  Slash: '/',
  Quote: "'",
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  Minus: '-',
  Equal: '=',
  Backquote: '`',
};

/** KeyboardEvent.code menjadi nama yang dibaca pemain: "KeyD" menjadi "D", "Space" menjadi "Spasi". */
export function labelTombol(code: string): string {
  if (code === '') return 'Belum diatur';
  const khusus = NAMA_KODE[code];
  if (khusus) return khusus;
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^Digit[0-9]$/.test(code)) return code.slice(5);
  if (/^Numpad[0-9]$/.test(code)) return `Numpad ${code.slice(6)}`;
  return code;
}

const NAMA_GAMEPAD: Readonly<Record<number, string>> = {
  0: 'A',
  1: 'B',
  2: 'X',
  3: 'Y',
  4: 'LB',
  5: 'RB',
  6: 'LT',
  7: 'RT',
  8: 'Select',
  9: 'Start',
  10: 'L3',
  11: 'R3',
  12: 'D-pad atas',
  13: 'D-pad bawah',
  14: 'D-pad kiri',
  15: 'D-pad kanan',
  16: 'Home',
};

/** Indeks tombol pemetaan standar W3C menjadi nama di pegangan. */
export function labelTombolGamepad(index: number): string {
  return NAMA_GAMEPAD[index] ?? `Tombol ${index}`;
}

export type SlotGamepad =
  | { group: 'gamepadLanes4'; index: number }
  | { group: 'gamepadLanes5'; index: number }
  | { group: 'gamepadSkill' }
  | { group: 'gamepadJeda' };

function bacaTombol(b: Bindings, slot: SlotGamepad): number {
  if (slot.group === 'gamepadSkill') return b.gamepadSkill;
  if (slot.group === 'gamepadJeda') return b.gamepadJeda;
  return b[slot.group][slot.index] ?? -1;
}

function tulisTombol(b: Bindings, slot: SlotGamepad, tombol: number): Bindings {
  if (slot.group === 'gamepadSkill') return { ...b, gamepadSkill: tombol };
  if (slot.group === 'gamepadJeda') return { ...b, gamepadJeda: tombol };
  const daftar = [...b[slot.group]];
  daftar[slot.index] = tombol;
  return { ...b, [slot.group]: daftar };
}

function slotLajur(b: Bindings, group: 'gamepadLanes4' | 'gamepadLanes5'): SlotGamepad[] {
  return b[group].map((_, index) => ({ group, index }));
}

/** Slot yang aktif bersamaan dengan slot ini: lajur mode yang sama, skill, dan jeda. */
function slotSeMode(b: Bindings, slot: SlotGamepad): SlotGamepad[] {
  const aksi: SlotGamepad[] = [{ group: 'gamepadSkill' }, { group: 'gamepadJeda' }];
  if (slot.group === 'gamepadLanes4') return [...slotLajur(b, 'gamepadLanes4'), ...aksi];
  if (slot.group === 'gamepadLanes5') return [...slotLajur(b, 'gamepadLanes5'), ...aksi];
  return [...slotLajur(b, 'gamepadLanes4'), ...slotLajur(b, 'gamepadLanes5'), ...aksi];
}

function samaSlot(a: SlotGamepad, b: SlotGamepad): boolean {
  if (a.group !== b.group) return false;
  return 'index' in a && 'index' in b ? a.index === b.index : true;
}

/** Semua slot lain di mode yang sama yang sudah memakai tombol ini. */
export function cariBentrokGamepad(b: Bindings, slot: SlotGamepad, tombol: number): SlotGamepad[] {
  return slotSeMode(b, slot).filter((s) => !samaSlot(s, slot) && bacaTombol(b, s) === tombol);
}

/**
 * Memasang tombol ke slot. Slot yang bentrok menerima tombol lama slot ini (tukar), sehingga
 * daftar lajur tetap tanpa duplikat seperti yang disyaratkan migrateSettings.
 */
export function pasangTombolGamepad<T extends Bindings>(
  b: T,
  slot: SlotGamepad,
  tombol: number,
): T {
  const lama = bacaTombol(b, slot);
  let hasil: Bindings = tulisTombol(b, slot, tombol);
  for (const s of cariBentrokGamepad(b, slot, tombol)) hasil = tulisTombol(hasil, s, lama);
  return hasil as T;
}

const NAMA_AKSI: Readonly<Record<string, string>> = {
  skill: 'Skill',
  jeda: 'Jeda',
  gamepadSkill: 'Skill',
  gamepadJeda: 'Jeda',
};

/** Nama slot untuk pesan bentrok, contoh "lajur 2" atau "Skill". */
export function namaSlot(slot: KeySlot | SlotGamepad): string {
  const aksi = NAMA_AKSI[slot.group];
  if (aksi) return aksi;
  return `lajur ${('index' in slot ? slot.index : 0) + 1}`;
}

/** Tombol yang boleh ditangkap dari gamepad: pemetaan standar 0 sampai 31 (batas migrateSettings). */
export const TOMBOL_GAMEPAD_MAKS = 31;
