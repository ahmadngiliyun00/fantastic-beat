import { useEffect, useRef, useState } from 'preact/hooks';
import { useServices } from '../../../../app/context';
import { navigate } from '../../../../app/router';
import { selectedSong } from '../../../../app/state';
import type { SpotifyPlaylist, SpotifyTrack } from '../../../../core/types';
import {
  DaftarTab,
  Ikon,
  Isian,
  Panel,
  StatusDaftar,
  Tombol,
  useKembali,
  type TabItem,
} from '../../../components';
import { formatDurasi } from '../../../format';
import { TEKS_SPOTIFY_TAB } from '../../../teks';
import { BarisLagu } from './BarisLagu';
import { LogoSpotify } from './LogoSpotify';
import { UKURAN_HALAMAN, useHalaman, type HasilHalaman } from './useHalaman';

type SubTab = 'lagu' | 'playlist' | 'cari';

const SUB_TAB: readonly TabItem[] = [
  { id: 'lagu', label: TEKS_SPOTIFY_TAB.subLagu },
  { id: 'playlist', label: TEKS_SPOTIFY_TAB.subPlaylist },
  { id: 'cari', label: TEKS_SPOTIFY_TAB.subCari },
];

const JEDA_CARI_MS = 400;

/** Membuka halaman Pengaturan di kategori Akun dan Koneksi (id kategori disepakati dengan layar Pengaturan). */
const KATEGORI_AKUN = 'akun';

export function TabSpotify() {
  const { spotify } = useServices();

  if (!spotify.configured) {
    return (
      <Panel kelas="spotify-panel">
        <p>{TEKS_SPOTIFY_TAB.belumDiatur}</p>
        <Tombol onClick={() => navigate('pengaturan', { kategori: KATEGORI_AKUN })}>
          {TEKS_SPOTIFY_TAB.bukaPengaturan}
        </Tombol>
      </Panel>
    );
  }
  if (!spotify.connected) {
    return (
      <Panel kelas="spotify-panel">
        <p>{TEKS_SPOTIFY_TAB.belumTersambung}</p>
        <Tombol varian="utama" onClick={() => navigate('spotifyHubungkan')}>
          {TEKS_SPOTIFY_TAB.sambungkan}
        </Tombol>
      </Panel>
    );
  }
  return <SpotifyTersambung />;
}

function SpotifyTersambung() {
  const { spotify } = useServices();
  const [sub, setSub] = useState<SubTab>('lagu');
  const nama = spotify.user()?.displayName ?? '';

  return (
    <div class="tab-isi">
      <div class="spotify-akun" role="group" aria-label={TEKS_SPOTIFY_TAB.akunAria}>
        <LogoSpotify />
        {nama ? <span class="spotify-nama">{nama}</span> : null}
        <Tombol varian="senyap" onClick={() => navigate('pengaturan', { kategori: KATEGORI_AKUN })}>
          {TEKS_SPOTIFY_TAB.kelolaKoneksi}
        </Tombol>
      </div>
      <DaftarTab
        tabs={SUB_TAB}
        aktif={sub}
        onGanti={(id) => setSub(id as SubTab)}
        ariaLabel={TEKS_SPOTIFY_TAB.subTabAria}
        awalan="spotify-sub"
      />
      <div role="tabpanel" aria-labelledby={`spotify-sub-tab-${sub}`} class="tab-panel">
        {sub === 'lagu' ? <LaguDisukai /> : sub === 'playlist' ? <Playlist /> : <Cari />}
      </div>
    </div>
  );
}

function pilihTrack(track: SpotifyTrack): void {
  const song = { source: 'spotify', track } as const;
  selectedSong.value = song;
  navigate('detailLagu', { song });
}

/** Id lagu yang sudah punya persiapan ketukan, dibaca sekali per lagu yang tampil. */
function useSiap(tracks: readonly SpotifyTrack[]): ReadonlySet<string> {
  const { storage } = useServices();
  const [siap, setSiap] = useState<ReadonlySet<string>>(new Set());
  const dicek = useRef(new Set<string>());
  useEffect(() => {
    const baru = tracks.filter((t) => !dicek.current.has(t.id));
    if (baru.length === 0) return;
    baru.forEach((t) => dicek.current.add(t.id));
    void Promise.all(
      baru.map(async (t) => {
        try {
          return (await storage.getSpotifyPrep(t.id)) ? t.id : null;
        } catch {
          // Persiapan yang tidak terbaca hanya berarti tanda Siap tidak tampil.
          return null;
        }
      }),
    ).then((ids) => {
      const ditemukan = ids.filter((id): id is string => id !== null);
      if (ditemukan.length > 0) setSiap((lama) => new Set([...lama, ...ditemukan]));
    });
  }, [tracks, storage]);
  return siap;
}

