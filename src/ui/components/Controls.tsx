import type { ComponentChildren } from 'preact';
import { useId } from './useId';
import { TEKS_UMUM } from '../teks';

// Kontrol dasar: panel, tab, sakelar, slider, pilihan segmen, bilah progres, dan isian teks.

export interface PanelProps {
  children: ComponentChildren;
  kelas?: string;
  rapat?: boolean;
  /** Panel HUD memakai Lambung 92% supaya teks tetap terbaca di atas panggung terang. */
  hud?: boolean;
  ariaLabel?: string;
  role?: 'region' | 'group';
}

export function Panel({ children, kelas, rapat, hud, ariaLabel, role }: PanelProps) {
  const kelasPanel = ['panel', rapat ? 'panel-rapat' : '', hud ? 'panel-hud' : '', kelas ?? '']
    .filter(Boolean)
    .join(' ');
  return (
    <div class={kelasPanel} aria-label={ariaLabel} role={role}>
      {children}
    </div>
  );
}

// ───────── Tab ─────────

export interface TabItem {
  id: string;
  label: string;
  /** Fitur belum ada: tampil dengan label Segera hadir, tidak bisa difokus dan tidak melakukan apa pun. */
  segeraHadir?: boolean;
}

export interface DaftarTabProps {
  tabs: readonly TabItem[];
  aktif: string;
  onGanti: (id: string) => void;
  ariaLabel: string;
  /** Awalan id supaya panel isi bisa menunjuk tab lewat aria-labelledby. */
  awalan: string;
}

export function idTab(awalan: string, id: string): string {
  return `${awalan}-tab-${id}`;
}

