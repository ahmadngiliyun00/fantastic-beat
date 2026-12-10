import { useEffect, useRef, useState } from 'preact/hooks';
import { useController, useServices } from '../../app/context';
import { back, canGoBack, paramsOf, replace, reset } from '../../app/router';
import type { CancelToken } from '../../app/GameController';
import type { PrepStage } from '../../app/types';
import { BilahProgres, Ikon, Panel, Tombol, useKembali, useScene } from '../components';
import { TEKS_PERSIAPAN, pesanGalat } from '../teks';

function tandaTahap(state: PrepStage['state']) {
  if (state === 'selesai') return <Ikon nama="centang" />;
  if (state === 'berjalan') return <Ikon nama="tahapBerjalan" />;
  if (state === 'gagal') return <Ikon nama="silang" />;
  return <Ikon nama="tahapBelum" />;
}

const KETERANGAN_TAHAP: Record<PrepStage['state'], string> = {
  selesai: TEKS_PERSIAPAN.tahapSelesai,
  berjalan: TEKS_PERSIAPAN.tahapAktif,
  gagal: TEKS_PERSIAPAN.tahapGagal,
  belum: TEKS_PERSIAPAN.tahapBelum,
};

/** Judul lagu untuk kepala layar: lagu lokal baru diketahui setelah daftar dibaca. */
function useJudulLagu(): string {
  const { songs, storage } = useServices();
  const request = paramsOf('persiapanLagu')?.request;
  const [judul, setJudul] = useState('lagu');
  useEffect(() => {
    const song = request?.song;
    if (!song) return;
    if (song.source === 'spotify') {
      setJudul(song.track.name);
    } else if (song.source === 'bawaan') {
      setJudul(songs.list().find((s) => s.id === song.id)?.title ?? 'lagu');
    } else {
      void storage
        .listLocalSongs()
        .then((list) => setJudul(list.find((r) => r.id === song.id)?.title ?? 'lagu'))
        .catch(() => undefined);
    }
  }, [request, songs, storage]);
  return judul;
}

/** Persiapan lagu: tahap per sumber, progres, galat per tahap, dan Batal (docs/03 bagian 7). */
export function Persiapan() {
  const controller = useController();
  const request = paramsOf('persiapanLagu')?.request;
  const judul = useJudulLagu();
  const [tahap, setTahap] = useState<PrepStage[]>([]);
  const [galat, setGalat] = useState<string | null>(null);
  const [percobaan, setPercobaan] = useState(0);
  const token = useRef<CancelToken>({ cancelled: false });
  useScene({ kind: 'menu', stage: 'orbit-neon', mood: 'menu' });

  useEffect(() => {
    if (!request) return;
    const sesi: CancelToken = { cancelled: false };
    token.current = sesi;
    setGalat(null);
    controller
      .prepare(request, setTahap, sesi)
      .then((hasil) => {
        if (hasil === 'selesai' && !sesi.cancelled) replace('permainan');
      })
      .catch((error: unknown) => {
        if (!sesi.cancelled) setGalat(pesanGalat(error));
      });
    return () => {
      sesi.cancelled = true;
    };
  }, [request, controller, percobaan]);

  function batal(): void {
    token.current.cancelled = true;
    controller.exit();
    if (canGoBack()) back();
    else reset({ id: 'menuUtama', params: undefined });
  }
  useKembali(batal);

  const sedangAnalisis = tahap.some((t) => t.id === 'spektrum');

  if (!request) {
    return (
      <section class="layar layar-persiapan" aria-labelledby="persiapan-judul">
        <Panel kelas="persiapan-panel">
          <h1 id="persiapan-judul">{TEKS_PERSIAPAN.judul('lagu')}</h1>
          <Tombol onClick={batal}>{TEKS_PERSIAPAN.batal}</Tombol>
        </Panel>
      </section>
    );
  }

  return (
    <section class="layar layar-persiapan" aria-labelledby="persiapan-judul">
      <Panel kelas="persiapan-panel">
        <h1 id="persiapan-judul" class="persiapan-judul">
          {TEKS_PERSIAPAN.judul(judul)}
        </h1>
        <ol class="tahap-daftar" aria-live="polite">
          {tahap.map((t) => (
            <li
              key={t.id}
              class={`tahap tahap-${t.state}`}
              aria-current={t.state === 'berjalan' ? 'step' : undefined}
            >
              <span class="tahap-tanda">{tandaTahap(t.state)}</span>
              <span class="tahap-isi">
                <span class="tahap-label">{t.label}</span>
                <span class="sr-saja">{`, ${KETERANGAN_TAHAP[t.state]}`}</span>
                {t.state === 'berjalan' && t.progress !== undefined ? (
                  <BilahProgres
                    nilai={t.progress}
                    label={TEKS_PERSIAPAN.progresAria(t.label)}
                    teksNilai={`${t.label}, ${Math.round(t.progress * 100)} persen`}
                  />
                ) : null}
              </span>
            </li>
          ))}
        </ol>
        {sedangAnalisis ? (
          <p class="teks-kedua teks-kecil">{TEKS_PERSIAPAN.keteranganAnalisis}</p>
        ) : null}
        {galat ? (
          <p class="persiapan-galat" role="alert">
            <Ikon nama="peringatan" />
            <span>{galat}</span>
          </p>
        ) : null}
        <div class="persiapan-aksi">
          <Tombol onClick={batal} fokusAwal>
            {TEKS_PERSIAPAN.batal}
          </Tombol>
          {galat ? (
            <Tombol onClick={() => setPercobaan((n) => n + 1)}>{TEKS_PERSIAPAN.cobaLagi}</Tombol>
          ) : null}
        </div>
      </Panel>
    </section>
  );
}
