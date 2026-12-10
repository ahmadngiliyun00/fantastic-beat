import { useEffect } from 'preact/hooks';
import { useController } from '../../app/context';
import { autoplayBlocked, panggungGagal, phase } from '../../app/gameState';
import { Tombol, useKembali, useLandscape } from '../components';
import { JUDUL_LAYAR, TEKS_HUD } from '../teks';
import { Gagal } from './Gagal';
import { Hud } from './Hud';
import { MenuJeda } from './MenuJeda';

/**
 * Layar permainan. Kanvas 3D hidup di App (di belakang semua layar); di sini hanya HUD dan lapisan
 * jeda. HUD tidak menerima sentuhan kecuali tombolnya, supaya sentuhan lajur sampai ke kanvas.
 */
export function Permainan() {
  const controller = useController();
  const landscape = useLandscape();
  const fase = phase.value;

  useEffect(() => {
    if (phase.value === 'siap') void controller.begin();
    return () => {
      // Layar ditinggalkan saat bermain (misalnya ke Muat permainan): jeda dulu supaya lagu berhenti.
      if (phase.value === 'bermain') controller.pause();
    };
  }, [controller]);

  // Escape sudah ditangani input saat bermain (aksi jeda). Kembali dari luar masuk lewat sini.
  useKembali(() => {
    const sekarang = phase.value;
    if (sekarang === 'bermain') controller.pause();
    else if (sekarang === 'hitung-mundur') controller.cancelCountdown();
  });

  if (panggungGagal.value) return null;

  return (
    <section class="layar layar-permainan" aria-label={JUDUL_LAYAR.permainan} data-fase={fase}>
      <Hud landscape={landscape} />
      {autoplayBlocked.value ? (
        <div class="jeda-tirai">
          <Tombol varian="utama" onClick={() => void controller.activateAutoplay()} fokusAwal>
            {TEKS_HUD.autoplayDiblokir}
          </Tombol>
        </div>
      ) : null}
      {fase === 'jeda' ? <MenuJeda /> : null}
      {fase === 'gagal' ? <Gagal /> : null}
    </section>
  );
}
