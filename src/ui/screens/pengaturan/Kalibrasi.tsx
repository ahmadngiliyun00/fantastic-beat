import { useEffect, useRef, useState } from 'preact/hooks';
import { useServices } from '../../../app/context';
import { back } from '../../../app/router';
import { settings, showToast, updateSettings } from '../../../app/state';
import type { Metronome } from '../../../core/services';
import { BilahProgres, Layar, Panel, Slider, Tombol, useScene } from '../../components';
import { formatOffset } from '../../format';
import { isAppError } from '../../../core/errors';
import { TEKS_KALIBRASI } from '../../teks';
import { AreaKetuk } from './parts/AreaKetuk';
import { JalurPratinjau } from './parts/JalurPratinjau';
import {
  BPM_KALIBRASI,
  KETUKAN_DICATAT,
  cocokkanKetukan,
  ringkasOffset,
  terlaluTidakRata,
  type RingkasanOffset,
} from './parts/kalibrasiLogika';
import './parts/pengaturan.css';

const t = TEKS_KALIBRASI;
// Satu periode metronom setelah ketukan ke-16 supaya klik terakhir sudah tercatat sebelum dihitung.
const TUNGGU_HITUNG_MS = 700;

type Fase = 'siap' | 'jalan' | 'hitung' | 'hasil' | 'galat';

/**
 * Kalibrasi offset audio dan visual (docs/03 bagian 12). Langkah 1 mengukur selisih ketukan
 * pemain dengan klik metronom; langkah 2 menyamakan gambar kristal dengan klik.
 */
