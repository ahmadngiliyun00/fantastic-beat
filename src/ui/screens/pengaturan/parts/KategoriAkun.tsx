import { useEffect, useState } from 'preact/hooks';
import { useServices } from '../../../../app/context';
import { navigate } from '../../../../app/router';
import { profile, saveProfile, settings, showToast } from '../../../../app/state';
import { Dialog, Isian, PilihanSegmen, Sakelar, Tombol } from '../../../components';
import { TEKS_PENGATURAN, TEKS_UMUM, URL_IZIN_SPOTIFY, pesanGalat } from '../../../teks';
import { Baris, Kelompok, Seksi, perbarui } from './BarisPengaturan';
import { CatatanRisiko } from './CatatanRisiko';
import { hapusSemuaPersiapan, hitungPersiapan } from './cadangan';
import { kategoriTerbuka } from './navigasi';

const t = TEKS_PENGATURAN.akun;
const NAMA_MAKS = 20;
const CLIENT_ID_SAH = /^[A-Za-z0-9]{0,64}$/;

type PemutarPilihan = 'otomatis' | 'browser' | 'connect';

function BagianNama() {
  const p = profile.value;
  const [nama, setNama] = useState(p?.name ?? '');
  const [galat, setGalat] = useState<string | null>(null);

  if (!p) return <p class="pg-ket">{t.belumAdaProfil}</p>;

  async function simpan(): Promise<void> {
    if (!p) return;
    const bersih = nama.trim();
    if (bersih.length === 0) {
      setGalat(t.namaKosong);
      return;
    }
    if (bersih.length > NAMA_MAKS) {
      setGalat(t.namaTerlaluPanjang);
      return;
    }
    setGalat(null);
    if (bersih === p.name) {
      setNama(bersih);
      return;
    }
    try {
      await saveProfile({ ...p, name: bersih });
      setNama(bersih);
      showToast(t.namaTersimpan);
    } catch (error) {
      setGalat(pesanGalat(error));
    }
  }

  return (
    <div onFocusOut={() => void simpan()}>
      <Isian
        label={t.namaPemain}
        nilai={nama}
        maxLength={NAMA_MAKS}
        galat={galat}
        onUbah={setNama}
        onEnter={() => void simpan()}
      />
    </div>
  );
}

function BagianClientId() {
  const [teks, setTeks] = useState(settings.value.spotify.clientIdOverride);
  const [galat, setGalat] = useState<string | null>(null);

  function simpan(): void {
    const bersih = teks.trim();
    if (!CLIENT_ID_SAH.test(bersih)) {
      setGalat(t.clientIdGalat);
      return;
    }
    setGalat(null);
    setTeks(bersih);
    if (bersih === settings.value.spotify.clientIdOverride) return;
    perbarui('spotify', { clientIdOverride: bersih });
    showToast(t.clientIdTersimpan);
  }

  return (
    <div onFocusOut={simpan}>
      <Isian
        label={t.clientId}
        nilai={teks}
        maxLength={96}
        galat={galat}
        keterangan={t.clientIdKet}
        onUbah={setTeks}
        onEnter={simpan}
      />
    </div>
  );
}

interface DialogPutuskanProps {
  onSelesai: () => void;
  onBatal: () => void;
}

