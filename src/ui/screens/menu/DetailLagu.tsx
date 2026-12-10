import { useMemo, useState } from 'preact/hooks';
import { stageFor } from '../../../app/gameLogic';
import { useServices } from '../../../app/context';
import { trackUrl } from '../../../app/GameController';
import { navigate, paramsOf } from '../../../app/router';
import { profile, selectedSong, settings, showToast, updateSettings } from '../../../app/state';
import { LOADOUT_AWAL } from '../../../app/startHook';
import type { PlayRequest } from '../../../app/types';
import { hashString } from '../../../core/rng';
import type { ChartPack } from '../../../core/services';
import { DIFFICULTIES } from '../../../core/types';
import type {
  Difficulty,
  LaneCount,
  ScoreRecord,
  SongAnalysis,
  SongRef,
  SpotifyPrep,
  SpotifyTrack,
  StageId,
} from '../../../core/types';
import { Layar, PilihanSegmen, Panel, StatusDaftar, Tombol, useScene } from '../../components';
import { formatDurasi } from '../../format';
import { JUDUL_LAYAR, NAMA_TINGKAT, TEKS_DETAIL, pesanGalat } from '../../teks';
import './parts/menu.css';
import { DialogLatihan } from './parts/DialogLatihan';
import { DialogPerangkat } from './parts/DialogPerangkat';
import { LogoSpotify } from './parts/LogoSpotify';
import { formatBpm, idLagu, namaBerkasPaket, teksRekor } from './parts/logika';
import {
  butuhPilihPerangkat,
  modeEfektif,
  permintaanSpotify,
  pilihanPemutar,
  type PilihanPemutar,
} from './parts/pemutar';
import { useMuat } from './parts/useMuat';

/** Ringkasan lagu yang dipakai layar ini, apa pun sumbernya. */
interface InfoLagu {
  judul: string;
  artis: string;
  durasiSec: number;
  bpm: number | null;
  panggung: StageId;
  /** Angka kesulitan 1 sampai 10, hanya untuk lagu bawaan. */
  levels: Record<Difficulty, number> | null;
  /** false bila audio lagu lokal sudah hilang dari penyimpanan. */
  audioAda: boolean;
}

const LAJUR: readonly LaneCount[] = [4, 5];

export function DetailLagu() {
  const { songs, storage } = useServices();
  const song: SongRef | null = paramsOf('detailLagu')?.song ?? selectedSong.value;

  if (!song) {
    return <TanpaLagu />;
  }
  return <IsiDetail song={song} songs={songs} storage={storage} />;
}

function TanpaLagu() {
  useScene({ kind: 'menu', stage: 'orbit-neon', mood: 'menu' });
  return (
    <Layar judul={JUDUL_LAYAR.detailLagu} kembali={{ label: TEKS_DETAIL.kembaliKe }}>
      <StatusDaftar
        status="kosong"
        teksMemuat=""
        teksKosong={TEKS_DETAIL.tanpaLagu}
        aksiKosong={{ label: TEKS_DETAIL.kePustaka, onKlik: () => navigate('pustaka') }}
      />
    </Layar>
  );
}

type Layanan = ReturnType<typeof useServices>;

