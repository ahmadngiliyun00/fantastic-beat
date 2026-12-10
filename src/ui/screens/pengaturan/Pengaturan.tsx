import type { ComponentType } from 'preact';
import { useState } from 'preact/hooks';
import { back, paramsOf } from '../../../app/router';
import { settingsCategory } from '../../../app/state';
import { Ikon, Layar, useLandscape, useScene } from '../../components';
import { TEKS_PENGATURAN } from '../../teks';
import { KategoriAkun } from './parts/KategoriAkun';
import { KategoriAudio } from './parts/KategoriAudio';
import { KategoriData } from './parts/KategoriData';
import { KategoriGrafis } from './parts/KategoriGrafis';
import { KategoriKontrol } from './parts/KategoriKontrol';
import { KategoriPermainan } from './parts/KategoriPermainan';
import { KategoriTampilan } from './parts/KategoriTampilan';
import { KATEGORI, kategoriSah, kategoriTerbuka, type KategoriId } from './parts/navigasi';

const ISI: Record<KategoriId, ComponentType> = {
  permainan: KategoriPermainan,
  kontrol: KategoriKontrol,
  audio: KategoriAudio,
  grafis: KategoriGrafis,
  tampilan: KategoriTampilan,
  akun: KategoriAkun,
  data: KategoriData,
};

interface DaftarKategoriProps {
  aktif: KategoriId | null;
  onPilih: (id: KategoriId) => void;
}

/** Daftar kategori: halaman navigasi di potret, kolom kiri 240 px di lanskap. */
function DaftarKategori({ aktif, onPilih }: DaftarKategoriProps) {
  return (
    <nav class="pg-nav" aria-label={TEKS_PENGATURAN.navAria}>
      <ul class="pg-nav-daftar">
        {KATEGORI.map((id) => (
          <li key={id}>
            <button
              type="button"
              class="pg-nav-item"
              aria-current={aktif === id ? 'page' : undefined}
              onClick={() => onPilih(id)}
            >
              <span>{TEKS_PENGATURAN.kategori[id]}</span>
              <span class="pg-nav-panah">
                <Ikon nama="kembali" />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * Pengaturan (docs/03 bagian 11). Setiap perubahan langsung berlaku dan disimpan lewat
 * updateSettings, jadi tidak ada tombol Simpan.
 */
export function Pengaturan() {
  const landscape = useLandscape();
  const params = paramsOf('pengaturan');
  const awal = kategoriSah(params?.kategori) ?? kategoriTerbuka.value;
  const [terbuka, setTerbuka] = useState<KategoriId | null>(awal);
  useScene({ kind: 'menu', stage: 'orbit-neon', mood: 'menu' });

  // Lanskap selalu menampilkan satu kategori; potret menampilkan daftar sampai kategori dipilih.
  const aktif: KategoriId | null =
    terbuka ?? (landscape ? (kategoriSah(settingsCategory.value) ?? 'permainan') : null);

  function pilih(id: KategoriId): void {
    settingsCategory.value = id;
    kategoriTerbuka.value = id;
    setTerbuka(id);
  }

  function keDaftar(): void {
    kategoriTerbuka.value = null;
    setTerbuka(null);
  }

  function keMenu(): void {
    kategoriTerbuka.value = null;
    back();
  }

  const Isi = aktif ? ISI[aktif] : null;
  const potretDiKategori = !landscape && aktif !== null;

  return (
    <Layar
      judul={potretDiKategori ? TEKS_PENGATURAN.kategori[aktif] : TEKS_PENGATURAN.judul}
      kelas="pg-layar"
      lebarMaks={landscape ? 1040 : 640}
      kembali={
        potretDiKategori
          ? { label: TEKS_PENGATURAN.kembaliKePengaturan, onKlik: keDaftar }
          : { label: TEKS_PENGATURAN.kembaliKeMenu, onKlik: keMenu }
      }
    >
      {landscape ? (
        <div class="pg-badan pg-lanskap">
          <DaftarKategori aktif={aktif} onPilih={pilih} />
          <div class="pg-isi" key={aktif}>
            {Isi ? <Isi /> : null}
          </div>
        </div>
      ) : potretDiKategori && Isi ? (
        <div class="pg-badan" key={aktif}>
          <div class="pg-isi">
            <Isi />
          </div>
        </div>
      ) : (
        <div class="pg-badan">
          <DaftarKategori aktif={null} onPilih={pilih} />
        </div>
      )}
    </Layar>
  );
}
