import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { spotifyMode } from '../../../app/gameLogic';
import { useServices } from '../../../app/context';
import { back, navigate, paramsOf } from '../../../app/router';
import { settings, showToast } from '../../../app/state';
import { isAppError } from '../../../core/errors';
import type { SongPlayer } from '../../../core/services';
import type { SpotifyPrep, TapTempoResult } from '../../../core/types';
import {
  Dialog,
  Isian,
  Layar,
  Panel,
  PilihanSegmen,
  StatusDaftar,
  Tombol,
  useScene,
} from '../../components';
import { formatAngka } from '../../format';
import { TEKS_KETUKAN, TEKS_UMUM, pesanGalat } from '../../teks';
import { AreaKetuk } from './parts/AreaKetuk';
import { CaraLain, type CaraKetuk, type SumberAnalisis } from './parts/CaraLain';
import { DialogPerangkat } from './parts/DialogPerangkat';
import {
  BATAS_STABIL_MS,
  KETUKAN_MINIMAL,
  KETUKAN_MINIMAL_MANUAL,
  bacaBpm,
  fasePadaBpm,
  formatDetik,
  geserAnalisis,
  hitungGeser,
  perkiraanGeserDetik,
  versiMungkinBeda,
} from './parts/ketukanLogika';
import { perangkatDipilih } from './parts/perangkatSpotify';
import './parts/pengaturan.css';

const t = TEKS_KETUKAN;

type FasePutar = 'belum' | 'menyambung' | 'main' | 'berhenti';
type Konfirmasi = null | 'belum-stabil' | 'versi';

interface Ukuran {
  bpm: number | null;
  firstBeatSec: number | null;
  stabilityMs: number | null;
}

function ukurKetukan(
  taps: readonly number[],
  cara: CaraKetuk,
  bpmManual: number | null,
  estimasi: (taps: number[]) => TapTempoResult,
): Ukuran {
  const kosong: Ukuran = { bpm: null, firstBeatSec: null, stabilityMs: null };
  if (cara === 'manual') {
    const fase = bpmManual === null ? null : fasePadaBpm(taps, bpmManual);
    return fase
      ? { bpm: bpmManual, firstBeatSec: fase.firstBeatSec, stabilityMs: fase.stabilityMs }
      : kosong;
  }
  if (taps.length < 2) return kosong;
  try {
    const hasil = estimasi([...taps]);
    return { bpm: hasil.bpm, firstBeatSec: hasil.firstBeatSec, stabilityMs: hasil.stabilityMs };
  } catch {
    // Estimator menolak ketukan yang belum cukup beraturan; angka dikosongkan sampai ketukan bertambah.
    return kosong;
  }
}