function IsiDetail({
  song,
  songs,
  storage,
}: {
  song: SongRef;
  songs: Layanan['songs'];
  storage: Layanan['storage'];
}) {
  const { spotify, loadouts, charts, platform } = useServices();
  const gameplay = settings.value.gameplay;
  const { difficulty, laneCount } = gameplay;
  const songId = idLagu(song);
  const muatInfo = useMuat<InfoLagu | null>(async () => {
    if (song.source === 'bawaan') {
      const info = songs.list().find((s) => s.id === song.id);
      if (!info) return null;
      return {
        judul: info.title,
        artis: info.artist,
        durasiSec: info.durationSec,
        bpm: info.bpm,
        panggung: info.stage,
        levels: info.levels,
        audioAda: true,
      };
    }
    if (song.source === 'lokal') {
      const rekaman = (await storage.listLocalSongs()).find((r) => r.id === song.id);
      if (!rekaman) return null;
      const audio = await storage.getLocalSongAudio(song.id);
      return {
        judul: rekaman.title,
        artis: rekaman.artist,
        durasiSec: rekaman.durationSec,
        bpm: null,
        panggung: stageFor(songId, null),
        levels: null,
        audioAda: audio !== null,
      };
    }
    const t = song.track;
    return {
      judul: t.name,
      artis: t.artists.join(', '),
      durasiSec: t.durationMs / 1000,
      bpm: null,
      panggung: stageFor(songId, null),
      levels: null,
      audioAda: true,
    };
  }, [songId]);

  const rekor = useMuat<ScoreRecord | null>(
    () => storage.getBest({ songId, difficulty, laneCount }),
    [songId, difficulty, laneCount],
  );

  const [latihan, setLatihan] = useState(false);
  const [dialogPerangkat, setDialogPerangkat] = useState<null | (() => void)>(null);
  const [mengekspor, setMengekspor] = useState(false);

  const info = muatInfo.data;
  const pemain = profile.value;
  const loadout = pemain?.loadout ?? LOADOUT_AWAL;
  const nama = useMemo(() => {
    const karakter = loadouts.characters().find((c) => c.id === loadout.characterId)?.name ?? '';
    const gitar = loadouts.guitars().find((g) => g.id === loadout.guitarId)?.name ?? '';
    return `${karakter} . ${gitar}`;
  }, [loadouts, loadout.characterId, loadout.guitarId]);

  // Panggung latar mengikuti lagu: lagu bawaan punya panggung sendiri, sisanya dipilih dari id lagu.
  useScene({ kind: 'menu', stage: info?.panggung ?? 'orbit-neon', mood: 'menu' });

  const prep = useMuat<SpotifyPrep | null>(
    async () => (song.source === 'spotify' ? storage.getSpotifyPrep(song.track.id) : null),
    [songId],
  );

  const bisaBrowser = spotify.canUseBrowserPlayer();
  const preferred = settings.value.spotify.preferredPlayer;
  const pemutar = pilihanPemutar.value;

  function permintaan(tambahan?: Partial<PlayRequest>): PlayRequest {
    return {
      song,
      difficulty,
      laneCount,
      loadout,
      ...(song.source === 'spotify'
        ? { spotify: permintaanSpotify(pilihanPemutar.value, preferred, bisaBrowser) }
        : {}),
      ...tambahan,
    };
  }

  /** Spotify Connect butuh perangkat. Bila belum dipilih, dialog dibuka dan aksi dilanjutkan setelah dipilih. */
  function denganPerangkat(lanjut: () => void): void {
    if (!butuhPilihPerangkat(pilihanPemutar.value, preferred, bisaBrowser)) {
      lanjut();
      return;
    }
    setDialogPerangkat(() => lanjut);
  }

  function main(): void {
    if (song.source !== 'spotify') {
      navigate('persiapanLagu', { request: permintaan() });
      return;
    }
    if (!spotify.connected) {
      navigate('spotifyHubungkan');
      return;
    }
    // Persiapan yang masih dibaca belum boleh dianggap tidak ada.
    if (prep.status === 'memuat') return;
    const track = song.track;
    denganPerangkat(() => {
      if (!prep.data) navigate('persiapanKetukan', { track });
      else navigate('persiapanLagu', { request: permintaan() });
    });
  }

  function siapkanKetukan(track: SpotifyTrack): void {
    if (!spotify.connected) {
      navigate('spotifyHubungkan');
      return;
    }
    denganPerangkat(() => navigate('persiapanKetukan', { track }));
  }

  function pilihPerangkat(pilihan: PilihanPemutar): void {
    pilihanPemutar.value = pilihan;
    const lanjut = dialogPerangkat;
    setDialogPerangkat(null);
    lanjut?.();
  }

  async function ekspor(): Promise<void> {
    if (!info || mengekspor) return;
    setMengekspor(true);
    try {
      let analisis: SongAnalysis | null | undefined;
      if (song.source === 'lokal') {
        analisis = await storage.getAnalysis(song.id);
      } else if (song.source === 'spotify' && prep.data) {
        const p = prep.data;
        analisis =
          p.analysis ??
          charts.analysisFromGrid({
            durationSec: song.track.durationMs / 1000,
            bpm: p.bpm,
            firstBeatSec: p.firstBeatSec,
            beatsPerBar: p.beatsPerBar,
            seed: hashString(songId),
          });
      }
      if (!analisis) {
        showToast(TEKS_DETAIL.eksporBelumAnalisis, 'galat');
        return;
      }
      const paket: ChartPack = {
        format: 'fantastic-beat-pack',
        version: 1,
        songId,
        title: info.judul,
        artist: info.artis,
        analysis: analisis,
      };
      await platform.shareText(namaBerkasPaket(info.judul), charts.exportPack(paket));
      showToast(TEKS_DETAIL.eksporSiap);
    } catch (error) {
      showToast(pesanGalat(error), 'galat');
    } finally {
      setMengekspor(false);
    }
  }

  const kembali = { label: TEKS_DETAIL.kembaliKe };

  if (muatInfo.status !== 'siap' || !info) {
    const hilang = muatInfo.status === 'siap';
    return (
      <Layar judul={JUDUL_LAYAR.detailLagu} kembali={kembali}>
        <StatusDaftar
          status={hilang ? 'kosong' : muatInfo.status}
          teksMemuat={TEKS_DETAIL.memuatLagu}
          teksKosong={TEKS_DETAIL.laguHilang}
          aksiKosong={{ label: TEKS_DETAIL.kePustaka, onKlik: () => navigate('pustaka') }}
          teksGalat={muatInfo.galat ?? undefined}
          onCobaLagi={muatInfo.ulang}
        />
      </Layar>
    );
  }

  const spotifyTrack = song.source === 'spotify' ? song.track : null;
  const tombolNonaktif = !info.audioAda;
  const tingkatOpsi = DIFFICULTIES.map((d) => ({ nilai: d, label: NAMA_TINGKAT[d] }));
  const lajurOpsi = LAJUR.map((n) => ({ nilai: n, label: TEKS_DETAIL.lajur(n) }));
  const meta =
    info.bpm !== null
      ? TEKS_DETAIL.meta(
          info.artis,
          info.bpm,
          formatDurasi(info.durasiSec),
          TEKS_DETAIL.panggung[info.panggung],
        )
      : TEKS_DETAIL.metaLokal(info.artis, formatDurasi(info.durasiSec));
  const adaPaket =
    song.source === 'lokal' ||
    (song.source === 'spotify' && prep.data !== null && prep.status === 'siap');

  return (
    <Layar judul={info.judul} kembali={kembali} kelas="layar-detail" lebarMaks={960}>
      <div class="detail">
        <div class="detail-kolom">
          <header class="detail-kepala">
            {spotifyTrack ? (
              <AtribusiSpotify track={spotifyTrack} meta={meta} />
            ) : (
              <p class="teks-kedua">{meta}</p>
            )}
          </header>

          <section class="detail-bagian" aria-labelledby="detail-tingkat">
            <h2 id="detail-tingkat" class="detail-label">
              {TEKS_DETAIL.labelTingkat}
            </h2>
            <PilihanSegmen
              ariaLabel={TEKS_DETAIL.tingkatAria}
              opsi={tingkatOpsi}
              nilai={difficulty}
              onUbah={(d) =>
                updateSettings((s) => ({ ...s, gameplay: { ...s.gameplay, difficulty: d } }))
              }
            />
            {info.levels ? (
              <p class="teks-kedua teks-kecil angka">
                {TEKS_DETAIL.kesulitan(info.levels[difficulty])}
              </p>
            ) : null}
          </section>

          <section class="detail-bagian" aria-labelledby="detail-lajur">
            <h2 id="detail-lajur" class="detail-label">
              {TEKS_DETAIL.labelLajur}
            </h2>
            <PilihanSegmen
              ariaLabel={TEKS_DETAIL.lajurAria}
              opsi={lajurOpsi}
              nilai={laneCount}
              onUbah={(n) =>
                updateSettings((s) => ({ ...s, gameplay: { ...s.gameplay, laneCount: n } }))
              }
            />
          </section>
        </div>

        <div class="detail-kolom">
          <section class="detail-bagian detail-baris" aria-labelledby="detail-loadout">
            <div>
              <h2 id="detail-loadout" class="detail-label">
                {TEKS_DETAIL.labelLoadout}
              </h2>
              <p>{nama}</p>
            </div>
            <Tombol ariaLabel={TEKS_DETAIL.ubahAria} onClick={() => navigate('loadout')}>
              {TEKS_DETAIL.ubah}
            </Tombol>
          </section>

          <section class="detail-bagian" aria-labelledby="detail-rekor">
            <h2 id="detail-rekor" class="detail-label">
              {TEKS_DETAIL.labelRekor}
            </h2>
            <StatusDaftar
              status={rekor.status === 'siap' && rekor.data === null ? 'siap' : rekor.status}
              teksMemuat={TEKS_DETAIL.rekorMemuat}
              teksKosong=""
              teksGalat={TEKS_DETAIL.rekorGalat}
              onCobaLagi={rekor.ulang}
              barisKerangka={1}
            >
              <p class="angka" aria-live="polite">
                {rekor.data ? teksRekor(rekor.data) : TEKS_DETAIL.rekorKosong}
              </p>
            </StatusDaftar>
          </section>

          {spotifyTrack ? (
            <PanelSpotify
              prep={prep.data}
              statusPrep={prep.status}
              pemutar={pemutar}
              bisaBrowser={bisaBrowser}
              mode={modeEfektif(pemutar, preferred, bisaBrowser)}
              onSiapkan={() => siapkanKetukan(spotifyTrack)}
              onPilihPerangkat={() => setDialogPerangkat(() => () => undefined)}
              terhubung={spotify.connected}
              onSambungkan={() => navigate('spotifyHubungkan')}
            />
          ) : null}

          {tombolNonaktif ? (
            <p class="dialog-galat" role="alert">
              {TEKS_DETAIL.audioHilang}
            </p>
          ) : null}
        </div>
      </div>

      <div class="detail-aksi">
        {adaPaket ? (
          <Tombol ikon="simpan" disabled={mengekspor} onClick={() => void ekspor()}>
            {mengekspor ? TEKS_DETAIL.mengekspor : TEKS_DETAIL.ekspor}
          </Tombol>
        ) : null}
        {song.source !== 'spotify' ? (
          <Tombol disabled={tombolNonaktif} onClick={() => setLatihan(true)}>
            {TEKS_DETAIL.latihan}
          </Tombol>
        ) : null}
        <Tombol varian="utama" fokusAwal autoFocus disabled={tombolNonaktif} onClick={main}>
          {TEKS_DETAIL.main}
        </Tombol>
      </div>

      {latihan && song.source !== 'spotify' ? (
        <DialogLatihan
          song={song}
          onTutup={() => setLatihan(false)}
          onMulai={(practice) => {
            setLatihan(false);
            navigate('persiapanLagu', { request: permintaan({ practice }) });
          }}
        />
      ) : null}
      {dialogPerangkat ? (
        <DialogPerangkat onTutup={() => setDialogPerangkat(null)} onPilih={pilihPerangkat} />
      ) : null}
    </Layar>
  );
}

