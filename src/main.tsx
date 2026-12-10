import { render } from 'preact';
import '@fontsource/chakra-petch/600.css';
import '@fontsource/chakra-petch/700.css';
import '@fontsource-variable/plus-jakarta-sans';
import './ui/styles/index.css';
import { createGameController } from './app/GameController';
import { createServices, handleSpotifyRedirect } from './app/services';
import { reset, back, triggerBack } from './app/router';
import {
  bindStorage,
  hookRequest,
  kembaliDariSpotify,
  peringatanSudahDibaca,
  profile,
  profileLoaded,
  showToast,
} from './app/state';
import { parseStartHook } from './app/startHook';
import { pesanGalat, TEKS_UMUM } from './ui/teks';
import { App } from './ui/App';

async function mulai(): Promise<void> {
  const root = document.getElementById('app');
  if (!root) return;
  const services = createServices();
  bindStorage(services.storage);

  try {
    await services.storage.init();
    profile.value = await services.storage.loadProfile();
  } catch (error) {
    // Penyimpanan yang gagal tidak menghentikan game: pengaturan di localStorage tetap jalan.
    showToast(pesanGalat(error), 'galat');
  }
  profileLoaded.value = true;

  // Login Spotify: redirect web membawa kode di URL, native lewat deep link (docs/03, Spotify).
  const tangani = async (url: string): Promise<void> => {
    const hasil = await handleSpotifyRedirect(services, url);
    if (!hasil.handled) return;
    if (hasil.error) showToast(pesanGalat(hasil.error), 'galat');
    else {
      kembaliDariSpotify.value = true;
      showToast(TEKS_UMUM.spotifyTersambung);
    }
  };
  services.platform.onDeepLink((url) => void tangani(url));
  // Tombol Kembali Android memakai jalur yang sama dengan Escape dan tombol B.
  services.platform.onBack?.(() => triggerBack() || back());
  await tangani(location.href);

  hookRequest.value = parseStartHook(location.search, profile.value?.loadout);

  const controller = createGameController(services);
  // Hanya saat pengembangan: pegangan untuk uji tangan dan skrip Playwright.
  if (import.meta.env.DEV) Object.assign(window, { __fb: { services, controller } });
  reset(
    peringatanSudahDibaca()
      ? { id: 'judul', params: undefined }
      : { id: 'peringatan', params: undefined },
  );
  render(<App services={services} controller={controller} />, root);
  services.platform.hideSplash();
}

void mulai();
