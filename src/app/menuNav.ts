import type { InputAction } from '../core/types';

// Navigasi fokus di menu dengan tombol panah dan D-pad (docs/03, Keyboard dan gamepad di menu).
// Tab dan Shift+Tab dibiarkan ke browser. Pemilihan arah memakai posisi di layar, bukan urutan DOM.

export type ArahFokus = 'atas' | 'bawah' | 'kiri' | 'kanan';

const FOKUSABLE =
  'a[href], button:not([disabled]):not([tabindex="-1"]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [role="tab"]:not([aria-disabled="true"]), [tabindex="0"]';

export interface Titik {
  x: number;
  y: number;
}

export function adalahArah(action: InputAction): action is ArahFokus {
  return action === 'atas' || action === 'bawah' || action === 'kiri' || action === 'kanan';
}

/**
 * Memilih indeks kandidat terdekat ke arah yang diminta. Sumbu utama harus bergerak searah, dan
 * penyimpangan sumbu silang dihitung dua kali supaya baris yang sejajar diutamakan.
 */
export function pilihTetangga(asal: Titik, kandidat: readonly Titik[], arah: ArahFokus): number {
  let terbaik = -1;
  let skorTerbaik = Infinity;
  kandidat.forEach((titik, i) => {
    const dx = titik.x - asal.x;
    const dy = titik.y - asal.y;
    let utama: number;
    let silang: number;
    if (arah === 'bawah') [utama, silang] = [dy, dx];
    else if (arah === 'atas') [utama, silang] = [-dy, dx];
    else if (arah === 'kanan') [utama, silang] = [dx, dy];
    else [utama, silang] = [-dx, dy];
    if (utama <= 1) return;
    const skor = utama + 2 * Math.abs(silang);
    if (skor < skorTerbaik) {
      skorTerbaik = skor;
      terbaik = i;
    }
  });
  return terbaik;
}

function terlihat(el: HTMLElement): boolean {
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0 && getComputedStyle(el).visibility !== 'hidden';
}

/** Memindahkan fokus dalam dialog teratas bila ada, kalau tidak dalam seluruh layar. */
export function pindahFokus(arah: ArahFokus, akar: ParentNode = document): boolean {
  const dialog = [...document.querySelectorAll<HTMLElement>('[role="dialog"]')].pop();
  const lingkup: ParentNode = dialog ?? akar;
  const semua = [...lingkup.querySelectorAll<HTMLElement>(FOKUSABLE)].filter(terlihat);
  if (semua.length === 0) return false;
  const aktif = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  if (!aktif || !semua.includes(aktif)) {
    semua[0]?.focus();
    return true;
  }
  const pusat = (el: HTMLElement): Titik => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };
  const lain = semua.filter((el) => el !== aktif);
  const index = pilihTetangga(pusat(aktif), lain.map(pusat), arah);
  if (index < 0) return false;
  lain[index]?.focus();
  return true;
}

/** Kontrol yang memakai tombol panah sendiri: fokus tidak dipindah saat sedang di sana. */
export function pakaiPanahSendiri(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.matches('input, select, textarea, [contenteditable="true"]')) return true;
  return target.closest('[role="tablist"], [role="radiogroup"]') !== null;
}
