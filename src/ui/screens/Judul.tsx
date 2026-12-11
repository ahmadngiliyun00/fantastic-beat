import { useState } from 'preact/hooks';
import { panggungGagal } from '../../app/gameState';
import { useServices } from '../../app/context';
import { reset } from '../../app/router';
import { hookRequest, kembaliDariSpotify, profile, profileLoaded } from '../../app/state';
import { LOADOUT_AWAL } from '../../app/startHook';
import { isAppError } from '../../core/errors';
import { LogoKristal, useScene } from '../components';
import { kunciMendatar } from '../orientasi';
import { TEKS_JUDUL, TEKS_UMUM } from '../teks';

const sentuhKasar = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

/** Judul: satu tombol selebar layar yang sekaligus membuka kunci audio lewat gesture pertama. */
export function Judul() {
  const { audio, storage, platform } = useServices();
  const [galatAudio, setGalatAudio] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  useScene({ kind: 'menu', stage: 'orbit-neon', mood: 'judul' });

  async function mulai(): Promise<void> {
    if (sibuk) return;
    setSibuk(true);
    void kunciMendatar(platform.native);
    try {
      await audio.unlock();
    } catch (error) {
      setGalatAudio(isAppError(error) ? error.message : TEKS_JUDUL.galatAudio);
      setSibuk(false);
      return;
    }
    setGalatAudio(null);
    if (!profileLoaded.value) {
      try {
        profile.value = await storage.loadProfile();
      } catch (error) {
        console.error('Profil tidak terbaca', error);
      }
      profileLoaded.value = true;
    }
    const hook = hookRequest.value;
    if (hook) {
      // Kait uji tidak menyimpan profil: pemain sementara dipakai hanya di memori.
      profile.value ??= {
        name: 'Penguji',
        createdAt: Date.now(),
        loadout: LOADOUT_AWAL,
        tutorialDone: true,
        photosensitivityAcknowledged: true,
      };
      hookRequest.value = null;
      reset({ id: 'judul', params: undefined }, { id: 'persiapanLagu', params: { request: hook } });
      return;
    }
    if (!profile.value) {
      reset({ id: 'profilBaru', params: undefined });
    } else if (kembaliDariSpotify.value) {
      kembaliDariSpotify.value = false;
      reset({ id: 'menuUtama', params: undefined }, { id: 'pustaka', params: { tab: 'spotify' } });
    } else {
      reset({ id: 'menuUtama', params: undefined });
    }
  }

  const petunjuk = sentuhKasar() ? TEKS_JUDUL.petunjukSentuh : TEKS_JUDUL.petunjukDesktop;

  if (panggungGagal.value) {
    return (
      <section class="layar layar-judul layar-polos" aria-labelledby="judul-nama">
        <div class="judul-panel panel" role="alert">
          <LogoKristal ukuran={96} judul={TEKS_JUDUL.logoAlt} />
          <h1 id="judul-nama" class="judul-wordmark">
            {TEKS_JUDUL.wordmark}
          </h1>
          <p class="judul-galat">{TEKS_JUDUL.galatWebgl}</p>
        </div>
      </section>
    );
  }

  return (
    <section class="layar layar-judul" aria-label={TEKS_JUDUL.wordmark}>
      <button
        type="button"
        class="judul-tombol"
        aria-label={TEKS_JUDUL.namaAksesibelMulai}
        aria-describedby="judul-petunjuk"
        onClick={() => void mulai()}
      >
        <span class="judul-bungkus">
          <span class="judul-panel panel">
            <LogoKristal ukuran={120} judul={TEKS_JUDUL.logoAlt} />
            <span class="judul-wordmark" aria-hidden="true">
              {TEKS_JUDUL.wordmark}
            </span>
            <span id="judul-petunjuk" class="judul-petunjuk">
              {sibuk ? TEKS_UMUM.memuat : petunjuk}
            </span>
            {galatAudio ? (
              <span class="judul-galat" role="alert">
                {galatAudio}
              </span>
            ) : null}
          </span>
        </span>
        <span class="judul-versi">{TEKS_UMUM.versi}</span>
      </button>
    </section>
  );
}
