import { useEffect, useRef } from 'preact/hooks';
import { useController } from '../../app/context';
import { failInfo, hasCheckpoint } from '../../app/gameState';
import { Tombol, useKembali } from '../components';
import { formatDurasi } from '../format';
import { TEKS_GAGAL } from '../teks';

/** Panggung padam: lapisan di atas permainan yang berhenti (docs/03 bagian 8). */
export function Gagal() {
  const controller = useController();
  const info = failInfo.value;
  const adaCheckpoint = hasCheckpoint.value;
  const awal = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    awal.current?.focus();
  }, []);
  // Kembali di sini sama dengan Lihat hasil: pemain tidak bisa mundur ke permainan yang sudah padam.
  useKembali(() => controller.showResultAfterFail());

  return (
    <div class="jeda-tirai">
      <div class="jeda-bayangan">
        <section class="panel jeda-panel gagal-panel" aria-labelledby="gagal-judul">
          <h2 id="gagal-judul" class="jeda-judul">
            {TEKS_GAGAL.judul}
          </h2>
          {info ? <p>{TEKS_GAGAL.isi(formatDurasi(info.at), formatDurasi(info.total))}</p> : null}
          <div class="jeda-menu">
            {adaCheckpoint ? (
              <Tombol
                varian="utama"
                penuh
                tombolRef={awal}
                onClick={() => void controller.continueAfterFail()}
              >
                {TEKS_GAGAL.lanjut}
              </Tombol>
            ) : null}
            <Tombol
              penuh
              varian={adaCheckpoint ? 'biasa' : 'utama'}
              tombolRef={adaCheckpoint ? undefined : awal}
              onClick={() => void controller.restartFromStart()}
            >
              {TEKS_GAGAL.ulang}
            </Tombol>
            <Tombol penuh onClick={() => controller.showResultAfterFail()}>
              {TEKS_GAGAL.lihatHasil}
            </Tombol>
          </div>
        </section>
      </div>
    </div>
  );
}