function AtribusiSpotify({ track, meta }: { track: SpotifyTrack; meta: string }) {
  const { platform } = useServices();
  const url = trackUrl(track);
  const buka = (e: MouseEvent): void => {
    e.preventDefault();
    void platform
      .openExternal(url)
      .catch((error: unknown) => showToast(pesanGalat(error), 'galat'));
  };
  return (
    <div class="atribusi-detail">
      <a
        class="atribusi-detail-tautan"
        href={url}
        onClick={buka}
        aria-label={TEKS_DETAIL.spotify.bukaSpotifyAria(track.name)}
      >
        {track.imageUrl ? (
          <img class="atribusi-detail-sampul" src={track.imageUrl} alt="" width={96} height={96} />
        ) : (
          <span class="atribusi-detail-sampul baris-tanpa-sampul" aria-hidden="true" />
        )}
      </a>
      <div class="atribusi-detail-teks">
        <p class="teks-kedua">{meta}</p>
        <a class="atribusi-detail-buka" href={url} onClick={buka}>
          {TEKS_DETAIL.spotify.bukaSpotify}
        </a>
        <LogoSpotify />
      </div>
    </div>
  );
}

interface PanelSpotifyProps {
  prep: SpotifyPrep | null;
  statusPrep: 'memuat' | 'siap' | 'galat';
  pemutar: PilihanPemutar | null;
  bisaBrowser: boolean;
  mode: 'browser' | 'connect';
  terhubung: boolean;
  onSiapkan: () => void;
  onPilihPerangkat: () => void;
  onSambungkan: () => void;
}

