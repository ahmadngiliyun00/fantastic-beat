import { useState } from 'preact/hooks';
import { useServices } from '../../../../app/context';
import type { PlayRequest } from '../../../../app/types';
import type { Section, SongRef } from '../../../../core/types';
import {
  BilahProgres,
  Dialog,
  PilihanSegmen,
  StatusDaftar,
  Tombol,
  useId,
} from '../../../components';
import { formatDurasi } from '../../../format';
import { TEKS_DETAIL, TEKS_PERSIAPAN } from '../../../teks';
import { useMuat } from './useMuat';

type Kecepatan = 75 | 100;

export interface DialogLatihanProps {
  song: Extract<SongRef, { source: 'bawaan' | 'lokal' }>;
  onTutup: () => void;
  onMulai: (practice: NonNullable<PlayRequest['practice']>) => void;
}

/**
 * Panel Latihan: pilih bagian awal dan kecepatan (docs/03 bagian 6). Bagian lagu bawaan dibaca dari
 * analisis komposisinya, jadi lagu itu dirender dulu (hasilnya dipakai ulang saat Main).
 */
export function DialogLatihan({ song, onTutup, onMulai }: DialogLatihanProps) {
  const { songs, storage } = useServices();
  const [progres, setProgres] = useState(0);
  const [indeks, setIndeks] = useState(0);
  const [kecepatan, setKecepatan] = useState<Kecepatan>(100);
  const idBagian = useId('latihan-bagian');
  const t = TEKS_DETAIL.latihanDialog;

  const muat = useMuat<Section[] | null>(async () => {
    if (song.source === 'bawaan') {
      const hasil = await songs.prepare(song.id, setProgres);
      return hasil.analysis.sections;
    }
    const analisis = await storage.getAnalysis(song.id);
    return analisis ? analisis.sections : null;
  }, [song.source, song.id]);

  const bagian = muat.data ?? [];
  const belumAnalisis = muat.status === 'siap' && muat.data === null;
  const kosong = muat.status === 'siap' && muat.data !== null && bagian.length === 0;
  const bisaMulai = muat.status === 'siap' && bagian.length > 0;

  function mulai(): void {
    const awal = bagian[indeks];
    if (!awal) return;
    onMulai({ startSec: awal.t, rate: kecepatan === 75 ? 0.75 : 1 });
  }

  return (
    <Dialog
      judul={t.judul}
      onTutup={onTutup}
      kelas="dialog-latihan"
      aksi={
        <>
          <Tombol onClick={onTutup}>{t.batal}</Tombol>
          <Tombol varian="utama" disabled={!bisaMulai} onClick={mulai} fokusAwal={bisaMulai}>
            {t.mulai}
          </Tombol>
        </>
      }
    >
      <div class="latihan-isi">
        <StatusDaftar
          status={belumAnalisis || kosong ? 'galat' : muat.status}
          teksMemuat={t.memuat}
          teksKosong={t.belumAnalisis}
          teksGalat={belumAnalisis || kosong ? t.belumAnalisis : (muat.galat ?? t.galat)}
          onCobaLagi={belumAnalisis || kosong ? undefined : muat.ulang}
          barisKerangka={1}
        >
          <div class="latihan-bidang">
            <label class="latihan-label" for={idBagian}>
              {t.labelBagian}
            </label>
            <select
              id={idBagian}
              class="pilih"
              value={String(indeks)}
              onChange={(e) => setIndeks(Number((e.currentTarget as HTMLSelectElement).value))}
            >
              {bagian.map((b, i) => (
                <option key={i} value={String(i)}>
                  {t.bagian(i + 1, formatDurasi(b.t))}
                </option>
              ))}
            </select>
          </div>
          <div class="latihan-bidang">
            <span class="latihan-label" id={`${idBagian}-kecepatan`}>
              {t.labelKecepatan}
            </span>
            <PilihanSegmen
              ariaLabel={t.kecepatanAria}
              nilai={kecepatan}
              onUbah={setKecepatan}
              opsi={[
                { nilai: 75, label: '75%' },
                { nilai: 100, label: '100%' },
              ]}
            />
          </div>
          <p class="teks-kedua teks-kecil">{t.keterangan}</p>
        </StatusDaftar>
        {muat.status === 'memuat' && song.source === 'bawaan' ? (
          <BilahProgres nilai={progres} label={TEKS_PERSIAPAN.progresAria(t.memuat)} />
        ) : null}
      </div>
    </Dialog>
  );
}
