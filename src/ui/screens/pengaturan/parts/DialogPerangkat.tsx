import { useEffect, useState } from 'preact/hooks';
import { useServices } from '../../../../app/context';
import { showToast } from '../../../../app/state';
import type { SpotifyDevice } from '../../../../core/types';
import { Dialog, StatusDaftar, Tombol, type StatusDaftarNilai } from '../../../components';
import { TEKS_SPOTIFY, pesanGalat } from '../../../teks';
import { perangkatDipilih, type PerangkatPilihan } from './perangkatSpotify';

const t = TEKS_SPOTIFY.perangkat;

export interface DialogPerangkatProps {
  onPilih: (pilihan: PerangkatPilihan) => void;
  onTutup: () => void;
  /** Pesan galat dari percobaan sebelumnya, misalnya spotify-tanpa-perangkat, tampil di atas daftar. */
  pesan?: string | null;
}

/** Dialog Putar di mana? (docs/03 bagian 13). Daftar dibaca dari spotify.devices(). */
export function DialogPerangkat({ onPilih, onTutup, pesan }: DialogPerangkatProps) {
  const { spotify } = useServices();
  const [status, setStatus] = useState<StatusDaftarNilai>('memuat');
  const [daftar, setDaftar] = useState<SpotifyDevice[]>([]);
  const [galat, setGalat] = useState<string | undefined>();
  const [percobaan, setPercobaan] = useState(0);
  const browser = spotify.canUseBrowserPlayer();
  const pilihan = perangkatDipilih.value;

  useEffect(() => {
    let hidup = true;
    setStatus('memuat');
    spotify
      .devices()
      .then((hasil) => {
        if (!hidup) return;
        setDaftar(hasil);
        setStatus(hasil.length === 0 && !browser ? 'kosong' : 'siap');
      })
      .catch((error: unknown) => {
        if (!hidup) return;
        setGalat(pesanGalat(error));
        setStatus('galat');
      });
    return () => {
      hidup = false;
    };
  }, [spotify, browser, percobaan]);

  async function bukaSpotify(): Promise<void> {
    try {
      await spotify.openSpotifyApp();
    } catch (error) {
      showToast(pesanGalat(error), 'galat');
    }
  }

  function pilih(p: PerangkatPilihan): void {
    perangkatDipilih.value = p;
    onPilih(p);
  }

  return (
    <Dialog
      judul={t.judul}
      onTutup={onTutup}
      kelas="pg-dialog-perangkat"
      aksi={
        <>
          <Tombol onClick={() => setPercobaan((n) => n + 1)}>{t.muatUlang}</Tombol>
          <Tombol onClick={() => void bukaSpotify()}>{t.bukaSpotify}</Tombol>
          <Tombol onClick={onTutup} fokusAwal>
            {t.tutup}
          </Tombol>
        </>
      }
    >
      {pesan ? (
        <p class="pg-galat" role="alert">
          {pesan}
        </p>
      ) : null}
      <StatusDaftar
        status={status}
        teksMemuat={t.memuat}
        teksKosong={t.kosong}
        teksGalat={galat}
        onCobaLagi={() => setPercobaan((n) => n + 1)}
        isiLamaTampil
      >
        <ul class="pg-perangkat" aria-label={t.daftarAria}>
          {browser ? (
            <li>
              <button
                type="button"
                class="pg-perangkat-baris"
                aria-pressed={pilihan?.mode === 'browser'}
                onClick={() => pilih({ mode: 'browser', nama: t.browser })}
              >
                <span class="pg-perangkat-nama">{t.browser}</span>
                <span class="pg-perangkat-ket">{t.browserKet}</span>
              </button>
            </li>
          ) : null}
          {daftar.map((d) => (
            <li key={d.id}>
              <button
                type="button"
                class="pg-perangkat-baris"
                disabled={d.isRestricted}
                aria-pressed={pilihan?.deviceId === d.id}
                onClick={() => pilih({ mode: 'connect', deviceId: d.id, nama: d.name })}
              >
                <span class="pg-perangkat-nama">{d.name}</span>
                <span class="pg-perangkat-ket">
                  {[d.type, d.isActive ? t.aktif : null, d.isRestricted ? t.terbatas : null]
                    .filter(Boolean)
                    .join(' . ')}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </StatusDaftar>
    </Dialog>
  );
}
