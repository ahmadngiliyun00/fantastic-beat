import type { ComponentChildren } from 'preact';
import { dismissToast, toasts } from '../../app/state';
import { TEKS_UMUM } from '../teks';
import { Tombol, TombolIkon } from './Button';
import { Ikon } from './Icon';

// Status daftar (memuat, kosong, galat) dan toast.

export type StatusDaftarNilai = 'memuat' | 'kosong' | 'galat' | 'siap';

export interface StatusDaftarProps {
  status: StatusDaftarNilai;
  /** Teks yang menyebut pekerjaannya, contoh "Memuat playlist". */
  teksMemuat: string;
  /** Satu kalimat alasan kosong. */
  teksKosong: string;
  aksiKosong?: { label: string; onKlik: () => void };
  /** Pesan galat dari tabel galat di docs/03. */
  teksGalat?: string;
  onCobaLagi?: () => void;
  /** 3 baris kerangka setinggi baris asli, tidak lebih (docs/03, Pola status). */
  barisKerangka?: number;
  /** Isi lama tetap tampil di bawah pesan galat bila ada. */
  isiLamaTampil?: boolean;
  children?: ComponentChildren;
}

export function StatusDaftar(props: StatusDaftarProps) {
  const { status, children } = props;
  if (status === 'memuat') {
    return (
      <div class="status-kotak" role="status" aria-live="polite">
        <p class="status-memuat">{props.teksMemuat}</p>
        <div class="daftar" aria-hidden="true" style={{ width: '100%' }}>
          {Array.from({ length: props.barisKerangka ?? 3 }, (_, i) => (
            <div key={i} class="kerangka" />
          ))}
        </div>
      </div>
    );
  }
  if (status === 'kosong') {
    return (
      <div class="status-kotak">
        <p>{props.teksKosong}</p>
        {props.aksiKosong ? (
          <Tombol onClick={props.aksiKosong.onKlik}>{props.aksiKosong.label}</Tombol>
        ) : null}
      </div>
    );
  }
  if (status === 'galat') {
    return (
      <>
        <div class="status-kotak" role="alert">
          <p class="status-galat">
            <Ikon nama="peringatan" />
            <span>{props.teksGalat ?? TEKS_UMUM.galatTidakDikenal}</span>
          </p>
          {props.onCobaLagi ? (
            <Tombol onClick={props.onCobaLagi}>{TEKS_UMUM.cobaLagi}</Tombol>
          ) : null}
        </div>
        {props.isiLamaTampil ? children : null}
      </>
    );
  }
  return <>{children}</>;
}

/** Wadah toast. Dipasang sekali di App. */
export function ToastWadah() {
  const daftar = toasts.value;
  return (
    <div class="toast-wadah" role="region" aria-label={TEKS_UMUM.pemberitahuan} aria-live="polite">
      {daftar.map((t) => (
        <div key={t.id} class={`toast ${t.tone === 'galat' ? 'toast-galat' : ''}`}>
          {t.tone === 'galat' ? <Ikon nama="peringatan" /> : null}
          <p class="toast-teks">{t.text}</p>
          <TombolIkon
            ikon="silang"
            label={TEKS_UMUM.tutupPemberitahuan}
            onClick={() => dismissToast(t.id)}
          />
        </div>
      ))}
    </div>
  );
}
