import { useEffect, useState } from 'preact/hooks';
import { useServices } from '../../../app/context';
import type { TutorialController } from '../../../app/tutorialController';
import { mirrorLane } from '../../../input';
import type { LaneBounds } from '../../../core/types';
import type { JenisInput } from './tutorialLogika';

interface Geometri {
  gerbangY: number;
  lajur: LaneBounds[];
}

function samaGeometri(a: Geometri | null, b: Geometri): boolean {
  if (!a || a.gerbangY !== b.gerbangY || a.lajur.length !== b.lajur.length) return false;
  return a.lajur.every((l, i) => l.left === b.lajur[i]?.left && l.right === b.lajur[i]?.right);
}

/** Letak gerbang dan lajur dibaca dari renderer, seperti HUD, karena ukuran layar bisa berubah. */
function useGeometri(): Geometri | null {
  const { renderer } = useServices();
  const [geo, setGeo] = useState<Geometri | null>(null);
  useEffect(() => {
    const perbarui = (): void => {
      const baru: Geometri = {
        gerbangY: renderer.gateScreenY(),
        lajur: renderer.laneScreenBounds(),
      };
      if (baru.gerbangY <= 0 || baru.lajur.length === 0) return;
      setGeo((lama) => (samaGeometri(lama, baru) ? lama : baru));
    };
    perbarui();
    const timer = setInterval(perbarui, 250);
    window.addEventListener('resize', perbarui);
    return () => {
      clearInterval(timer);
      window.removeEventListener('resize', perbarui);
    };
  }, [renderer]);
  return geo;
}

export interface TutorialLajurProps {
  kontrol: TutorialController;
  jenis: JenisInput;
  /** Nama tombol dari kiri ke kanan di layar. */
  label: readonly string[];
  /** Langkah menonton pengenalan tidak menampilkan tombol sama sekali. */
  tampil: boolean;
  kidal: boolean;
}

/**
 * Tombol lajur yang menyala saat ditekan oleh bot atau pemain. Di keyboard dan gamepad berupa
 * keycap di bawah tiap lajur; di perangkat sentuh berupa tangan bayangan yang hanya muncul saat
 * bot menekan.
 */
export function TutorialLajur({ kontrol, jenis, label, tampil, kidal }: TutorialLajurProps) {
  const geo = useGeometri();
  const nyala = kontrol.lit.value;
  const bot = kontrol.botMenekan.value;
  if (!tampil || !geo) return null;
  const jumlah = geo.lajur.length;
  return (
    <div class="tutorial-lajur" aria-hidden="true">
      {geo.lajur.map((batas, layarIndex) => {
        const lajurChart = mirrorLane(layarIndex, jumlah, kidal);
        const menyala = nyala[lajurChart] === true;
        const tengah = (batas.left + batas.right) / 2;
        if (jenis === 'sentuh') {
          return menyala && bot ? (
            <span
              key={layarIndex}
              class="tutorial-bayangan"
              style={{ left: `${tengah}px`, top: `${geo.gerbangY + 56}px` }}
            />
          ) : null;
        }
        return (
          <span
            key={layarIndex}
            class={`tutorial-keycap ${menyala ? 'tutorial-keycap-nyala' : ''}`}
            style={{ left: `${tengah}px`, top: `${geo.gerbangY + 16}px` }}
          >
            {label[layarIndex] ?? ''}
          </span>
        );
      })}
    </div>
  );
}
