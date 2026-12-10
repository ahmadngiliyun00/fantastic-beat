import { showToast } from '../../../../app/state';
import { useServices } from '../../../../app/context';
import type { SpotifyDevice } from '../../../../core/types';
import { Dialog, StatusDaftar, Tombol } from '../../../components';
import { TEKS_PERANGKAT, TEKS_UMUM, pesanGalat } from '../../../teks';
import { pilihanPemutar, type PilihanPemutar } from './pemutar';
import { useMuat } from './useMuat';

export interface DialogPerangkatProps {
  onTutup: () => void;
  onPilih: (pilihan: PilihanPemutar) => void;
}

/** Pilih di mana lagu Spotify diputar (docs/03 bagian 13, Pilih perangkat). */
export function DialogPerangkat({ onTutup, onPilih }: DialogPerangkatProps) {
  const { spotify } = useServices();
  const bisaBrowser = spotify.canUseBrowserPlayer();
  const muat = useMuat(() => spotify.devices(), [spotify]);
  const daftar = muat.data ?? [];
  const aktifId = pilihanPemutar.value?.mode === 'connect' ? pilihanPemutar.value.device.id : null;

  async function bukaSpotify(): Promise<void> {
    try {
      await spotify.openSpotifyApp();
    } catch (error) {
      showToast(pesanGalat(error), 'galat');
    }
  }

  const status = muat.status === 'siap' && daftar.length === 0 ? 'kosong' : muat.status;

  return (
    <Dialog
      judul={TEKS_PERANGKAT.judul}
      onTutup={onTutup}
      kelas="dialog-perangkat"
      aksi={
        <>
          <Tombol onClick={onTutup}>{TEKS_UMUM.batal}</Tombol>
          <Tombol onClick={() => void bukaSpotify()}>{TEKS_PERANGKAT.bukaSpotify}</Tombol>
          <Tombol onClick={muat.ulang}>{TEKS_PERANGKAT.muatUlang}</Tombol>
        </>
      }
    >
      <div class="perangkat-isi">
        {bisaBrowser ? (
          <ul class="daftar" aria-label={TEKS_PERANGKAT.browser}>
            <BarisPerangkat
              nama={TEKS_PERANGKAT.browser}
              keterangan={TEKS_PERANGKAT.browserKet}
              dipilih={pilihanPemutar.value?.mode === 'browser'}
              onPilih={() => onPilih({ mode: 'browser' })}
            />
          </ul>
        ) : null}
        <StatusDaftar
          status={status}
          teksMemuat={TEKS_PERANGKAT.memuat}
          teksKosong={TEKS_PERANGKAT.kosong}
          teksGalat={muat.galat ?? undefined}
          onCobaLagi={muat.ulang}
          barisKerangka={2}
        >
          <ul class="daftar" aria-label={TEKS_PERANGKAT.daftarAria}>
            {daftar.map((d: SpotifyDevice) => (
              <BarisPerangkat
                key={d.id}
                nama={d.name}
                keterangan={
                  d.isRestricted
                    ? TEKS_PERANGKAT.tidakBisa
                    : [d.type, d.isActive ? TEKS_PERANGKAT.aktif : ''].filter(Boolean).join(' . ')
                }
                dipilih={aktifId === d.id}
                redup={d.isRestricted}
                onPilih={() => onPilih({ mode: 'connect', device: d })}
              />
            ))}
          </ul>
        </StatusDaftar>
      </div>
    </Dialog>
  );
}

function BarisPerangkat(props: {
  nama: string;
  keterangan: string;
  dipilih: boolean;
  redup?: boolean;
  onPilih: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        class={`perangkat-baris ${props.redup ? 'perangkat-redup' : ''}`}
        aria-pressed={props.redup ? undefined : props.dipilih}
        aria-disabled={props.redup ? 'true' : undefined}
        tabIndex={props.redup ? -1 : undefined}
        onClick={props.redup ? undefined : props.onPilih}
      >
        <span class="perangkat-nama">{props.nama}</span>
        <span class="perangkat-ket teks-kecil">{props.keterangan}</span>
      </button>
    </li>
  );
}