function DialogPutuskan({ onSelesai, onBatal }: DialogPutuskanProps) {
  const { storage, spotify, platform } = useServices();
  const [jumlah, setJumlah] = useState<number | null>(null);
  const [hapusPrep, setHapusPrep] = useState(true);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  useEffect(() => {
    let hidup = true;
    hitungPersiapan(storage)
      .then((n) => hidup && setJumlah(n))
      .catch(() => hidup && setJumlah(0));
    return () => {
      hidup = false;
    };
  }, [storage]);

  async function putuskan(): Promise<void> {
    setSibuk(true);
    setGalat(null);
    try {
      spotify.disconnect();
      if (hapusPrep && jumlah !== null && jumlah > 0) await hapusSemuaPersiapan(storage);
      showToast(t.putuskanSelesai);
      onSelesai();
    } catch (error) {
      setGalat(pesanGalat(error));
      setSibuk(false);
    }
  }

  return (
    <Dialog
      judul={t.putuskanJudul}
      onTutup={onBatal}
      aksi={
        <>
          <Tombol fokusAwal onClick={onBatal}>
            {TEKS_UMUM.batal}
          </Tombol>
          <Tombol bahaya disabled={sibuk} onClick={() => void putuskan()}>
            {t.putuskanYa}
          </Tombol>
        </>
      }
    >
      <p>{t.putuskanIsi}</p>
      <label class="pg-centang">
        <input
          type="checkbox"
          checked={hapusPrep}
          disabled={jumlah === null}
          onChange={(e) => setHapusPrep((e.currentTarget as HTMLInputElement).checked)}
        />
        <span>{t.hapusPrep(jumlah ?? 0)}</span>
      </label>
      <p>
        <a
          class="pg-tautan"
          href={URL_IZIN_SPOTIFY}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => {
            e.preventDefault();
            void platform.openExternal(URL_IZIN_SPOTIFY).catch((error: unknown) => {
              showToast(pesanGalat(error), 'galat');
            });
          }}
        >
          {t.cabutIzin}
        </a>
      </p>
      {galat ? (
        <p class="pg-galat" role="alert">
          {galat}
        </p>
      ) : null}
    </Dialog>
  );
}

function BagianSpotify() {
  const { spotify, platform } = useServices();
  const [, segarkan] = useState(0);
  const [putuskan, setPutuskan] = useState(false);
  const s = settings.value.spotify;
  const tersambung = spotify.connected;
  const namaAkun = spotify.user()?.displayName;
  // Pemutar browser tidak ada di HP dan aplikasi native (docs/03). Pilihan yang sudah tersimpan tetap tampil.
  const browserTersedia = !platform.mobile && !platform.native;
  const opsi: Array<{ nilai: PemutarPilihan; label: string }> = [
    { nilai: 'otomatis', label: t.pemutarOpsi.otomatis },
    ...(browserTersedia || s.preferredPlayer === 'browser'
      ? [{ nilai: 'browser' as const, label: t.pemutarOpsi.browser }]
      : []),
    { nilai: 'connect', label: t.pemutarOpsi.connect },
  ];

  function keSambungkan(): void {
    kategoriTerbuka.value = 'akun';
    navigate('spotifyHubungkan');
  }

  return (
    <Seksi judul={t.spotify}>
      <Baris>
        <p role="status" class="pg-status-akun">
          {tersambung
            ? namaAkun
              ? t.tersambungSebagai(namaAkun)
              : t.tersambung
            : t.belumTersambung}
        </p>
        {tersambung ? (
          <Tombol onClick={() => setPutuskan(true)}>{t.putuskan}</Tombol>
        ) : (
          <Tombol varian="utama" onClick={keSambungkan}>
            {t.sambungkan}
          </Tombol>
        )}
      </Baris>
      <Kelompok label={t.pemutar}>
        <PilihanSegmen<PemutarPilihan>
          ariaLabel={t.pemutar}
          nilai={s.preferredPlayer}
          opsi={opsi}
          onUbah={(preferredPlayer) => perbarui('spotify', { preferredPlayer })}
        />
      </Kelompok>
      <Baris>
        <Sakelar
          label={t.sinkron}
          keterangan={t.sinkronKet}
          nyala={s.adaptiveSync}
          onUbah={(adaptiveSync) => perbarui('spotify', { adaptiveSync })}
        />
      </Baris>
      <BagianClientId />
      {putuskan ? (
        <DialogPutuskan
          onBatal={() => setPutuskan(false)}
          onSelesai={() => {
            setPutuskan(false);
            segarkan((n) => n + 1);
          }}
        />
      ) : null}
    </Seksi>
  );
}

const LAYANAN_LAIN = [t.youtubeMusic, t.google, t.github] as const;

export function KategoriAkun() {
  return (
    <>
      <Seksi judul={t.profil}>
        <BagianNama />
      </Seksi>
      <BagianSpotify />
      <CatatanRisiko />
      <Seksi judul={t.layananLain}>
        <ul class="pg-segera">
          {LAYANAN_LAIN.map((nama) => (
            <li key={nama} class="pg-segera-baris" aria-disabled="true">
              <span>{nama}</span>
              <span class="pg-segera-label">{TEKS_UMUM.segeraHadir}</span>
            </li>
          ))}
        </ul>
      </Seksi>
    </>
  );
}