function PanelSpotify(props: PanelSpotifyProps) {
  const t = TEKS_DETAIL.spotify;
  const { prep } = props;
  let statusPersiapan: string;
  if (props.statusPrep === 'memuat') statusPersiapan = t.memuatPersiapan;
  else if (props.statusPrep === 'galat') statusPersiapan = t.persiapanGalat;
  else if (prep) statusPersiapan = t.persiapanSiap(formatBpm(prep.bpm), t.asal[prep.source]);
  else statusPersiapan = t.persiapanBelum;

  let pemutarTeks: string;
  if (props.pemutar?.mode === 'connect') pemutarTeks = t.perangkat(props.pemutar.device.name);
  else if (props.mode === 'browser') pemutarTeks = t.browserIni;
  else pemutarTeks = t.belumPilih;

  return (
    <Panel kelas="detail-spotify" rapat>
      {!props.terhubung ? (
        <div class="detail-baris">
          <p class="dialog-galat">{t.belumTersambung}</p>
          <Tombol onClick={props.onSambungkan}>{t.sambungkan}</Tombol>
        </div>
      ) : null}
      <div class="detail-baris">
        <p aria-live="polite">{statusPersiapan}</p>
        <Tombol onClick={props.onSiapkan} disabled={props.statusPrep === 'memuat'}>
          {prep ? t.ulangi : t.siapkan}
        </Tombol>
      </div>
      <div class="detail-baris">
        <div>
          <h3 class="detail-label">{t.labelPemutar}</h3>
          <p>{pemutarTeks}</p>
        </div>
        <Tombol onClick={props.onPilihPerangkat}>{t.pilihPerangkat}</Tombol>
      </div>
      <p class="teks-kedua teks-kecil">{t.catatan}</p>
    </Panel>
  );
}