interface DaftarHalamanProps<T> {
  hasil: HasilHalaman<T>;
  teksMemuat: string;
  teksKosong: string;
  aksiKosong?: { label: string; onKlik: () => void };
  renderBaris: (item: T) => preact.ComponentChild;
  ariaLabel: string;
}

/** Daftar berhalaman dengan status memuat, kosong, galat, dan tombol muat lagi. */
function DaftarHalaman<T>(props: DaftarHalamanProps<T>) {
  const { hasil } = props;
  const sentinel = useRef<HTMLDivElement>(null);
  const memuatLagi = hasil.memuatLagi;
  const tersisa = hasil.ada && !memuatLagi && hasil.galat === null;

  // Daftar dimuat otomatis saat digulir ke bawah; tombol Muat lagi menjadi jalur keyboard.
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !tersisa || typeof IntersectionObserver === 'undefined') return;
    const pengamat = new IntersectionObserver((entri) => {
      if (entri.some((e) => e.isIntersecting)) hasil.muatLagi();
    });
    pengamat.observe(el);
    return () => pengamat.disconnect();
  }, [tersisa, hasil.items.length, hasil.muatLagi]);

  const status =
    hasil.status === 'siap' && hasil.items.length === 0
      ? 'kosong'
      : hasil.status === 'diam'
        ? 'siap'
        : hasil.status;
  const butuhMasuk = hasil.kodeGalat === 'spotify-login';

  const masukLagi = (
    <Tombol onClick={() => navigate('spotifyHubungkan')}>{TEKS_SPOTIFY_TAB.sambungkanLagi}</Tombol>
  );

  return (
    <>
      <StatusDaftar
        status={status}
        teksMemuat={props.teksMemuat}
        teksKosong={props.teksKosong}
        aksiKosong={props.aksiKosong}
        teksGalat={hasil.galat ?? undefined}
        onCobaLagi={butuhMasuk ? undefined : hasil.ulang}
      >
        <ul class="daftar daftar-lagu" aria-label={props.ariaLabel}>
          {hasil.items.map((item) => props.renderBaris(item))}
        </ul>
        {hasil.status === 'siap' && hasil.galat ? (
          <div class="status-kotak" role="alert">
            <p class="status-galat">
              <Ikon nama="peringatan" />
              <span>{hasil.galat}</span>
            </p>
            {butuhMasuk ? (
              masukLagi
            ) : (
              <Tombol onClick={hasil.muatLagi}>{TEKS_SPOTIFY_TAB.muatLagi}</Tombol>
            )}
          </div>
        ) : null}
        {memuatLagi ? (
          <p class="status-memuat" role="status">
            {TEKS_SPOTIFY_TAB.memuatHalaman}
          </p>
        ) : null}
        {tersisa ? (
          <div class="muat-lagi" ref={sentinel}>
            <Tombol onClick={hasil.muatLagi}>{TEKS_SPOTIFY_TAB.muatLagi}</Tombol>
          </div>
        ) : null}
      </StatusDaftar>
      {butuhMasuk && hasil.status === 'galat' ? <div class="status-kotak">{masukLagi}</div> : null}
    </>
  );
}

function BarisTrack({ track, siap }: { track: SpotifyTrack; siap: boolean }) {
  const tidakBisa = track.isPlayable === false;
  return (
    <BarisLagu
      key={track.id}
      judul={track.name}
      meta={TEKS_SPOTIFY_TAB.artisDurasi(
        track.artists.join(', '),
        formatDurasi(track.durationMs / 1000),
      )}
      keterangan={tidakBisa ? TEKS_SPOTIFY_TAB.tidakBisaDiputar : undefined}
      sampulUrl={track.imageUrl}
      tanda={siap && !tidakBisa ? TEKS_SPOTIFY_TAB.siap : undefined}
      tidakBisa={tidakBisa}
      onPilih={() => pilihTrack(track)}
    />
  );
}

function DaftarTrack(props: {
  hasil: HasilHalaman<SpotifyTrack>;
  teksMemuat: string;
  teksKosong: string;
  ariaLabel: string;
  aksiKosong?: { label: string; onKlik: () => void };
}) {
  const siap = useSiap(props.hasil.items);
  return (
    <DaftarHalaman
      hasil={props.hasil}
      teksMemuat={props.teksMemuat}
      teksKosong={props.teksKosong}
      ariaLabel={props.ariaLabel}
      aksiKosong={props.aksiKosong}
      renderBaris={(t) => <BarisTrack key={t.id} track={t} siap={siap.has(t.id)} />}
    />
  );
}

