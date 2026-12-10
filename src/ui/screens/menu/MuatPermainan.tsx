import { useState } from 'preact/hooks';
import { useServices } from '../../../app/context';
import { navigate } from '../../../app/router';
import { showToast } from '../../../app/state';
import type { SaveSlotId, SavedGame } from '../../../core/types';
import { DialogKonfirmasi, Ikon, Layar, StatusDaftar, Tombol, useScene } from '../../components';
import { formatDurasi, formatWaktuLalu } from '../../format';
import { JUDUL_LAYAR, NAMA_TINGKAT, TEKS_MUAT, pesanGalat } from '../../teks';
import './parts/menu.css';
import { periksaSimpanan, simpananUtuh, type MasalahSimpanan } from './parts/logika';
import { useMuat } from './parts/useMuat';

const URUTAN_SLOT: readonly SaveSlotId[] = ['otomatis', 'slot-1', 'slot-2', 'slot-3'];

interface BarisSimpanan {
  slot: SaveSlotId;
  data: SavedGame | null;
  masalah: MasalahSimpanan | null;
  /** Durasi lagu penuh bila diketahui, untuk teks "1.12 dari 1.50". */
  totalSec: number | null;
}

function pesanMasalah(masalah: MasalahSimpanan): string {
  switch (masalah.jenis) {
    case 'rusak':
      return TEKS_MUAT.galatRusak;
    case 'lokal-hilang':
      return TEKS_MUAT.galatLokalHilang(masalah.judul);
    case 'bawaan-hilang':
      return TEKS_MUAT.galatBawaanHilang;
    case 'spotify-putus':
      return TEKS_MUAT.galatSpotify;
    case 'spotify-tanpa-persiapan':
      return TEKS_MUAT.galatSpotifyTanpaPersiapan;
  }
}

/** Muat permainan: slot Otomatis dan slot 1 sampai 3 (docs/03 bagian 14). */
export function MuatPermainan() {
  const { storage, songs, spotify } = useServices();
  useScene({ kind: 'menu', stage: 'orbit-neon', mood: 'menu' });
  const [hapus, setHapus] = useState<SaveSlotId | null>(null);

  const muat = useMuat<BarisSimpanan[]>(async () => {
    const [tersimpan, lokal] = await Promise.all([storage.listSaves(), storage.listLocalSongs()]);
    const bawaan = songs.list();
    const peta = new Map(tersimpan.map((s) => [s.slot, s.data]));
    const spotifyIds = new Set<string>();
    for (const { data } of tersimpan) {
      if (data?.song?.source === 'spotify') spotifyIds.add(data.song.track.id);
    }
    const denganPersiapan = new Set<string>();
    await Promise.all(
      [...spotifyIds].map(async (id) => {
        try {
          if (await storage.getSpotifyPrep(id)) denganPersiapan.add(id);
        } catch {
          // Persiapan yang tidak terbaca dianggap belum ada; pemain diminta menyiapkannya lagi.
        }
      }),
    );
    const konteks = {
      bawaanIds: new Set(bawaan.map((b) => b.id)),
      lokal: new Map(lokal.map((r) => [r.id, r])),
      spotifyTersambung: spotify.connected,
      spotifyDenganPersiapan: denganPersiapan,
    };
    return URUTAN_SLOT.map((slot): BarisSimpanan => {
      const data = peta.get(slot) ?? null;
      if (!data) return { slot, data: null, masalah: null, totalSec: null };
      let totalSec: number | null = null;
      if (simpananUtuh(data)) {
        if (data.song.source === 'bawaan') {
          const id = data.song.id;
          totalSec = bawaan.find((b) => b.id === id)?.durationSec ?? null;
        } else if (data.song.source === 'lokal') {
          const id = data.song.id;
          totalSec = lokal.find((r) => r.id === id)?.durationSec ?? null;
        } else {
          totalSec = data.song.track.durationMs / 1000;
        }
      }
      return { slot, data, masalah: periksaSimpanan(data, konteks), totalSec };
    });
  }, [storage]);

  const baris = muat.data ?? [];
  const semuaKosong = baris.every((b) => b.data === null);
  const status = muat.status === 'siap' && semuaKosong ? 'kosong' : muat.status;

  function muatSimpanan(item: BarisSimpanan): void {
    const data = item.data;
    if (!data || item.masalah) return;
    navigate('persiapanLagu', {
      request: {
        song: data.song,
        difficulty: data.difficulty,
        laneCount: data.laneCount,
        loadout: data.loadout,
        resume: data.snapshot,
      },
    });
  }

  async function hapusSimpanan(slot: SaveSlotId): Promise<void> {
    setHapus(null);
    try {
      await storage.deleteSave(slot);
      showToast(TEKS_MUAT.terhapus(TEKS_MUAT.slot[slot]));
      muat.ulang();
    } catch (error) {
      showToast(pesanGalat(error), 'galat');
    }
  }

  return (
    <Layar
      judul={JUDUL_LAYAR.muatPermainan}
      kembali={{ label: TEKS_MUAT.kembaliKe }}
      lebarMaks={720}
    >
      <StatusDaftar
        status={status}
        teksMemuat={TEKS_MUAT.memuat}
        teksKosong={TEKS_MUAT.kosong}
        aksiKosong={{ label: TEKS_MUAT.kePustaka, onKlik: () => navigate('pustaka') }}
        teksGalat={muat.galat ? TEKS_MUAT.galatBaca : undefined}
        onCobaLagi={muat.ulang}
      >
        <ul class="daftar daftar-simpanan" aria-label={TEKS_MUAT.daftarAria}>
          {baris.map((item) => (
            <KartuSimpanan
              key={item.slot}
              item={item}
              onMuat={() => muatSimpanan(item)}
              onHapus={() => setHapus(item.slot)}
            />
          ))}
        </ul>
      </StatusDaftar>
      {hapus ? (
        <DialogKonfirmasi
          judul={TEKS_MUAT.hapusJudul(TEKS_MUAT.slot[hapus])}
          isi={TEKS_MUAT.hapusIsi}
          labelYa={TEKS_MUAT.hapus}
          bahaya
          onYa={() => void hapusSimpanan(hapus)}
          onBatal={() => setHapus(null)}
        />
      ) : null}
    </Layar>
  );
}

