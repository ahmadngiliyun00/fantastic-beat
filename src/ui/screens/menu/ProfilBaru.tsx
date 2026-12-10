import { useEffect, useRef, useState } from 'preact/hooks';
import { reset } from '../../../app/router';
import { peringatanSudahDibaca, saveProfile } from '../../../app/state';
import { LOADOUT_AWAL } from '../../../app/startHook';
import { Isian, Panel, Tombol, useScene } from '../../components';
import { TEKS_PROFIL, pesanGalat } from '../../teks';
import './parts/menu.css';
import { validasiNama } from './parts/logika';

type Langkah = 'nama' | 'tawaran';

/** Profil baru: langkah nama, lalu tawaran tutorial (docs/03 bagian 3). Tanpa tombol Kembali. */
export function ProfilBaru() {
  const [langkah, setLangkah] = useState<Langkah>('nama');
  const [nama, setNama] = useState('');
  const [tersimpan, setTersimpan] = useState('');
  const [galat, setGalat] = useState<string | null>(null);
  const [galatSimpan, setGalatSimpan] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const tombolTutorial = useRef<HTMLButtonElement>(null);
  useScene({ kind: 'menu', stage: 'orbit-neon', mood: 'menu' });

  useEffect(() => {
    if (langkah === 'tawaran') tombolTutorial.current?.focus();
  }, [langkah]);

  async function simpan(): Promise<void> {
    if (sibuk) return;
    const hasil = validasiNama(nama);
    setGalat(hasil.galat);
    if (hasil.galat) return;
    setSibuk(true);
    setGalatSimpan(null);
    try {
      await saveProfile({
        name: hasil.nilai,
        createdAt: Date.now(),
        loadout: LOADOUT_AWAL,
        tutorialDone: false,
        photosensitivityAcknowledged: peringatanSudahDibaca(),
      });
      setTersimpan(hasil.nilai);
      setLangkah('tawaran');
    } catch (error) {
      // Isian tidak dikosongkan supaya pemain tinggal mencoba lagi.
      setGalatSimpan(pesanGalat(error));
    } finally {
      setSibuk(false);
    }
  }

  const keMenu = (): void => reset({ id: 'menuUtama', params: undefined });
  const mulaiTutorial = (): void =>
    reset({ id: 'menuUtama', params: undefined }, { id: 'tutorial', params: undefined });

  return (
    <section class="layar layar-profil" aria-labelledby="profil-judul">
      <Panel kelas="profil-panel">
        {langkah === 'nama' ? (
          <form
            class="profil-isi"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              void simpan();
            }}
          >
            <h1 id="profil-judul" class="profil-judul">
              {TEKS_PROFIL.judulNama}
            </h1>
            <Isian
              label={TEKS_PROFIL.labelNama}
              nilai={nama}
              onUbah={(nilai) => {
                setNama(nilai);
                if (galat) setGalat(null);
              }}
              keterangan={TEKS_PROFIL.keterangan}
              galat={galat}
              autoFocus
            />
            {galatSimpan ? (
              <p class="dialog-galat" role="alert">
                {galatSimpan}
              </p>
            ) : null}
            <div class="profil-aksi">
              <Tombol varian="utama" penuh tipe="submit" disabled={sibuk}>
                {sibuk ? TEKS_PROFIL.menyimpan : TEKS_PROFIL.simpan}
              </Tombol>
            </div>
          </form>
        ) : (
          <div class="profil-isi">
            <h1 id="profil-judul" class="profil-judul">
              {TEKS_PROFIL.judulTawaran(tersimpan)}
            </h1>
            <p>{TEKS_PROFIL.isiTawaran}</p>
            <div class="profil-aksi">
              <Tombol varian="utama" penuh tombolRef={tombolTutorial} onClick={mulaiTutorial}>
                {TEKS_PROFIL.mulaiTutorial}
              </Tombol>
              <Tombol penuh onClick={keMenu}>
                {TEKS_PROFIL.lewati}
              </Tombol>
            </div>
          </div>
        )}
      </Panel>
    </section>
  );
}
