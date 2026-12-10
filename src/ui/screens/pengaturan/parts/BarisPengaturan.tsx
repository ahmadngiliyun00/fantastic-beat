import type { ComponentChildren } from 'preact';
import { updateSettings } from '../../../../app/state';
import type { Settings } from '../../../../core/settings';
import { Panel, useId } from '../../../components';
import './pengaturan.css';

/** Mengubah satu bagian Settings. Perubahan langsung berlaku dan disimpan oleh updateSettings. */
export function perbarui<K extends Exclude<keyof Settings, 'version'>>(
  bagian: K,
  perubahan: Partial<Settings[K]>,
): void {
  updateSettings((sekarang) => ({
    ...sekarang,
    [bagian]: { ...sekarang[bagian], ...perubahan },
  }));
}

export interface SeksiProps {
  judul: string;
  children: ComponentChildren;
  kelas?: string;
}

/** Satu kelompok pengaturan: panel dengan judul tingkat dua. */
export function Seksi({ judul, children, kelas }: SeksiProps) {
  const id = useId('pg-seksi');
  return (
    <section class={`panel-wadah pg-seksi ${kelas ?? ''}`} aria-labelledby={id}>
      <Panel kelas="pg-panel">
        <h2 id={id} class="pg-seksi-judul">
          {judul}
        </h2>
        <div class="pg-seksi-isi">{children}</div>
      </Panel>
    </section>
  );
}

export interface BarisProps {
  children: ComponentChildren;
  kelas?: string;
}

export function Baris({ children, kelas }: BarisProps) {
  return <div class={`pg-baris ${kelas ?? ''}`}>{children}</div>;
}

export interface KelompokProps {
  label: string;
  keterangan?: string;
  children: ComponentChildren;
}

/** Label teks di atas satu kontrol bergrup (pilihan segmen), dengan keterangan opsional di bawahnya. */
export function Kelompok({ label, keterangan, children }: KelompokProps) {
  return (
    <div class="pg-baris pg-kelompok">
      <span class="pg-label" aria-hidden="true">
        {label}
      </span>
      {children}
      {keterangan ? (
        <p class="pg-ket" aria-live="polite">
          {keterangan}
        </p>
      ) : null}
    </div>
  );
}
