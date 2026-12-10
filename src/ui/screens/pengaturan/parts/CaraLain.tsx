import { useEffect, useRef, useState } from 'preact/hooks';
import { useServices } from '../../../../app/context';
import type { AnalysisStage, SongAnalysis } from '../../../../core/types';
import { BilahProgres, Panel, Tombol } from '../../../components';
import { TEKS_KETUKAN, TEKS_PERSIAPAN, pesanGalat } from '../../../teks';

const t = TEKS_KETUKAN;

export type CaraKetuk = 'ketuk' | 'manual' | 'pasangan' | 'impor';

/** Analisis dari berkas lokal atau paket chart yang akan disamakan awalnya dengan lagu Spotify. */
export interface SumberAnalisis {
  analysis: SongAnalysis;
  /** Durasi berkas audio, hanya untuk cara pasangan. */
  durasiBerkasSec: number | null;
  nama: string;
}

const LABEL_TAHAP: Record<AnalysisStage, string> = {
  menyiapkan: TEKS_PERSIAPAN.lagu.membacaBerkas,
  spektrum: TEKS_PERSIAPAN.lagu.menghitungSpektrum,
  onset: TEKS_PERSIAPAN.lagu.mencariAwalBunyi,
  tempo: TEKS_PERSIAPAN.lagu.menghitungTempo,
  ketukan: TEKS_PERSIAPAN.lagu.melacakKetukan,
  bass: TEKS_PERSIAPAN.lagu.membacaBass,
  bagian: TEKS_PERSIAPAN.lagu.membagiBagian,
  selesai: TEKS_PERSIAPAN.lagu.menyimpan,
};

export interface CaraLainProps {
  cara: CaraKetuk;
  sumber: SumberAnalisis | null;
  /** Naik tiap kali pemain meminta berkas lain; membuka pemilih berkas lokal lagi. */
  pintaBerkas: number;
  onSumber: (cara: 'pasangan' | 'impor', sumber: SumberAnalisis) => void;
  onManual: () => void;
  onKetuk: () => void;
}

/** Tiga cara lain menyiapkan ketukan: berkas lokal, paket chart, dan BPM sendiri (docs/03 bagian 13). */
export function CaraLain({
  cara,
  sumber,
  pintaBerkas,
  onSumber,
  onManual,
  onKetuk,
}: CaraLainProps) {
  const { platform, audio, analysis, charts } = useServices();
  const [kerja, setKerja] = useState<{ tahap: string; progres: number | null } | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const inputPaket = useRef<HTMLInputElement>(null);

  async function pilihBerkasLokal(): Promise<void> {
    setGalat(null);
    try {
      const berkas = await platform.pickAudioFile();
      if (!berkas) return;
      setKerja({ tahap: t.membaca, progres: null });
      const buffer = await audio.decode(await berkas.arrayBuffer());
      const hasil = await analysis.analyze(buffer, (tahap, p) =>
        setKerja({ tahap: LABEL_TAHAP[tahap], progres: p }),
      );
      onSumber('pasangan', {
        analysis: hasil,
        durasiBerkasSec: buffer.duration,
        nama: berkas.name,
      });
    } catch (error) {
      setGalat(pesanGalat(error));
    } finally {
      setKerja(null);
    }
  }

  // Permintaan berkas lain datang dari dialog peringatan di layar induk; 0 berarti belum ada.
  useEffect(() => {
    if (pintaBerkas > 0) void pilihBerkasLokal();
    // pilihBerkasLokal hanya dibaca saat permintaan baru datang.
  }, [pintaBerkas]);

  async function pilihPaket(e: Event): Promise<void> {
    const input = e.currentTarget as HTMLInputElement;
    const berkas = input.files?.[0];
    input.value = '';
    if (!berkas) return;
    setGalat(null);
    try {
      setKerja({ tahap: t.membaca, progres: null });
      const paket = charts.importPack(await berkas.text());
      onSumber('impor', { analysis: paket.analysis, durasiBerkasSec: null, nama: berkas.name });
    } catch (error) {
      setGalat(pesanGalat(error));
    } finally {
      setKerja(null);
    }
  }

  const sibuk = kerja !== null;
  return (
    <Panel kelas="pg-cara-lain">
      <h2 class="pg-seksi-judul">{t.caraLain}</h2>
      <div class="pg-cara-daftar">
        <Tombol
          aktif={cara === 'pasangan'}
          disabled={sibuk}
          onClick={() => void pilihBerkasLokal()}
        >
          {t.pasangan}
        </Tombol>
        <Tombol
          aktif={cara === 'impor'}
          disabled={sibuk}
          onClick={() => inputPaket.current?.click()}
        >
          {t.impor}
        </Tombol>
        <Tombol aktif={cara === 'manual'} disabled={sibuk} onClick={onManual}>
          {t.manual}
        </Tombol>
        {cara !== 'ketuk' ? (
          <Tombol varian="senyap" disabled={sibuk} onClick={onKetuk}>
            {t.kembaliKeKetuk}
          </Tombol>
        ) : null}
      </div>
      <input
        ref={inputPaket}
        class="sr-saja"
        type="file"
        accept="application/json,.json"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => void pilihPaket(e)}
      />
      {kerja ? (
        <div class="pg-kerja" role="status" aria-live="polite">
          <p>{t.menganalisis(kerja.tahap)}</p>
          {kerja.progres !== null ? (
            <BilahProgres nilai={kerja.progres} label={kerja.tahap} />
          ) : null}
        </div>
      ) : null}
      {sumber && !kerja ? <p class="pg-ket">{t.sumberDipakai(sumber.nama)}</p> : null}
      {galat ? (
        <p class="pg-galat" role="alert">
          {galat}
        </p>
      ) : null}
      <p class="pg-ket">{t.catatan}</p>
    </Panel>
  );
}
