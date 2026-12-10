import { useEffect, useRef, useState } from 'preact/hooks';
import { replace } from '../../app/router';
import {
  settings,
  showToast,
  systemPrefersReducedMotion,
  tandaiPeringatanDibaca,
  updateSettings,
} from '../../app/state';
import { Panel, Sakelar, Tombol } from '../components';
import { TEKS_PERINGATAN } from '../teks';

/** Layar statis: tanpa panggung 3D dan tanpa animasi, latar Malam Orbit polos (docs/03 bagian 1). */
export function Peringatan() {
  const awal = settings.value.graphics.reducedMotion;
  const [kurangiGerakan, setKurangiGerakan] = useState(
    awal === 'ya' || (awal === 'sistem' && systemPrefersReducedMotion()),
  );
  const [disentuh, setDisentuh] = useState(false);
  const tombolUtama = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    tombolUtama.current?.focus();
  }, []);

  function lanjut(kilat: boolean): void {
    updateSettings((s) => ({
      ...s,
      graphics: {
        ...s.graphics,
        flashes: kilat,
        // Sakelar yang tidak disentuh membiarkan pengaturan tetap mengikuti sistem.
        reducedMotion: disentuh ? (kurangiGerakan ? 'ya' : 'tidak') : s.graphics.reducedMotion,
      },
    }));
    if (!tandaiPeringatanDibaca()) showToast(TEKS_PERINGATAN.galatSimpan, 'galat');
    replace('judul');
  }

  return (
    <section class="layar layar-peringatan layar-polos" aria-labelledby="peringatan-judul">
      <div class="peringatan-isi">
        <Panel kelas="peringatan-panel">
          <h1 id="peringatan-judul" class="peringatan-judul">
            {TEKS_PERINGATAN.judul}
          </h1>
          <p>{TEKS_PERINGATAN.paragraf1}</p>
          <p>{TEKS_PERINGATAN.paragraf2}</p>
          <Sakelar
            label={TEKS_PERINGATAN.kurangiGerakan}
            nyala={kurangiGerakan}
            onUbah={(nyala) => {
              setKurangiGerakan(nyala);
              setDisentuh(true);
            }}
          />
          <div class="peringatan-aksi">
            <Tombol varian="utama" penuh tombolRef={tombolUtama} onClick={() => lanjut(false)}>
              {TEKS_PERINGATAN.matikanKilat}
            </Tombol>
            <Tombol penuh onClick={() => lanjut(true)}>
              {TEKS_PERINGATAN.lanjutKilat}
            </Tombol>
          </div>
        </Panel>
      </div>
    </section>
  );
}