export function Kalibrasi() {
  const { audio } = useServices();
  const [langkah, setLangkah] = useState<1 | 2>(1);
  const [fase, setFase] = useState<Fase>('siap');
  const [jumlah, setJumlah] = useState(0);
  const [sementara, setSementara] = useState<number | null>(null);
  const [hasil, setHasil] = useState<RingkasanOffset | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [offsetVisual, setOffsetVisual] = useState(settings.value.audio.visualOffsetMs);
  const [metronomeJalur, setMetronomeJalur] = useState<Metronome | null>(null);
  const metronome = useRef<Metronome | null>(null);
  const ketukan = useRef<number[]>([]);
  const faseRef = useRef<Fase>('siap');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useScene({ kind: 'menu', stage: 'orbit-neon', mood: 'menu' });

  function ubahFase(f: Fase): void {
    faseRef.current = f;
    setFase(f);
  }

  function hentikan(): void {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
    metronome.current?.stop();
    metronome.current = null;
  }

  // Metronom tidak boleh terus berbunyi bila layar ditutup di tengah pengukuran.
  useEffect(() => () => hentikan(), []);

  async function mulai(): Promise<void> {
    hentikan();
    setGalat(null);
    ketukan.current = [];
    setJumlah(0);
    setSementara(null);
    setHasil(null);
    try {
      // Dipanggil dari ketukan tombol, jadi gesture pengguna ada dan konteks audio boleh menyala.
      await audio.unlock();
      const m = audio.createMetronome();
      m.start(BPM_KALIBRASI);
      metronome.current = m;
      ubahFase('jalan');
    } catch (error) {
      setGalat(isAppError(error) ? error.message : t.galatAudio);
      ubahFase('galat');
    }
  }

  function selesaikan(): void {
    const m = metronome.current;
    if (!m) return;
    const selisih = cocokkanKetukan(ketukan.current, m.clickTimesPerfMs()).slice(
      0,
      KETUKAN_DICATAT,
    );
    hentikan();
    setHasil(ringkasOffset(selisih));
    ubahFase('hasil');
  }

  function ketuk(perfMs: number): void {
    const m = metronome.current;
    if (faseRef.current !== 'jalan' || !m) return;
    ketukan.current.push(perfMs);
    const selisih = cocokkanKetukan(ketukan.current, m.clickTimesPerfMs());
    setJumlah(Math.min(KETUKAN_DICATAT, selisih.length));
    setSementara(ringkasOffset(selisih)?.offsetMs ?? null);
    if (selisih.length >= KETUKAN_DICATAT) {
      ubahFase('hitung');
      timer.current = setTimeout(selesaikan, TUNGGU_HITUNG_MS);
    }
  }

  function keLangkah2(): void {
    hentikan();
    const m = audio.createMetronome();
    m.start(BPM_KALIBRASI);
    metronome.current = m;
    setMetronomeJalur(m);
    setLangkah(2);
  }

  function keLangkah1(): void {
    hentikan();
    setMetronomeJalur(null);
    setLangkah(1);
  }

  function simpan(): void {
    updateSettings((s) => ({
      ...s,
      audio: {
        ...s.audio,
        audioOffsetMs: hasil ? hasil.offsetMs : s.audio.audioOffsetMs,
        visualOffsetMs: offsetVisual,
      },
    }));
    hentikan();
    showToast(t.tersimpan);
    back();
  }

  function batal(): void {
    hentikan();
    back();
  }

  const tidakRata = hasil !== null && terlaluTidakRata(hasil);

  return (
    <Layar
      judul={t.judul}
      kelas="pg-layar"
      lebarMaks={640}
      kembali={{ label: t.kembali, onKlik: batal }}
      aksi={<span class="pg-langkah angka">{t.langkah(langkah)}</span>}
    >
      <div class="pg-badan">
        <Panel kelas="pg-kalibrasi">
          {langkah === 1 ? (
            <>
              {fase === 'siap' || fase === 'galat' ? (
                <>
                  <p>{t.petunjuk}</p>
                  {galat ? (
                    <p class="pg-galat" role="alert">
                      {galat}
                    </p>
                  ) : null}
                  <div class="pg-aksi">
                    <Tombol onClick={batal}>{t.batal}</Tombol>
                    <Tombol varian="utama" onClick={() => void mulai()}>
                      {fase === 'galat' ? t.cobaLagi : t.mulai}
                    </Tombol>
                  </div>
                </>
              ) : null}

              {fase === 'jalan' || fase === 'hitung' ? (
                <>
                  <div class="pg-angka-kalibrasi" role="status" aria-live="polite">
                    <p class="angka">{t.progres(jumlah, KETUKAN_DICATAT)}</p>
                    <p class="angka pg-ket">
                      {fase === 'hitung'
                        ? t.menghitung
                        : sementara !== null
                          ? t.sementara(formatOffset(sementara))
                          : t.petunjukSingkat}
                    </p>
                  </div>
                  <BilahProgres
                    nilai={jumlah / KETUKAN_DICATAT}
                    label={t.progres(jumlah, KETUKAN_DICATAT)}
                  />
                  <AreaKetuk
                    aktif={fase === 'jalan'}
                    onKetuk={ketuk}
                    label={t.areaKetuk}
                    ariaLabel={t.areaKetukAria}
                  />
                  <div class="pg-aksi">
                    <Tombol onClick={batal}>{t.batal}</Tombol>
                    <Tombol onClick={() => void mulai()}>{t.ulangi}</Tombol>
                  </div>
                </>
              ) : null}

              {fase === 'hasil' ? (
                <>
                  {hasil ? (
                    <p class="pg-hasil angka" role="status">
                      {t.hasil(formatOffset(hasil.offsetMs))}
                    </p>
                  ) : (
                    <p class="pg-galat" role="alert">
                      {t.tanpaHasil}
                    </p>
                  )}
                  {tidakRata ? (
                    <p class="pg-galat" role="alert">
                      {t.tidakRata}
                    </p>
                  ) : null}
                  <div class="pg-aksi">
                    <Tombol onClick={batal}>{t.batal}</Tombol>
                    <Tombol onClick={() => void mulai()}>{t.ulangi}</Tombol>
                    <Tombol varian="utama" onClick={keLangkah2}>
                      {t.lanjut}
                    </Tombol>
                  </div>
                </>
              ) : null}
            </>
          ) : (
            <>
              <p>{t.petunjukLangkah2}</p>
              {metronomeJalur ? (
                <JalurPratinjau metronome={metronomeJalur} offsetMs={offsetVisual} />
              ) : null}
              <Slider
                label={t.labelSlider}
                nilai={offsetVisual}
                min={-300}
                max={300}
                langkah={1}
                format={formatOffset}
                onUbah={setOffsetVisual}
              />
              <div class="pg-aksi">
                <Tombol onClick={keLangkah1}>{t.kembaliLangkah1}</Tombol>
                <Tombol onClick={batal}>{t.batal}</Tombol>
                <Tombol varian="utama" onClick={simpan}>
                  {t.simpan}
                </Tombol>
              </div>
            </>
          )}
        </Panel>
      </div>
    </Layar>
  );
}
