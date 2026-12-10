import { useEffect, useRef, useState } from 'preact/hooks';
import { useServices } from '../../../../app/context';
import { isAppError } from '../../../../core/errors';
import type { AnalysisStage, LocalSongRecord } from '../../../../core/types';
import { BilahProgres, Dialog, Isian, Tombol } from '../../../components';
import { formatDurasi } from '../../../format';
import { TEKS_LOKAL, TEKS_PERSIAPAN, pesanGalat } from '../../../teks';
import { formatUkuran, judulDariBerkas, validasiArtis, validasiJudulLagu } from './logika';

const LABEL_TAHAP: Partial<Record<AnalysisStage, string>> = {
  menyiapkan: TEKS_PERSIAPAN.lagu.membacaBerkas,
  spektrum: TEKS_PERSIAPAN.lagu.menghitungSpektrum,
  onset: TEKS_PERSIAPAN.lagu.mencariAwalBunyi,
  tempo: TEKS_PERSIAPAN.lagu.menghitungTempo,
  ketukan: TEKS_PERSIAPAN.lagu.melacakKetukan,
  bass: TEKS_PERSIAPAN.lagu.membacaBass,
  bagian: TEKS_PERSIAPAN.lagu.membagiBagian,
  selesai: TEKS_PERSIAPAN.lagu.menyimpan,
};

type StatusBerkas = 'membaca' | 'siap' | 'galat';

export interface DialogInfoLaguProps {
  berkas: File;
  onTutup: () => void;
  /** Dipanggil setelah lagu tersimpan dan dianalisis. */
  onSelesai: (rekaman: LocalSongRecord) => void;
}

/**
 * Info lagu sebelum analisis (docs/03 bagian 5). Berkas didekode begitu dialog terbuka supaya durasi
 * tampil dan berkas rusak ketahuan sebelum pemain mengisi apa pun.
 */
export function DialogInfoLagu({ berkas, onTutup, onSelesai }: DialogInfoLaguProps) {
  const { audio, storage, analysis } = useServices();
  const [judul, setJudul] = useState(() => judulDariBerkas(berkas.name));
  const [artis, setArtis] = useState('');
  const [status, setStatus] = useState<StatusBerkas>('membaca');
  const [durasi, setDurasi] = useState(0);
  const [galatBerkas, setGalatBerkas] = useState<string | null>(null);
  const [galatIsian, setGalatIsian] = useState<{ judul?: string; artis?: string }>({});
  const [galatSimpan, setGalatSimpan] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [tahap, setTahap] = useState<{ label: string; progres: number } | null>(null);
  const buffer = useRef<AudioBuffer | null>(null);
  const hidup = useRef(true);

  useEffect(() => {
    hidup.current = true;
    void (async () => {
      try {
        const data = await berkas.arrayBuffer();
        const hasil = await audio.decode(data);
        if (!hidup.current) return;
        buffer.current = hasil;
        setDurasi(hasil.duration);
        setStatus('siap');
      } catch (error) {
        if (!hidup.current) return;
        setGalatBerkas(
          isAppError(error) && error.code === 'audio-format'
            ? TEKS_LOKAL.dialog.galatFormat
            : pesanGalat(error),
        );
        setStatus('galat');
      }
    })();
    return () => {
      hidup.current = false;
    };
  }, [berkas, audio]);

  async function analisis(): Promise<void> {
    const hasilJudul = validasiJudulLagu(judul);
    const hasilArtis = validasiArtis(artis);
    if (hasilJudul.galat || hasilArtis.galat) {
      setGalatIsian({
        judul: hasilJudul.galat ?? undefined,
        artis: hasilArtis.galat ?? undefined,
      });
      return;
    }
    const data = buffer.current;
    if (!data || sibuk) return;
    setGalatIsian({});
    setGalatSimpan(null);
    setSibuk(true);
    setTahap({ label: TEKS_LOKAL.dialog.menyimpan, progres: 0 });
    try {
      const rekaman = await storage.addLocalSong(berkas, {
        title: hasilJudul.nilai,
        artist: hasilArtis.nilai,
        durationSec: data.duration,
      });
      const hasil = await analysis.analyze(data, (nama, p) => {
        if (hidup.current)
          setTahap({ label: LABEL_TAHAP[nama] ?? TEKS_PERSIAPAN.lagu.menghitungTempo, progres: p });
      });
      await storage.putAnalysis(rekaman.id, hasil);
      if (hidup.current) onSelesai(rekaman);
    } catch (error) {
      if (!hidup.current) return;
      console.error('Impor lagu gagal', error);
      setGalatSimpan(pesanGalat(error));
      setSibuk(false);
      setTahap(null);
    }
  }

  const ukuran = formatUkuran(berkas.size);
  const keterangan =
    status === 'siap'
      ? TEKS_LOKAL.dialog.berkas(berkas.name, ukuran, formatDurasi(durasi))
      : TEKS_LOKAL.dialog.berkasMembaca(berkas.name, ukuran);

  return (
    <Dialog
      judul={TEKS_LOKAL.dialog.judul}
      onTutup={onTutup}
      kelas="dialog-info-lagu"
      aksi={
        <>
          <Tombol onClick={onTutup}>{TEKS_LOKAL.dialog.batal}</Tombol>
          <Tombol
            varian="utama"
            disabled={status !== 'siap' || sibuk}
            onClick={() => void analisis()}
          >
            {TEKS_LOKAL.dialog.analisis}
          </Tombol>
        </>
      }
    >
      <div class="dialog-isian">
        <Isian
          label={TEKS_LOKAL.dialog.labelJudul}
          nilai={judul}
          onUbah={setJudul}
          onEnter={() => void analisis()}
          galat={galatIsian.judul ?? null}
          maxLength={120}
          autoFocus
        />
        <Isian
          label={TEKS_LOKAL.dialog.labelArtis}
          nilai={artis}
          onUbah={setArtis}
          onEnter={() => void analisis()}
          galat={galatIsian.artis ?? null}
          keterangan={TEKS_LOKAL.dialog.keteranganArtis}
          maxLength={120}
        />
        <p class="teks-kedua teks-kecil dialog-berkas">{keterangan}</p>
        {status === 'membaca' ? (
          <p class="status-memuat" role="status">
            {TEKS_LOKAL.dialog.membaca}
          </p>
        ) : null}
        {galatBerkas ? (
          <p class="dialog-galat" role="alert">
            {galatBerkas}
          </p>
        ) : null}
        {tahap ? (
          <div class="dialog-progres" role="status" aria-live="polite">
            <span>{tahap.label}</span>
            <BilahProgres nilai={tahap.progres} label={TEKS_PERSIAPAN.progresAria(tahap.label)} />
            <span class="teks-kedua teks-kecil">{TEKS_PERSIAPAN.keteranganAnalisis}</span>
          </div>
        ) : null}
        {galatSimpan ? (
          <p class="dialog-galat" role="alert">
            {galatSimpan}
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}
