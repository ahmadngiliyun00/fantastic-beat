import type { ComponentType } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { AppContextValue } from '../app/context';
import type { GameController } from '../app/GameController';
import { panggungGagal, phase } from '../app/gameState';
import { adalahArah, pakaiPanahSendiri, pindahFokus, type ArahFokus } from '../app/menuNav';
import { arah, current, stack, triggerBack, type ScreenId } from '../app/router';
import { resolveReducedMotion, settings, systemPrefersReducedMotion } from '../app/state';
import type { Services } from '../core/services';
import { isAppError } from '../core/errors';
import { ToastWadah } from './components';
import { Hasil } from './screens/Hasil';
import { Judul } from './screens/Judul';
import { Peringatan } from './screens/Peringatan';
import { Permainan } from './screens/Permainan';
import { Persiapan } from './screens/Persiapan';
import { DetailLagu } from './screens/menu/DetailLagu';
import { Loadout } from './screens/menu/Loadout';
import { MenuUtama } from './screens/menu/MenuUtama';
import { MuatPermainan } from './screens/menu/MuatPermainan';
import { Pustaka } from './screens/menu/Pustaka';
import { ProfilBaru } from './screens/menu/ProfilBaru';
import { Tentang } from './screens/menu/Tentang';
import { Kalibrasi } from './screens/pengaturan/Kalibrasi';
import { Pengaturan } from './screens/pengaturan/Pengaturan';
import { PersiapanKetukan } from './screens/pengaturan/PersiapanKetukan';
import { SpotifyHubungkan } from './screens/pengaturan/SpotifyHubungkan';
import { Tutorial } from './screens/tutorial/Tutorial';
import { TEKS_JUDUL } from './teks';

/** Semua ScreenId dari docs/03. Layar milik B2 dan B3 masih sementara. */
const LAYAR: Record<ScreenId, ComponentType> = {
  peringatan: Peringatan,
  judul: Judul,
  profilBaru: ProfilBaru,
  menuUtama: MenuUtama,
  pustaka: Pustaka,
  detailLagu: DetailLagu,
  persiapanLagu: Persiapan,
  permainan: Permainan,
  hasil: Hasil,
  loadout: Loadout,
  pengaturan: Pengaturan,
  kalibrasi: Kalibrasi,
  spotifyHubungkan: SpotifyHubungkan,
  persiapanKetukan: PersiapanKetukan,
  muatPermainan: MuatPermainan,
  tentang: Tentang,
  tutorial: Tutorial,
};

export interface AppProps {
  services: Services;
  controller: GameController;
}

/** Mengikuti perubahan preferensi kurangi gerakan dari sistem. */
function useSistemKurangiGerakan(): boolean {
  const [nilai, setNilai] = useState(systemPrefersReducedMotion());
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const ubah = (): void => setNilai(media.matches);
    media.addEventListener('change', ubah);
    return () => media.removeEventListener('change', ubah);
  }, []);
  return nilai;
}

export function App({ services, controller }: AppProps) {
  const { renderer, input, audio } = services;
  const panggung = useRef<HTMLDivElement>(null);
  const layar = current.value;
  const s = settings.value;
  const sistemKurang = useSistemKurangiGerakan();
  const kurangiGerakan = resolveReducedMotion(s.graphics.reducedMotion, sistemKurang);
  const butuhPanggung = layar !== null && layar.id !== 'peringatan';

  // Pengaturan berlaku di seluruh aplikasi begitu berubah (docs/03, Pengaturan cepat).
  useEffect(() => {
    renderer.setOptions({
      quality: s.graphics.quality,
      reducedMotion: kurangiGerakan,
      flashes: s.graphics.flashes,
      colorblindGlyphs: s.display.colorblindGlyphs,
      leftHanded: s.controls.leftHanded,
      showFps: s.graphics.showFps,
      fpsCap: s.graphics.fpsCap,
    });
    audio.setVolumes({ music: s.audio.music, sfx: s.audio.sfx });
    input.setBindings(s.controls);
    document.documentElement.dataset.gerak = kurangiGerakan ? 'kurang' : 'normal';
    document.documentElement.style.setProperty('--skala-hud', String(s.display.hudScale));
  }, [s, kurangiGerakan, renderer, audio, input]);

  // Panggung 3D dipasang saat pertama dibutuhkan. Peringatan fotosensitif tampil tanpa panggung.
  useEffect(() => {
    const wadah = panggung.current;
    if (!butuhPanggung || !wadah || wadah.childElementCount > 0) return;
    try {
      renderer.mount(wadah);
      input.attach(wadah);
    } catch (error) {
      panggungGagal.value = true;
      console.error(isAppError(error) ? error.message : error);
    }
  }, [butuhPanggung, renderer, input]);

  // Aksi menu dari input: Kembali dan navigasi fokus gamepad. Escape di keyboard lewat aksi yang sama.
  useEffect(() => {
    const lepas = input.on((e) => {
      if (e.type !== 'action') return;
      if (e.action === 'kembali') {
        triggerBack();
        return;
      }
      const dalamPermainan = phase.value === 'bermain' || phase.value === 'hitung-mundur';
      if (dalamPermainan) return;
      if (e.source === 'gamepad') {
        if (adalahArah(e.action)) pindahFokus(e.action);
        else if (e.action === 'pilih' && document.activeElement instanceof HTMLElement) {
          document.activeElement.click();
        }
      }
    });
    const peta: Record<string, ArahFokus> = {
      ArrowUp: 'atas',
      ArrowDown: 'bawah',
      ArrowLeft: 'kiri',
      ArrowRight: 'kanan',
    };
    // Panah keyboard memindahkan fokus kecuali kontrol yang memakai panah sendiri (slider, tab, radio).
    const onKey = (e: KeyboardEvent): void => {
      const arahFokus = peta[e.key];
      if (!arahFokus || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      if (phase.value === 'bermain' || phase.value === 'hitung-mundur') return;
      if (pakaiPanahSendiri(e.target)) return;
      if (pindahFokus(arahFokus)) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      lepas();
      window.removeEventListener('keydown', onKey);
    };
  }, [input]);

  // Menu juga harus bisa dinavigasi dengan gamepad. Pembacaan ganda saat bermain aman karena
  // input hanya memancarkan perubahan tombol.
  useEffect(() => {
    let frame = 0;
    const baca = (): void => {
      input.pollGamepads();
      frame = requestAnimationFrame(baca);
    };
    const mulai = (): void => {
      if (!frame) frame = requestAnimationFrame(baca);
    };
    window.addEventListener('gamepadconnected', mulai);
    return () => {
      window.removeEventListener('gamepadconnected', mulai);
      cancelAnimationFrame(frame);
    };
  }, [input]);

  const Komponen = layar ? LAYAR[layar.id] : null;

  return (
    <AppContextValue.Provider value={{ services, controller }}>
      <div class="aplikasi">
        <div class="panggung" ref={panggung} aria-hidden="true" />
        <main class="lapisan-layar" data-arah={arah.value} data-layar={layar?.id}>
          {Komponen && layar ? <Komponen key={`${stack.value.length}-${layar.id}`} /> : null}
        </main>
        <ToastWadah />
        {panggungGagal.value && layar?.id !== 'judul' ? (
          <p class="sr-saja" role="alert">
            {TEKS_JUDUL.galatWebgl}
          </p>
        ) : null}
      </div>
    </AppContextValue.Provider>
  );
}
