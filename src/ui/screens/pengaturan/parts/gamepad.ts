import { useEffect, useState } from 'preact/hooks';
import { BUTTON_PRESS_THRESHOLD } from '../../../../input/mapping';
import { TOMBOL_GAMEPAD_MAKS } from './kontrol';

// Pembacaan gamepad untuk layar Kontrol. InputService hanya menangkap tombol keyboard, jadi
// penangkapan tombol gamepad dibaca langsung dari Gamepad API.

function bacaGamepad(): Gamepad[] {
  try {
    const daftar = typeof navigator !== 'undefined' ? navigator.getGamepads?.() : undefined;
    return daftar ? Array.from(daftar).filter((g): g is Gamepad => g !== null) : [];
  } catch {
    // Konteks tanpa izin gamepad bisa melempar; dianggap tidak ada gamepad.
    return [];
  }
}

/** Nama gamepad pertama yang tersambung, atau null. Diperbarui saat gamepad dicolok atau dicabut. */
export function useNamaGamepad(): string | null {
  const [nama, setNama] = useState<string | null>(() => bacaGamepad()[0]?.id ?? null);
  useEffect(() => {
    const segarkan = (): void => setNama(bacaGamepad()[0]?.id ?? null);
    window.addEventListener('gamepadconnected', segarkan);
    window.addEventListener('gamepaddisconnected', segarkan);
    segarkan();
    return () => {
      window.removeEventListener('gamepadconnected', segarkan);
      window.removeEventListener('gamepaddisconnected', segarkan);
    };
  }, []);
  return nama;
}

/** Nama gamepad singkat untuk tampilan: bagian setelah "(" dipotong. */
export function ringkasNamaGamepad(id: string): string {
  const potong = id.split('(')[0]?.trim();
  return potong && potong.length > 0 ? potong : id;
}

/**
 * Menunggu satu tombol gamepad ditekan. Tombol yang sudah tertahan saat mulai diabaikan sampai
 * dilepas, supaya tekanan A yang membuka dialog tidak langsung tertangkap. Mengembalikan fungsi berhenti.
 */
export function tangkapTombolGamepad(onTombol: (indeks: number) => void): () => void {
  let berhenti = false;
  let bingkai = 0;
  const tertahan = new Set<number>();
  let awal = true;

  const putar = (): void => {
    if (berhenti) return;
    const pad = bacaGamepad()[0];
    if (pad) {
      const sekarang = new Set<number>();
      pad.buttons.forEach((b, i) => {
        if (i <= TOMBOL_GAMEPAD_MAKS && (b.pressed || b.value > BUTTON_PRESS_THRESHOLD)) {
          sekarang.add(i);
        }
      });
      if (!awal) {
        for (const i of sekarang) {
          if (!tertahan.has(i)) {
            berhenti = true;
            onTombol(i);
            return;
          }
        }
      }
      tertahan.clear();
      for (const i of sekarang) tertahan.add(i);
      awal = false;
    }
    bingkai = requestAnimationFrame(putar);
  };
  bingkai = requestAnimationFrame(putar);
  return () => {
    berhenti = true;
    cancelAnimationFrame(bingkai);
  };
}
