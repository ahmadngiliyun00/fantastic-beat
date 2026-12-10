import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { useServices } from '../../app/context';
import { back, canGoBack, registerBack } from '../../app/router';
import { showScene } from '../../app/scene';
import type { SceneSpec } from '../../core/services';
import { JUDUL_LAYAR, TEKS_UMUM } from '../teks';
import { Tombol } from './Button';
import { Ikon } from './Icon';
import { useId } from './useId';

/** Memasang scene 3D latar saat layar tampil. Scene yang sama dengan layar sebelumnya tidak dibangun ulang. */
export function useScene(spec: SceneSpec): void {
  const { renderer } = useServices();
  const kunci = JSON.stringify(spec.kind === 'permainan' ? spec.chart.meta : spec);
  useEffect(() => {
    showScene(renderer, spec);
    // spec dibaca sekali per kunci; objek spec baru dengan isi sama tidak memicu pembangunan ulang.
  }, [renderer, kunci]);
}

/** true bila layar lebih lebar daripada tinggi (docs/03: tata letak dipilih dari rasio layar). */
export function useLandscape(): boolean {
  const kueri = '(min-aspect-ratio: 1/1)';
  const [landscape, setLandscape] = useState(
    () => typeof matchMedia === 'function' && matchMedia(kueri).matches,
  );
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const media = matchMedia(kueri);
    const ubah = (): void => setLandscape(media.matches);
    ubah();
    media.addEventListener('change', ubah);
    return () => media.removeEventListener('change', ubah);
  }, []);
  return landscape;
}

/** Mendaftarkan aksi Kembali (Escape, tombol B, gestur kembali) selama komponen tampil. */
export function useKembali(handler: (() => void) | null): void {
  // Pendaftaran dibuat sekali supaya render ulang layar tidak memindahkannya ke atas dialog.
  const terbaru = useRef(handler);
  terbaru.current = handler;
  const aktif = handler !== null;
  useEffect(() => {
    if (!aktif) return;
    return registerBack(() => terbaru.current?.());
  }, [aktif]);
}

export interface LayarProps {
  judul: string;
  children?: ComponentChildren;
  /** Tombol Kembali di kiri atas. false menyembunyikannya. Bawaan: tampil bila ada layar sebelumnya. */
  kembali?: { label: string; onKlik?: () => void } | false;
  /** Slot di kanan judul untuk aksi layar. */
  aksi?: ComponentChildren;
  kelas?: string;
  /** Lebar isi maksimum, contoh 720 untuk daftar. */
  lebarMaks?: number;
}

/** Kerangka layar menu: bilah atas dengan Kembali dan judul, isi yang bisa digulir, inset aman. */
export function Layar({ judul, children, kembali, aksi, kelas, lebarMaks }: LayarProps) {
  const idJudul = useId('layar-judul');
  const tampilKembali = kembali !== false && (kembali !== undefined || canGoBack());
  const labelKembali = kembali && kembali.label ? kembali.label : TEKS_UMUM.kembali;
  const jalankan = (): void => (kembali && kembali.onKlik ? kembali.onKlik() : void back());
  useKembali(tampilKembali ? jalankan : null);

  return (
    <section class={`layar ${kelas ?? ''}`} aria-labelledby={idJudul}>
      <header class="layar-bilah">
        {tampilKembali ? (
          <Tombol
            varian="senyap"
            onClick={jalankan}
            ariaLabel={
              kembali && kembali.label ? `${TEKS_UMUM.kembali} ke ${labelKembali}` : undefined
            }
          >
            <Ikon nama="kembali" />
            <span>{labelKembali}</span>
          </Tombol>
        ) : null}
        <h1 id={idJudul} class="layar-tajuk">
          {judul}
        </h1>
        {aksi ? <div class="layar-aksi">{aksi}</div> : null}
      </header>
      <div class="layar-isi" style={lebarMaks ? { maxWidth: `${lebarMaks}px` } : undefined}>
        {children}
      </div>
    </section>
  );
}

export interface LayarSementaraProps {
  judulKey: keyof typeof JUDUL_LAYAR;
}

/** Layar milik bagian lain yang belum diisi: hanya judul dan tombol Kembali yang bekerja. */
export function LayarSementara({ judulKey }: LayarSementaraProps) {
  useScene({ kind: 'menu', stage: 'orbit-neon', mood: 'menu' });
  return <Layar judul={JUDUL_LAYAR[judulKey]} kelas="layar-sementara" />;
}
