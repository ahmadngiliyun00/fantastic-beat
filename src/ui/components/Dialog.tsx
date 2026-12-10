import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { registerBack } from '../../app/router';
import { TEKS_UMUM } from '../teks';
import { Tombol } from './Button';
import { useId } from './useId';

const FOKUSABLE =
  'a[href], button:not([disabled]):not([tabindex="-1"]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface DialogProps {
  judul: string;
  children?: ComponentChildren;
  aksi?: ComponentChildren;
  /** Dipanggil oleh Escape, tombol B gamepad, gestur kembali, dan klik di luar panel. */
  onTutup: () => void;
  kelas?: string;
}

/** Dialog modal: fokus terkunci di dalam, Escape menutup, fokus kembali ke pemicu saat ditutup. */
export function Dialog({ judul, children, aksi, onTutup, kelas }: DialogProps) {
  const idJudul = useId('dialog-judul');
  const panelRef = useRef<HTMLDivElement>(null);
  const tutupRef = useRef(onTutup);
  tutupRef.current = onTutup;

  useEffect(() => {
    const pemicu = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = panelRef.current;
    const awal =
      panel?.querySelector<HTMLElement>('[data-fokus-awal]') ??
      panel?.querySelector<HTMLElement>(FOKUSABLE);
    (awal ?? panel)?.focus();
    const lepas = registerBack(() => tutupRef.current());
    return () => {
      lepas();
      // Fokus kembali ke kontrol yang membuka dialog, bila masih ada di halaman.
      if (pemicu && document.contains(pemicu)) pemicu.focus();
    };
  }, []);

  function onKey(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onTutup();
      return;
    }
    if (e.key !== 'Tab') return;
    const panel = panelRef.current;
    if (!panel) return;
    const items = [...panel.querySelectorAll<HTMLElement>(FOKUSABLE)];
    if (items.length === 0) {
      e.preventDefault();
      return;
    }
    const first = items[0] as HTMLElement;
    const last = items[items.length - 1] as HTMLElement;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  return (
    <div
      class="dialog-tirai"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onTutup();
      }}
    >
      <div class="dialog-bayangan">
        <div
          ref={panelRef}
          class={`panel dialog-panel dialog ${kelas ?? ''}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby={idJudul}
          tabIndex={-1}
          onKeyDown={onKey}
        >
          <h2 id={idJudul} class="dialog-judul">
            {judul}
          </h2>
          {children}
          {aksi ? <div class="dialog-aksi">{aksi}</div> : null}
        </div>
      </div>
    </div>
  );
}

export interface DialogKonfirmasiProps {
  judul: string;
  isi: string;
  labelYa: string;
  labelBatal?: string;
  bahaya?: boolean;
  onYa: () => void;
  onBatal: () => void;
}

/** Konfirmasi dengan Batal sebagai fokus awal, supaya Enter tidak langsung menghapus. */
export function DialogKonfirmasi(props: DialogKonfirmasiProps) {
  return (
    <Dialog
      judul={props.judul}
      onTutup={props.onBatal}
      aksi={
        <>
          <Tombol onClick={props.onBatal} fokusAwal>
            {props.labelBatal ?? TEKS_UMUM.batal}
          </Tombol>
          <Tombol bahaya={props.bahaya} onClick={props.onYa}>
            {props.labelYa}
          </Tombol>
        </>
      }
    >
      <p>{props.isi}</p>
    </Dialog>
  );
}
