import { useEffect, useRef } from 'preact/hooks';
import { settings } from '../../../../app/state';

export interface AreaKetukProps {
  /** Saat false area tidak menerima ketukan dan tampil redup. */
  aktif: boolean;
  /** perfMs memakai domain performance.now(), sama dengan timestamp event. */
  onKetuk: (perfMs: number) => void;
  label: string;
  ariaLabel: string;
  /** Penjelasan yang tampil di area saat tidak aktif. */
  teksMati?: string;
}

function editable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.matches('input, textarea, select, [contenteditable="true"]');
}

/**
 * Area ketuk besar (docs/03 bagian 12 dan 13). Menerima sentuhan, klik, Spasi, dan tombol lajur
 * mana pun. Sentuhan dibaca saat jari turun, bukan saat dilepas, supaya waktunya tidak terlambat.
 */
export function AreaKetuk({ aktif, onKetuk, label, ariaLabel, teksMati }: AreaKetukProps) {
  // Pendengar dipasang sekali; callback terbaru dibaca lewat ref supaya tidak dipasang ulang tiap ketukan.
  const terbaru = useRef(onKetuk);
  terbaru.current = onKetuk;

  useEffect(() => {
    if (!aktif) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || editable(e.target)) return;
      const c = settings.value.controls;
      if (e.code !== 'Space' && !c.lanes4.includes(e.code) && !c.lanes5.includes(e.code)) return;
      e.preventDefault();
      terbaru.current(e.timeStamp);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [aktif]);

  return (
    <button
      type="button"
      class="pg-area-ketuk"
      disabled={!aktif}
      aria-label={ariaLabel}
      onPointerDown={(e) => {
        if (e.button !== 0 || !e.isPrimary) return;
        terbaru.current(e.timeStamp);
      }}
      onKeyDown={(e) => {
        // Enter pada tombol yang difokus juga dihitung; Spasi sudah ditangani pendengar window.
        if (e.key === 'Enter' && !e.repeat) {
          e.preventDefault();
          terbaru.current(e.timeStamp);
        }
      }}
    >
      <span class="pg-area-ketuk-label">{label}</span>
      {!aktif && teksMati ? <span class="pg-area-ketuk-ket">{teksMati}</span> : null}
    </button>
  );
}
