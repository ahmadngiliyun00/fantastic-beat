import type { ComponentChildren, Ref } from 'preact';
import { Ikon, type NamaIkon } from './Icon';

export type VarianTombol = 'biasa' | 'utama' | 'senyap';

export interface TombolProps {
  varian?: VarianTombol;
  /** Pilihan yang sedang aktif, Toska dengan label Malam. */
  aktif?: boolean;
  /** Aksi yang menghapus. Koral dipakai hanya di sini. */
  bahaya?: boolean;
  penuh?: boolean;
  ikon?: NamaIkon;
  children: ComponentChildren;
  onClick?: (e: MouseEvent) => void;
  disabled?: boolean;
  /** Fitur belum ada: tetap tampil tetapi tidak bisa difokus dan tidak melakukan apa pun. */
  segeraHadir?: boolean;
  tipe?: 'button' | 'submit';
  id?: string;
  kelas?: string;
  ariaLabel?: string;
  ariaPressed?: boolean;
  ariaExpanded?: boolean;
  ariaHaspopup?: 'dialog' | 'menu';
  ariaDescribedby?: string;
  tombolRef?: Ref<HTMLButtonElement>;
  autoFocus?: boolean;
  /** Dialog memberi fokus pertama ke tombol bertanda ini. */
  fokusAwal?: boolean;
}

export function Tombol(props: TombolProps) {
  const {
    varian = 'biasa',
    aktif,
    bahaya,
    penuh,
    ikon,
    children,
    onClick,
    disabled,
    segeraHadir,
    tipe = 'button',
    id,
    kelas,
    ariaLabel,
    ariaPressed,
    ariaExpanded,
    ariaHaspopup,
    ariaDescribedby,
    tombolRef,
    autoFocus,
    fokusAwal,
  } = props;
  const kelasLuar = [
    'tombol',
    `tombol-${varian}`,
    aktif ? 'tombol-aktif' : '',
    bahaya ? 'tombol-bahaya' : '',
    penuh ? 'tombol-penuh' : '',
    kelas ?? '',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <span class={kelasLuar}>
      <button
        ref={tombolRef}
        class="tombol-badan"
        type={tipe}
        id={id}
        disabled={disabled}
        aria-disabled={segeraHadir ? 'true' : undefined}
        tabIndex={segeraHadir ? -1 : undefined}
        aria-label={ariaLabel}
        aria-pressed={ariaPressed}
        aria-expanded={ariaExpanded}
        aria-haspopup={ariaHaspopup}
        aria-describedby={ariaDescribedby}
        autoFocus={autoFocus}
        data-fokus-awal={fokusAwal ? '' : undefined}
        onClick={segeraHadir ? undefined : onClick}
      >
        <span class="tombol-wajah">
          {ikon ? <Ikon nama={ikon} /> : null}
          {children}
        </span>
      </button>
    </span>
  );
}

export interface TombolIkonProps {
  ikon: NamaIkon;
  /** Nama aksesibel wajib: tombol ikon tidak punya teks. */
  label: string;
  onClick?: (e: MouseEvent) => void;
  disabled?: boolean;
  /** 56 px untuk HUD, 48 px untuk menu. */
  ukuran?: 'menu' | 'hud';
  id?: string;
  kelas?: string;
  tombolRef?: Ref<HTMLButtonElement>;
  ariaExpanded?: boolean;
  ariaHaspopup?: 'dialog' | 'menu';
}

export function TombolIkon(props: TombolIkonProps) {
  const { ikon, label, onClick, disabled, ukuran = 'menu', id, kelas, tombolRef } = props;
  return (
    <span class={`tombol tombol-ikon ${ukuran === 'hud' ? 'tombol-ikon-hud' : ''} ${kelas ?? ''}`}>
      <button
        ref={tombolRef}
        class="tombol-badan"
        type="button"
        id={id}
        aria-label={label}
        aria-expanded={props.ariaExpanded}
        aria-haspopup={props.ariaHaspopup}
        disabled={disabled}
        onClick={onClick}
      >
        <span class="tombol-wajah">
          <Ikon nama={ikon} />
        </span>
      </button>
    </span>
  );
}
