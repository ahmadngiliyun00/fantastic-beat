import { useState } from 'preact/hooks';
import { useServices } from '../../../../app/context';
import { navigate } from '../../../../app/router';
import { selectedSong, showToast } from '../../../../app/state';
import type { LocalSongRecord } from '../../../../core/types';
import { DialogKonfirmasi, StatusDaftar, Tombol, TombolIkon } from '../../../components';
import { formatDurasi } from '../../../format';
import { NAMA_PERINGKAT, TEKS_LOKAL, TEKS_PUSTAKA, TEKS_UMUM, pesanGalat } from '../../../teks';
import { BarisLagu } from './BarisLagu';
import { DialogInfoLagu } from './DialogInfoLagu';
import { useMuat } from './useMuat';
import { useRekor } from './useRekor';

function urutkan(daftar: LocalSongRecord[]): LocalSongRecord[] {
  return [...daftar].sort((a, b) => b.addedAt - a.addedAt);
}

/** Lagu dari perangkat: tambah berkas, pilih, atau hapus (docs/03 bagian 5, tab Lokal). */
export function TabLokal() {
  const { storage, platform } = useServices();
  const muat = useMuat(async () => urutkan(await storage.listLocalSongs()), [storage]);
  const daftar = muat.data ?? [];
  const rekor = useRekor(daftar.map((r) => `lokal:${r.id}`));
  const [berkas, setBerkas] = useState<File | null>(null);
  const [hapus, setHapus] = useState<LocalSongRecord | null>(null);
  const [memilih, setMemilih] = useState(false);

  async function tambah(): Promise<void> {
    if (memilih) return;
    setMemilih(true);
    try {
      const dipilih = await platform.pickAudioFile();
      if (dipilih) setBerkas(dipilih);
    } catch (error) {
      console.error('Pemilih berkas gagal', error);
      showToast(TEKS_LOKAL.galatPilihBerkas, 'galat');
    } finally {
      setMemilih(false);
    }
  }

  function buka(rekaman: LocalSongRecord): void {
    const song = { source: 'lokal', id: rekaman.id } as const;
    selectedSong.value = song;
    navigate('detailLagu', { song });
  }

  async function konfirmasiHapus(rekaman: LocalSongRecord): Promise<void> {
    setHapus(null);
    try {
      await storage.deleteLocalSong(rekaman.id);
      muat.setData(daftar.filter((r) => r.id !== rekaman.id));
      showToast(TEKS_LOKAL.terhapus(rekaman.title));
    } catch (error) {
      showToast(pesanGalat(error), 'galat');
    }
  }

  const status = muat.status === 'siap' && daftar.length === 0 ? 'kosong' : muat.status;

  return (
    <div class="tab-isi">
      <div class="tab-aksi">
        <Tombol ikon="tambah" onClick={() => void tambah()} disabled={memilih}>
          {TEKS_LOKAL.tambah}
        </Tombol>
      </div>
      <StatusDaftar
        status={status}
        teksMemuat={TEKS_LOKAL.memuat}
        teksKosong={TEKS_LOKAL.kosong}
        aksiKosong={{ label: TEKS_LOKAL.tambah, onKlik: () => void tambah() }}
        teksGalat={muat.galat ?? TEKS_UMUM.galatTidakDikenal}
        onCobaLagi={muat.ulang}
      >
        <ul class="daftar daftar-lagu" aria-label={TEKS_PUSTAKA.barisLokalAria}>
          {daftar.map((r) => {
            const grade = rekor[`lokal:${r.id}`];
            return (
              <BarisLagu
                key={r.id}
                judul={r.title}
                meta={TEKS_PUSTAKA.metaLokal(r.artist, formatDurasi(r.durationSec))}
                peringkat={grade ? NAMA_PERINGKAT[grade] : null}
                onPilih={() => buka(r)}
                aksi={
                  <TombolIkon
                    ikon="hapus"
                    label={TEKS_LOKAL.hapusAria(r.title)}
                    onClick={() => setHapus(r)}
                  />
                }
              />
            );
          })}
        </ul>
      </StatusDaftar>
      {berkas ? (
        <DialogInfoLagu
          berkas={berkas}
          onTutup={() => setBerkas(null)}
          onSelesai={(rekaman) => {
            setBerkas(null);
            muat.ulang();
            buka(rekaman);
          }}
        />
      ) : null}
      {hapus ? (
        <DialogKonfirmasi
          judul={TEKS_LOKAL.hapusJudul(hapus.title)}
          isi={TEKS_LOKAL.hapusIsi}
          labelYa={TEKS_LOKAL.hapus}
          bahaya
          onYa={() => void konfirmasiHapus(hapus)}
          onBatal={() => setHapus(null)}
        />
      ) : null}
    </div>
  );
}