export function DaftarTab({ tabs, aktif, onGanti, ariaLabel, awalan }: DaftarTabProps) {
  const aktifIds = tabs.filter((t) => !t.segeraHadir).map((t) => t.id);

  function pindah(arah: 1 | -1): void {
    const index = aktifIds.indexOf(aktif);
    const next = aktifIds[(index + arah + aktifIds.length) % aktifIds.length];
    if (next === undefined) return;
    onGanti(next);
    document.getElementById(idTab(awalan, next))?.focus();
  }

  function onKey(e: KeyboardEvent): void {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      pindah(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      pindah(-1);
    } else if (e.key === 'Home' && aktifIds[0] !== undefined) {
      e.preventDefault();
      onGanti(aktifIds[0]);
      document.getElementById(idTab(awalan, aktifIds[0]))?.focus();
    } else if (e.key === 'End' && aktifIds.length > 0) {
      const last = aktifIds[aktifIds.length - 1] as string;
      e.preventDefault();
      onGanti(last);
      document.getElementById(idTab(awalan, last))?.focus();
    }
  }

  return (
    <div class="tab-daftar" role="tablist" aria-label={ariaLabel} onKeyDown={onKey}>
      {tabs.map((tab) => {
        const terpilih = tab.id === aktif;
        return (
          <button
            key={tab.id}
            id={idTab(awalan, tab.id)}
            class="tab"
            type="button"
            role="tab"
            aria-selected={terpilih}
            aria-disabled={tab.segeraHadir ? 'true' : undefined}
            tabIndex={tab.segeraHadir ? -1 : terpilih ? 0 : -1}
            onClick={tab.segeraHadir ? undefined : () => onGanti(tab.id)}
          >
            {tab.label}
            {tab.segeraHadir ? <span class="tab-label-kecil">{TEKS_UMUM.segeraHadir}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

// ───────── Sakelar ─────────

export interface SakelarProps {
  label: string;
  keterangan?: string;
  nyala: boolean;
  onUbah: (nyala: boolean) => void;
  disabled?: boolean;
  id?: string;
}

export function Sakelar({ label, keterangan, nyala, onUbah, disabled, id }: SakelarProps) {
  const auto = useId('sakelar');
  const idLabel = `${id ?? auto}-label`;
  return (
    <button
      id={id ?? auto}
      type="button"
      role="switch"
      class="sakelar-baris"
      aria-checked={nyala}
      aria-labelledby={idLabel}
      disabled={disabled}
      onClick={() => onUbah(!nyala)}
    >
      <span class="sakelar-teks">
        <span id={idLabel}>{label}</span>
        {keterangan ? <span class="sakelar-ket">{keterangan}</span> : null}
      </span>
      <span class="sakelar-status" aria-hidden="true">
        {nyala ? TEKS_UMUM.nyala : TEKS_UMUM.mati}
      </span>
      <span class="sakelar-trek" aria-hidden="true">
        <span class="sakelar-geser" />
      </span>
    </button>
  );
}

// ───────── Slider ─────────

export interface SliderProps {
  label: string;
  nilai: number;
  min: number;
  max: number;
  langkah: number;
  onUbah: (nilai: number) => void;
  /** Teks nilai untuk mata dan pembaca layar, contoh "+12 ms". */
  format: (nilai: number) => string;
  disabled?: boolean;
  id?: string;
}

export function Slider({
  label,
  nilai,
  min,
  max,
  langkah,
  onUbah,
  format,
  disabled,
  id,
}: SliderProps) {
  const auto = useId('slider');
  const idInput = id ?? auto;
  const persen = max === min ? 0 : ((nilai - min) / (max - min)) * 100;
  return (
    <div class="slider-kotak">
      <div class="slider-kepala">
        <label for={idInput}>{label}</label>
        <span class="slider-nilai angka" aria-hidden="true">
          {format(nilai)}
        </span>
      </div>
      <input
        id={idInput}
        class="slider"
        type="range"
        min={min}
        max={max}
        step={langkah}
        value={nilai}
        disabled={disabled}
        aria-valuetext={format(nilai)}
        style={{ '--isi': `${persen}%` }}
        onInput={(e) => onUbah(Number((e.currentTarget as HTMLInputElement).value))}
      />
    </div>
  );
}

// ───────── Pilihan segmen ─────────

export interface OpsiSegmen<T extends string | number> {
  nilai: T;
  label: string;
  disabled?: boolean;
}

export interface PilihanSegmenProps<T extends string | number> {
  opsi: readonly OpsiSegmen<T>[];
  nilai: T;
  onUbah: (nilai: T) => void;
  ariaLabel: string;
}

export function PilihanSegmen<T extends string | number>({
  opsi,
  nilai,
  onUbah,
  ariaLabel,
}: PilihanSegmenProps<T>) {
  const awalan = useId('segmen');
  const bisa = opsi.filter((o) => !o.disabled);

  function pindah(arah: 1 | -1): void {
    const index = bisa.findIndex((o) => o.nilai === nilai);
    const next = bisa[(index + arah + bisa.length) % bisa.length];
    if (!next) return;
    onUbah(next.nilai);
    document.getElementById(`${awalan}-${String(next.nilai)}`)?.focus();
  }

  function onKey(e: KeyboardEvent): void {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      pindah(1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      pindah(-1);
    }
  }

  return (
    <div class="segmen" role="radiogroup" aria-label={ariaLabel} onKeyDown={onKey}>
      {opsi.map((o) => {
        const terpilih = o.nilai === nilai;
        return (
          <button
            key={String(o.nilai)}
            id={`${awalan}-${String(o.nilai)}`}
            type="button"
            role="radio"
            class="segmen-pilihan"
            aria-checked={terpilih}
            aria-disabled={o.disabled ? 'true' : undefined}
            tabIndex={o.disabled ? -1 : terpilih ? 0 : -1}
            onClick={o.disabled ? undefined : () => onUbah(o.nilai)}
          >
            <span class="segmen-isi">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

// ───────── Bilah progres ─────────

export interface BilahProgresProps {
  /** 0 sampai 1. */
  nilai: number;
  label: string;
  /** Teks nilai untuk pembaca layar, contoh "Membuat audio, 40 persen". */
  teksNilai?: string;
  kelas?: string;
}

export function BilahProgres({ nilai, label, teksNilai, kelas }: BilahProgresProps) {
  const aman = Math.min(1, Math.max(0, Number.isFinite(nilai) ? nilai : 0));
  return (
    <span
      class={`progres ${kelas ?? ''}`}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(aman * 100)}
      aria-valuetext={teksNilai}
    >
      <span class="progres-isi" style={{ width: `${aman * 100}%` }} />
    </span>
  );
}

// ───────── Isian teks ─────────

export interface IsianProps {
  label: string;
  nilai: string;
  onUbah: (nilai: string) => void;
  onEnter?: () => void;
  keterangan?: string;
  galat?: string | null;
  maxLength?: number;
  autoFocus?: boolean;
  placeholder?: string;
  id?: string;
}

export function Isian(props: IsianProps) {
  const auto = useId('isian');
  const id = props.id ?? auto;
  const idKet = `${id}-ket`;
  const idGalat = `${id}-galat`;
  return (
    <div class="isian-kotak">
      <label class="isian-label" for={id}>
        {props.label}
      </label>
      <input
        id={id}
        class="isian"
        type="text"
        value={props.nilai}
        maxLength={props.maxLength}
        autoFocus={props.autoFocus}
        placeholder={props.placeholder}
        autoComplete="off"
        aria-invalid={props.galat ? 'true' : undefined}
        aria-describedby={props.galat ? idGalat : props.keterangan ? idKet : undefined}
        onInput={(e) => props.onUbah((e.currentTarget as HTMLInputElement).value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') props.onEnter?.();
        }}
      />
      {props.galat ? (
        <p class="isian-galat" id={idGalat} role="alert">
          {props.galat}
        </p>
      ) : props.keterangan ? (
        <p class="isian-ket" id={idKet}>
          {props.keterangan}
        </p>
      ) : null}
    </div>
  );
}