function LaguDisukai() {
  const { spotify } = useServices();
  const hasil = useHalaman((offset) => spotify.likedTracks(offset, UKURAN_HALAMAN), [spotify]);
  return (
    <DaftarTrack
      hasil={hasil}
      teksMemuat={TEKS_SPOTIFY_TAB.memuatLagu}
      teksKosong={TEKS_SPOTIFY_TAB.kosongLagu}
      ariaLabel={TEKS_SPOTIFY_TAB.subLagu}
    />
  );
}

function Playlist() {
  const { spotify } = useServices();
  const [aktif, setAktif] = useState<SpotifyPlaylist | null>(null);
  // Escape dari isi playlist kembali ke daftar playlist, bukan keluar dari Pustaka.
  useKembali(aktif ? () => setAktif(null) : null);
  if (aktif) return <IsiPlaylist playlist={aktif} onKembali={() => setAktif(null)} />;
  return <DaftarPlaylist onPilih={setAktif} spotify={spotify} />;
}

function DaftarPlaylist(props: {
  onPilih: (p: SpotifyPlaylist) => void;
  spotify: ReturnType<typeof useServices>['spotify'];
}) {
  const hasil = useHalaman(
    (offset) => props.spotify.playlists(offset, UKURAN_HALAMAN),
    [props.spotify],
  );
  return (
    <DaftarHalaman
      hasil={hasil}
      teksMemuat={TEKS_SPOTIFY_TAB.memuatPlaylist}
      teksKosong={TEKS_SPOTIFY_TAB.kosongPlaylist}
      ariaLabel={TEKS_SPOTIFY_TAB.subPlaylist}
      renderBaris={(p) => (
        <BarisLagu
          key={p.id}
          judul={p.name}
          meta={`${TEKS_SPOTIFY_TAB.trackPlaylist(p.trackCount)} . ${p.owner}`}
          sampulUrl={p.imageUrl}
          onPilih={() => props.onPilih(p)}
        />
      )}
    />
  );
}

function IsiPlaylist({
  playlist,
  onKembali,
}: {
  playlist: SpotifyPlaylist;
  onKembali: () => void;
}) {
  const { spotify } = useServices();
  const hasil = useHalaman(
    (offset) => spotify.playlistTracks(playlist.id, offset, UKURAN_HALAMAN),
    [spotify, playlist.id],
  );
  return (
    <>
      <div class="playlist-kepala">
        <Tombol varian="senyap" onClick={onKembali} ikon="kembali">
          {TEKS_SPOTIFY_TAB.kembaliPlaylist}
        </Tombol>
        <h2 class="playlist-nama">{playlist.name}</h2>
      </div>
      <DaftarTrack
        hasil={hasil}
        teksMemuat={TEKS_SPOTIFY_TAB.memuatIsiPlaylist}
        teksKosong={TEKS_SPOTIFY_TAB.kosongPlaylistIsi}
        ariaLabel={playlist.name}
      />
    </>
  );
}

function Cari() {
  const { spotify } = useServices();
  const [ketik, setKetik] = useState('');
  const [kata, setKata] = useState('');

  // Pencarian jalan 400 ms setelah berhenti mengetik, atau segera saat Enter.
  useEffect(() => {
    const timer = setTimeout(() => setKata(ketik.trim()), JEDA_CARI_MS);
    return () => clearTimeout(timer);
  }, [ketik]);

  const hasil = useHalaman(
    kata === '' ? null : (offset) => spotify.search(kata, offset, UKURAN_HALAMAN),
    [spotify, kata],
  );

  return (
    <>
      <Isian
        label={TEKS_SPOTIFY_TAB.labelCari}
        nilai={ketik}
        onUbah={setKetik}
        onEnter={() => setKata(ketik.trim())}
        keterangan={kata === '' ? TEKS_SPOTIFY_TAB.petunjukCari : undefined}
        maxLength={100}
      />
      {kata !== '' ? (
        <DaftarTrack
          hasil={hasil}
          teksMemuat={TEKS_SPOTIFY_TAB.mencari}
          teksKosong={TEKS_SPOTIFY_TAB.kosongCari(kata)}
          ariaLabel={TEKS_SPOTIFY_TAB.subCari}
        />
      ) : null}
    </>
  );
}