function KartuSimpanan(props: { item: BarisSimpanan; onMuat: () => void; onHapus: () => void }) {
  const { item } = props;
  const namaSlot = TEKS_MUAT.slot[item.slot];
  const data = item.data;
  const bisaDibaca = data !== null && item.masalah?.jenis !== 'rusak';
  return (
    <li class={`simpanan ${data ? '' : 'simpanan-kosong'}`}>
      <div class="simpanan-isi">
        <div class="simpanan-teks">
          <h2 class="simpanan-slot">{namaSlot}</h2>
          {data === null ? (
            <p class="teks-kedua">{TEKS_MUAT.slotKosong}</p>
          ) : bisaDibaca ? (
            <>
              <p class="simpanan-judul">
                {TEKS_MUAT.ringkasan(data.title, NAMA_TINGKAT[data.difficulty], data.laneCount)}
              </p>
              <p class="teks-kedua teks-kecil angka">
                {TEKS_MUAT.posisi(
                  formatDurasi(data.snapshot.t),
                  item.totalSec !== null ? formatDurasi(item.totalSec) : null,
                  formatWaktuLalu(data.savedAt, Date.now()),
                )}
              </p>
            </>
          ) : null}
          {item.masalah ? (
            <p class="simpanan-galat" role="alert">
              <Ikon nama="peringatan" />
              <span>{pesanMasalah(item.masalah)}</span>
            </p>
          ) : null}
        </div>
        {data ? (
          <div class="simpanan-aksi">
            {item.masalah?.jenis === 'spotify-putus' ? (
              <Tombol onClick={() => navigate('spotifyHubungkan')}>{TEKS_MUAT.sambungkan}</Tombol>
            ) : null}
            <Tombol
              disabled={item.masalah !== null}
              ariaLabel={TEKS_MUAT.muatAria(namaSlot)}
              onClick={props.onMuat}
            >
              {TEKS_MUAT.muat}
            </Tombol>
            <Tombol bahaya ariaLabel={TEKS_MUAT.hapusAria(namaSlot)} onClick={props.onHapus}>
              {TEKS_MUAT.hapus}
            </Tombol>
          </div>
        ) : null}
      </div>
    </li>
  );
}
