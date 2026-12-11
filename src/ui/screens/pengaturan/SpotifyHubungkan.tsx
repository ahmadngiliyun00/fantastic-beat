import { useEffect, useState } from 'preact/hooks';
import { useServices } from '../../../app/context';
import { back, replace, stack } from '../../../app/router';
import { kembaliDariSpotify } from '../../../app/state';
import { isAppError } from '../../../core/errors';
import { Layar, Panel, Tombol, useScene } from '../../components';
import { TEKS_SPOTIFY, pesanGalat } from '../../teks';
import { CatatanRisiko } from './parts/CatatanRisiko';
import { kategoriTerbuka } from './parts/navigasi';
import './parts/pengaturan.css';

const t = TEKS_SPOTIFY;

/**
 * Sambungkan (docs/03 bagian 13): login Spotify dengan PKCE setelah pemain membaca catatan risiko.
 * Di web, connect() mengalihkan halaman dan hasilnya ditangani main.tsx saat kembali; di aplikasi
 * native, browser sistem dibuka dan hasilnya datang lewat deep link.
 */
export function SpotifyHubungkan() {
  const { spotify } = useServices();
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [kodeGalat, setKodeGalat] = useState<string | null>(null);
  useScene({ kind: 'menu', stage: 'orbit-neon', mood: 'menu' });

  // Login selesai lewat deep link saat layar ini terbuka: lanjut ke tab Spotify di Pustaka.
  const kembali = kembaliDariSpotify.value;
  useEffect(() => {
    if (!kembali || !spotify.connected) return;
    kembaliDariSpotify.value = false;
    replace('pustaka', { tab: 'spotify' });
  }, [kembali, spotify]);

  async function sambungkan(): Promise<void> {
    setSibuk(true);
    setGalat(null);
    setKodeGalat(null);
    try {
      await spotify.connect();
    } catch (error) {
      setGalat(pesanGalat(error));
      setKodeGalat(isAppError(error) ? error.code : null);
      setSibuk(false);
      return;
    }
    // Di aplikasi native connect() selesai begitu browser sistem terbuka; tombol aktif lagi
    // supaya pemain yang menutup browser tanpa login bisa mencoba lagi.
    setSibuk(false);
  }

  function keAkun(): void {
    kategoriTerbuka.value = 'akun';
    // Dari Pengaturan layar ini dibuka di atasnya; kembali saja supaya riwayat tidak menumpuk dua Pengaturan.
    const bawah = stack.value[stack.value.length - 2];
    if (bawah?.id === 'pengaturan') back();
    else replace('pengaturan', { kategori: 'akun' });
  }

  const asalPengaturan = stack.value[stack.value.length - 2]?.id === 'pengaturan';
  const belumDiatur = !spotify.configured;
  const nama = spotify.user()?.displayName;
  const tersambung = spotify.connected;

  return (
    <Layar
      judul={t.judul}
      kelas="pg-layar"
      lebarMaks={560}
      kembali={{ label: asalPengaturan ? t.kembaliKePengaturan : t.kembali }}
    >
      <div class="pg-badan">
        <Panel kelas="pg-kalibrasi">
          <h2 class="pg-judul-isi">{t.judulIsi}</h2>
          <p>{t.isi}</p>
          {tersambung ? (
            <div role="status" class="pg-hasil-sambung">
              <p>{nama ? t.sudahTersambung(nama) : t.sudahTersambungTanpaNama}</p>
              <Tombol onClick={() => void back()}>{t.keluar}</Tombol>
            </div>
          ) : null}
        </Panel>
        <CatatanRisiko />
        {sibuk ? (
          <p class="pg-status-akun" role="status">
            {t.menyelesaikan}
          </p>
        ) : null}
        {belumDiatur && !tersambung ? (
          <div class="pg-galat-kotak" role="alert">
            <p class="pg-galat">{t.belumDiatur}</p>
          </div>
        ) : null}
        {galat && kodeGalat !== 'spotify-belum-diatur' ? (
          <div class="pg-galat-kotak" role="alert">
            <p class="pg-galat">{galat}</p>
          </div>
        ) : null}
        {!tersambung ? (
          <div class="pg-aksi pg-aksi-akhir">
            {belumDiatur ? (
              <Tombol varian="utama" onClick={keAkun}>
                {t.keAkun}
              </Tombol>
            ) : (
              <Tombol varian="utama" disabled={sibuk} onClick={() => void sambungkan()}>
                {galat ? t.cobaLagi : t.sambungkan}
              </Tombol>
            )}
          </div>
        ) : null}
      </div>
    </Layar>
  );
}
