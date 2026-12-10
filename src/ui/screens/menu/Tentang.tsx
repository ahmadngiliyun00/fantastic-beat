import { useServices } from '../../../app/context';
import { showToast } from '../../../app/state';
import { Layar, Panel, Tombol, useScene } from '../../components';
import { JUDUL_LAYAR, PUSTAKA_TERBUKA, TEKS_TENTANG } from '../../teks';
import './parts/menu.css';
import { LogoSpotify } from './parts/LogoSpotify';

/** Tentang dan kredit: isi statis, jadi tidak ada status kosong, memuat, atau galat (docs/03 bagian 15). */
export function Tentang() {
  const { platform } = useServices();
  useScene({ kind: 'menu', stage: 'orbit-neon', mood: 'menu' });

  function bukaKode(): void {
    platform.openExternal(TEKS_TENTANG.kodeSumberUrl).catch((error: unknown) => {
      console.error('Tautan tidak terbuka', error);
      showToast(TEKS_TENTANG.galatBuka, 'galat');
    });
  }

  return (
    <Layar judul={JUDUL_LAYAR.tentang} kembali={{ label: TEKS_TENTANG.kembaliKe }} lebarMaks={640}>
      <Panel kelas="tentang-panel">
        <h2 class="tentang-judul">{TEKS_TENTANG.judul}</h2>
        <p>{TEKS_TENTANG.paragraf}</p>

        <section class="tentang-bagian" aria-labelledby="tentang-lagu">
          <h3 id="tentang-lagu" class="detail-label">
            {TEKS_TENTANG.laguBawaanJudul}
          </h3>
          <p>{TEKS_TENTANG.laguBawaan}</p>
        </section>

        <section class="tentang-bagian" aria-labelledby="tentang-huruf">
          <h3 id="tentang-huruf" class="detail-label">
            {TEKS_TENTANG.hurufJudul}
          </h3>
          <p>{TEKS_TENTANG.huruf}</p>
        </section>

        <section class="tentang-bagian" aria-labelledby="tentang-spotify">
          <h3 id="tentang-spotify" class="detail-label">
            {TEKS_TENTANG.spotifyJudul}
          </h3>
          <LogoSpotify />
          <p>{TEKS_TENTANG.spotify}</p>
        </section>

        <section class="tentang-bagian" aria-labelledby="tentang-data">
          <h3 id="tentang-data" class="detail-label">
            {TEKS_TENTANG.dataJudul}
          </h3>
          <p>{TEKS_TENTANG.data}</p>
        </section>

        <section class="tentang-bagian" aria-labelledby="tentang-pustaka">
          <h3 id="tentang-pustaka" class="detail-label">
            {TEKS_TENTANG.pustakaJudul}
          </h3>
          <ul class="tentang-pustaka">
            {PUSTAKA_TERBUKA.map((p) => (
              <li key={p.nama}>
                <span>{p.nama}</span>
                <span class="teks-kedua">{p.lisensi}</span>
              </li>
            ))}
          </ul>
        </section>

        <div class="tentang-aksi">
          <Tombol onClick={bukaKode}>{TEKS_TENTANG.kodeSumber}</Tombol>
        </div>
      </Panel>
    </Layar>
  );
}