/** Persiapan ketukan (docs/03 bagian 13): BPM dan awal lagu dari ketukan pemain, tanpa menganalisis audio Spotify. */
export function PersiapanKetukan() {
  const { spotify, storage, charts } = useServices();
  const track = paramsOf('persiapanKetukan')?.track;
  const [cara, setCara] = useState<CaraKetuk>('ketuk');
  const [sumber, setSumber] = useState<SumberAnalisis | null>(null);
  const [biramaPer, setBiramaPer] = useState(4);
  const [taps, setTaps] = useState<number[]>([]);
  const [fasePutar, setFasePutar] = useState<FasePutar>('belum');
  const [galat, setGalat] = useState<string | null>(null);
  const [dialogPerangkat, setDialogPerangkat] = useState<{ pesan: string | null } | null>(null);
  const [konfirmasi, setKonfirmasi] = useState<Konfirmasi>(null);
  const [bpmTeks, setBpmTeks] = useState('');
  const [menyimpan, setMenyimpan] = useState(false);
  const [pintaBerkas, setPintaBerkas] = useState(0);
  const pemutar = useRef<SongPlayer | null>(null);
  const faseRef = useRef<FasePutar>('belum');
  useScene({ kind: 'menu', stage: 'orbit-neon', mood: 'menu' });

  function ubahFase(f: FasePutar): void {
    faseRef.current = f;
    setFasePutar(f);
  }

  function lepasPemutar(): void {
    const p = pemutar.current;
    pemutar.current = null;
    if (!p) return;
    // Henti dan buang tidak boleh melempar ke pemanggil: layar sudah ditutup atau diulang.
    void p.stop().catch(() => undefined);
    p.dispose();
  }

  useEffect(() => () => lepasPemutar(), []);

  const bpmManual = cara === 'manual' ? bacaBpm(bpmTeks) : null;
  const ukuran = useMemo(
    () => ukurKetukan(taps, cara, bpmManual, (x) => charts.estimateTempoFromTaps(x)),
    [taps, cara, bpmManual, charts],
  );
  const minimal = cara === 'manual' ? KETUKAN_MINIMAL_MANUAL : KETUKAN_MINIMAL;
  const cukup = taps.length >= minimal && (cara !== 'manual' || bpmManual !== null);
  const stabil = ukuran.stabilityMs !== null && ukuran.stabilityMs < BATAS_STABIL_MS;
  const durasiSec = track ? track.durationMs / 1000 : 0;
  const geser =
    ukuran.bpm !== null && ukuran.stabilityMs !== null
      ? perkiraanGeserDetik(ukuran.stabilityMs, taps.length, ukuran.bpm, durasiSec)
      : null;

  const pilihan = perangkatDipilih.value;
  const modeOtomatis = spotifyMode(
    settings.value.spotify.preferredPlayer,
    spotify.canUseBrowserPlayer(),
  );
  const namaPerangkat =
    pilihan?.nama ?? (modeOtomatis === 'browser' ? 'Browser ini' : t.perangkatBelum);

  async function putar(): Promise<void> {
    if (!track) return;
    setGalat(null);
    let target = perangkatDipilih.value;
    if (!target) {
      if (modeOtomatis === 'browser') target = { mode: 'browser', nama: 'Browser ini' };
      else {
        setDialogPerangkat({ pesan: null });
        return;
      }
    }
    ubahFase('menyambung');
    lepasPemutar();
    setTaps([]);
    try {
      const player = await spotify.createPlayer(track, {
        mode: target.mode,
        deviceId: target.deviceId,
        audioOffsetMs: settings.value.audio.audioOffsetMs,
      });
      pemutar.current = player;
      player.onEnded(() => {
        if (pemutar.current === player) ubahFase('berhenti');
      });
      await player.play(0);
      if (pemutar.current === player) ubahFase('main');
    } catch (error) {
      lepasPemutar();
      ubahFase('belum');
      const pesan = pesanGalat(error);
      setGalat(pesan);
      if (isAppError(error) && error.code === 'spotify-tanpa-perangkat') {
        setDialogPerangkat({ pesan });
      }
    }
  }

  function ketuk(perfMs: number): void {
    const player = pemutar.current;
    if (!player || faseRef.current !== 'main') return;
    const waktu = player.toSongTime(perfMs);
    setTaps((lama) => [...lama, waktu]);
  }

  async function ulangi(): Promise<void> {
    setTaps([]);
    setKonfirmasi(null);
    setGalat(null);
    const player = pemutar.current;
    if (!player) {
      await putar();
      return;
    }
    ubahFase('menyambung');
    try {
      await player.play(0);
      if (pemutar.current === player) ubahFase('main');
    } catch (error) {
      lepasPemutar();
      ubahFase('belum');
      setGalat(pesanGalat(error));
    }
  }

  function batal(): void {
    lepasPemutar();
    back();
  }

  function susunPersiapan(): SpotifyPrep | null {
    if (!track) return null;
    const dasar = { trackId: track.id, updatedAt: Date.now() };
    if (cara === 'ketuk' || cara === 'manual') {
      if (ukuran.bpm === null || ukuran.firstBeatSec === null) return null;
      return {
        ...dasar,
        bpm: Math.round(ukuran.bpm * 100) / 100,
        firstBeatSec: ukuran.firstBeatSec,
        beatsPerBar: biramaPer,
        source: cara,
      };
    }
    if (!sumber) return null;
    const hasil = geserAnalisis(sumber.analysis, hitungGeser(taps, sumber.analysis.beats));
    const awal = hasil.downbeats[0] ?? hasil.beats[0];
    if (awal === undefined) return null;
    return {
      ...dasar,
      bpm: sumber.analysis.tempo[0]?.bpm ?? ukuran.bpm ?? 120,
      firstBeatSec: awal,
      beatsPerBar: hasil.beatsPerBar,
      source: cara === 'pasangan' ? 'pasangan-lokal' : 'impor',
      analysis: hasil,
    };
  }

  async function simpanSekarang(): Promise<void> {
    setKonfirmasi(null);
    const prep = susunPersiapan();
    if (!prep) {
      setGalat(TEKS_UMUM.galatTidakDikenal);
      return;
    }
    setMenyimpan(true);
    try {
      await storage.putSpotifyPrep(prep);
      lepasPemutar();
      showToast(t.tersimpan);
      back();
    } catch (error) {
      setGalat(pesanGalat(error));
      setMenyimpan(false);
    }
  }

  function simpan(): void {
    if (!cukup) return;
    if (cara === 'pasangan' && sumber && track && ukuran.bpm !== null) {
      const beda = versiMungkinBeda({
        durasiBerkasSec: sumber.durasiBerkasSec ?? sumber.analysis.durationSec,
        durasiSpotifySec: durasiSec,
        bpmKetukan: ukuran.bpm,
        bpmAnalisis: sumber.analysis.tempo[0]?.bpm ?? ukuran.bpm,
      });
      if (beda) {
        setKonfirmasi('versi');
        return;
      }
    }
    if ((cara === 'ketuk' || cara === 'manual') && !stabil) {
      setKonfirmasi('belum-stabil');
      return;
    }
    void simpanSekarang();
  }

  function pakaiSumber(jenis: 'pasangan' | 'impor', s: SumberAnalisis): void {
    setSumber(s);
    setCara(jenis);
    setTaps([]);
  }

  function pakaiKetukSaja(): void {
    setSumber(null);
    setCara('ketuk');
    setTaps([]);
  }

  if (!track) {
    return (
      <Layar judul={t.judul} kelas="pg-layar" lebarMaks={560} kembali={{ label: t.kembali }}>
        <div class="pg-badan">
          <Panel>
            <StatusDaftar
              status="kosong"
              teksMemuat={TEKS_UMUM.memuat}
              teksKosong={t.tanpaLagu}
              aksiKosong={{
                label: t.kePustaka,
                onKlik: () => navigate('pustaka', { tab: 'spotify' }),
              }}
            />
          </Panel>
        </div>
      </Layar>
    );
  }

  const kurang = Math.max(0, minimal - taps.length);
  const instruksi =
    cara === 'manual'
      ? t.petunjukManual
      : cara === 'pasangan'
        ? t.petunjukPasangan
        : cara === 'impor'
          ? t.petunjukImpor
          : t.petunjuk(namaPerangkat);
  const bpmGalat = cara === 'manual' && bpmTeks.trim() !== '' && bpmManual === null;
  const putarSedang = fasePutar === 'menyambung';

  return (
    <Layar
      judul={t.judul}
      kelas="pg-layar"
      lebarMaks={880}
      kembali={{ label: t.kembali, onKlik: batal }}
    >
      <div class="pg-badan pg-ketukan">
        <div class="pg-ketukan-kolom">
          <Panel kelas="pg-ketukan-kiri">
            <div class="pg-ketukan-kepala">
              <p class="pg-ringkas">{t.ringkasan(track.name, namaPerangkat)}</p>
              <Tombol varian="senyap" onClick={() => setDialogPerangkat({ pesan: null })}>
                {pilihan ? t.gantiPerangkat : t.pilihPerangkat}
              </Tombol>
            </div>

            <p>{instruksi}</p>
            <div class="pg-kelompok">
              <span class="pg-label" aria-hidden="true">
                {t.birama}
              </span>
              <PilihanSegmen<number>
                ariaLabel={t.birama}
                nilai={biramaPer}
                opsi={[4, 3].map((n) => ({ nilai: n, label: t.biramaOpsi(n) }))}
                onUbah={setBiramaPer}
              />
            </div>
            {cara === 'manual' ? (
              <Isian
                label={t.bpmLabel}
                nilai={bpmTeks}
                maxLength={7}
                keterangan={t.bpmKet}
                galat={bpmGalat ? t.bpmGalat : null}
                onUbah={setBpmTeks}
              />
            ) : null}
            <div class="pg-angka-ketukan">
              <dl class="pg-angka-daftar" aria-live="polite">
                <div>
                  <dt>{t.angkaKetukan}</dt>
                  <dd class="angka">{formatAngka(taps.length)}</dd>
                </div>
                <div>
                  <dt>{t.angkaBpm}</dt>
                  <dd class="angka">
                    {ukuran.bpm === null ? '-' : ukuran.bpm.toFixed(1).replace('.', ',')}
                  </dd>
                </div>
                <div>
                  <dt>{t.statusJudul}</dt>
                  <dd>{ukuran.stabilityMs === null ? '-' : stabil ? t.stabil : t.belumStabil}</dd>
                </div>
              </dl>
              <p class="pg-ket angka">
                {geser === null ? t.geser('-') : t.geser(formatDetik(geser))}
              </p>
            </div>
          </Panel>

          <Panel kelas="pg-ketukan-kanan">
            {fasePutar === 'belum' || fasePutar === 'berhenti' || putarSedang ? (
              <Tombol varian="utama" disabled={putarSedang} onClick={() => void putar()}>
                {putarSedang ? t.memutar : fasePutar === 'berhenti' ? t.ulangi : t.putar}
              </Tombol>
            ) : null}
            {fasePutar === 'berhenti' ? (
              <p class="pg-ket" role="status">
                {t.lagiBerhenti}
              </p>
            ) : null}
            <AreaKetuk
              aktif={fasePutar === 'main'}
              onKetuk={ketuk}
              label={t.areaKetuk}
              ariaLabel={t.areaKetukAria}
              teksMati={t.areaKetukMati}
            />
            <div class="pg-aksi">
              <Tombol onClick={batal}>{t.batal}</Tombol>
              <Tombol onClick={() => void ulangi()} disabled={fasePutar === 'belum' || putarSedang}>
                {t.ulangi}
              </Tombol>
              <Tombol varian="utama" disabled={!cukup || menyimpan} onClick={simpan}>
                {t.simpan}
              </Tombol>
            </div>
            {!cukup ? (
              <p class="pg-ket" aria-live="polite">
                {cara === 'manual' && bpmManual === null && taps.length >= minimal
                  ? t.bpmGalat
                  : t.butuh(kurang)}
              </p>
            ) : null}
            {galat ? (
              <p class="pg-galat" role="alert">
                {galat}
              </p>
            ) : null}
          </Panel>
        </div>

        <CaraLain
          cara={cara}
          sumber={sumber}
          pintaBerkas={pintaBerkas}
          onSumber={pakaiSumber}
          onManual={() => {
            setSumber(null);
            setCara('manual');
            setTaps([]);
          }}
          onKetuk={pakaiKetukSaja}
        />
      </div>

      {dialogPerangkat ? (
        <DialogPerangkat
          pesan={dialogPerangkat.pesan}
          onTutup={() => setDialogPerangkat(null)}
          onPilih={() => setDialogPerangkat(null)}
        />
      ) : null}

      {konfirmasi === 'belum-stabil' ? (
        <Dialog
          judul={t.konfirmasiJudul}
          onTutup={() => setKonfirmasi(null)}
          aksi={
            <>
              <Tombol fokusAwal onClick={() => void ulangi()}>
                {t.konfirmasiUlang}
              </Tombol>
              <Tombol onClick={() => void simpanSekarang()}>{t.konfirmasiSimpan}</Tombol>
            </>
          }
        >
          <p>{t.konfirmasi}</p>
        </Dialog>
      ) : null}

      {konfirmasi === 'versi' ? (
        <Dialog
          judul={t.versiJudul}
          onTutup={() => setKonfirmasi(null)}
          aksi={
            <>
              <Tombol
                fokusAwal
                onClick={() => {
                  setKonfirmasi(null);
                  setPintaBerkas((n) => n + 1);
                }}
              >
                {t.versiLain}
              </Tombol>
              <Tombol onClick={() => void simpanSekarang()}>{t.versiPakai}</Tombol>
            </>
          }
        >
          <p>{t.versiBeda}</p>
        </Dialog>
      ) : null}
    </Layar>
  );
}
