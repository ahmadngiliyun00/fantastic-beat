import { useEffect, useMemo, useState } from 'preact/hooks';
import { AppContextValue, useController, useServices } from '../../../app/context';
import type { GameController } from '../../../app/GameController';
import { panggungGagal } from '../../../app/gameState';
import { back, canGoBack, popTo, reset } from '../../../app/router';
import { libraryTab, settings, updateSettings } from '../../../app/state';
import { createTutorialController } from '../../../app/tutorialController';
import { JUMLAH_LANGKAH, jenisLangkah, kembaliKeluar } from '../../../app/tutorialSteps';
import {
  BilahProgres,
  DialogKonfirmasi,
  Ikon,
  Panel,
  Tombol,
  useKembali,
  useLandscape,
  useScene,
} from '../../components';
import { TEKS_TUTORIAL } from '../../teks/tutorial';
import { Hud } from '../Hud';
import { TutorialKontrol } from './TutorialKontrol';
import { TutorialLajur } from './TutorialLajur';
import { TutorialPetunjuk } from './TutorialPetunjuk';
import { jenisInput, labelLajur, petunjukTombol } from './tutorialLogika';
import './tutorial.css';

/** true bila ada gamepad yang terhubung; berubah saat dicolok atau dicabut. */
function useGamepadTerhubung(): boolean {
  const baca = (): boolean =>
    typeof navigator !== 'undefined' &&
    typeof navigator.getGamepads === 'function' &&
    Array.from(navigator.getGamepads()).some((g) => g !== null);
  const [terhubung, setTerhubung] = useState(baca);
  useEffect(() => {
    const ubah = (): void => setTerhubung(baca());
    window.addEventListener('gamepadconnected', ubah);
    window.addEventListener('gamepaddisconnected', ubah);
    return () => {
      window.removeEventListener('gamepadconnected', ubah);
      window.removeEventListener('gamepaddisconnected', ubah);
    };
  }, []);
  return terhubung;
}

function keluarDariTutorial(): void {
  if (canGoBack()) back();
  else reset({ id: 'menuUtama', params: undefined });
}

/**
 * Tutorial enam langkah di atas panggung 3D yang sama dengan permainan biasa (docs/03, bagian
 * Tutorial). Pengendalinya sendiri, bukan GameController, karena bagannya buatan tangan.
 */
export function Tutorial() {
  const services = useServices();
  const gameController = useController();
  const landscape = useLandscape();
  const [kontrol] = useState(() => createTutorialController(services));
  const [dialogLewati, setDialogLewati] = useState(false);
  useScene({ kind: 'menu', stage: 'orbit-neon', mood: 'menu' });

  const state = kontrol.state.value;
  const stats = kontrol.stats.value;
  const pengaturan = settings.value;
  const gamepad = useGamepadTerhubung();
  const jenis = jenisInput({ mobile: services.platform.mobile, gamepadTerhubung: gamepad });

  useEffect(() => {
    // Sisa permainan sebelumnya dibuang supaya hanya satu pengendali yang membaca input.
    gameController.exit();
    void kontrol.load();
    return () => kontrol.dispose();
  }, [gameController, kontrol]);

  // Tombol HUD yang dipakai tutorial hanya Jeda dan bola energi; sisanya milik permainan biasa.
  const pengendaliHud = useMemo(
    () =>
      ({ pause: kontrol.pause, activateSkill: kontrol.activateSkill }) as unknown as GameController,
    [kontrol],
  );

  function lewati(): void {
    kontrol.tahan(true);
    setDialogLewati(true);
  }

  function batalLewati(): void {
    setDialogLewati(false);
    kontrol.tahan(false);
  }

  async function yaLewati(): Promise<void> {
    setDialogLewati(false);
    await kontrol.tandaiSelesai();
    keluarDariTutorial();
  }

  function kembali(): void {
    if (kembaliKeluar(state)) keluarDariTutorial();
    else kontrol.send({ type: 'kembali' });
  }

  async function mainOrbitNeon(): Promise<void> {
    await kontrol.tandaiSelesai();
    // Detail lagu membaca tingkat dari pengaturan, jadi Mudah dipilih di sana.
    updateSettings((s) => ({ ...s, gameplay: { ...s.gameplay, difficulty: 'mudah' } }));
    libraryTab.value = 'bawaan';
    // Pustaka ikut dimasukkan ke riwayat supaya tombol Kembali di Detail lagu sesuai labelnya.
    reset(
      { id: 'menuUtama', params: undefined },
      { id: 'pustaka', params: undefined },
      { id: 'detailLagu', params: { song: { source: 'bawaan', id: 'orbit-neon' } } },
    );
  }

  async function keMenu(): Promise<void> {
    await kontrol.tandaiSelesai();
    popTo('menuUtama', [{ id: 'menuUtama', params: undefined }]);
  }

  // Escape saat bermain menjeda, saat jeda melanjutkan, selain itu mundur satu langkah.
  useKembali(() => {
    if (dialogLewati) return;
    if (state.phase === 'berjalan' && jenisLangkah(state.step) === 'coba') kontrol.pause();
    else if (state.phase === 'jeda') kontrol.resume();
    else kembali();
  });

  const dialog = dialogLewati ? (
    <DialogKonfirmasi
      judul={TEKS_TUTORIAL.lewatiJudul}
      isi={TEKS_TUTORIAL.lewatiIsi}
      labelYa={TEKS_TUTORIAL.lewati}
      labelBatal={TEKS_TUTORIAL.lanjutkan}
      onYa={() => void yaLewati()}
      onBatal={batalLewati}
    />
  ) : null;

  if (panggungGagal.value) {
    return (
      <section class="layar layar-persiapan" aria-labelledby="tutorial-judul">
        <Panel kelas="persiapan-panel">
          <h1 id="tutorial-judul" class="persiapan-judul">
            {TEKS_TUTORIAL.judulLayar}
          </h1>
          <p class="persiapan-galat" role="alert">
            <Ikon nama="peringatan" />
            <span>{TEKS_TUTORIAL.galatPanggung}</span>
          </p>
          <div class="persiapan-aksi">
            <Tombol onClick={() => void yaLewati()}>{TEKS_TUTORIAL.lewati}</Tombol>
            <Tombol varian="utama" onClick={keluarDariTutorial} fokusAwal>
              {TEKS_TUTORIAL.kembali}
            </Tombol>
          </div>
        </Panel>
      </section>
    );
  }

  if (state.phase === 'memuat' || state.phase === 'galat') {
    const galat = state.phase === 'galat';
    return (
      <>
        <section class="layar layar-persiapan" aria-labelledby="tutorial-judul">
          <Panel kelas="persiapan-panel">
            <h1 id="tutorial-judul" class="persiapan-judul">
              {TEKS_TUTORIAL.memuatJudul}
            </h1>
            {galat ? (
              <p class="persiapan-galat" role="alert">
                <Ikon nama="peringatan" />
                <span>{kontrol.error.value ?? TEKS_TUTORIAL.galatSiap}</span>
              </p>
            ) : (
              <div class="tutorial-memuat" role="status" aria-live="polite">
                <p class="teks-kedua">{TEKS_TUTORIAL.memuatTahap}</p>
                <BilahProgres
                  nilai={kontrol.progress.value}
                  label={TEKS_TUTORIAL.progresAria}
                  teksNilai={TEKS_TUTORIAL.persen(Math.round(kontrol.progress.value * 100))}
                />
              </div>
            )}
            <div class="persiapan-aksi">
              <Tombol onClick={lewati}>{TEKS_TUTORIAL.lewati}</Tombol>
              <Tombol onClick={keluarDariTutorial} fokusAwal={!galat}>
                {TEKS_TUTORIAL.batal}
              </Tombol>
              {galat ? (
                <Tombol varian="utama" onClick={() => void kontrol.load()} fokusAwal>
                  {TEKS_TUTORIAL.cobaLagi}
                </Tombol>
              ) : null}
            </div>
          </Panel>
        </section>
        {dialog}
      </>
    );
  }

  const akhir = state.step === JUMLAH_LANGKAH;
  const tampilLajur = state.step >= 2 && !akhir;
  return (
    <AppContextValue.Provider value={{ services, controller: pengendaliHud }}>
      <section
        class="layar layar-permainan layar-tutorial"
        aria-labelledby="tutorial-judul"
        data-fase={state.phase}
        data-langkah={state.step}
      >
        <h1 id="tutorial-judul" class="sr-saja">
          {TEKS_TUTORIAL.judulLayar}
        </h1>
        {akhir ? null : <Hud landscape={landscape} />}
        <TutorialPetunjuk
          state={state}
          stats={stats}
          petunjukTombol={petunjukTombol(state.step, jenis, pengaturan.controls)}
          onLewati={lewati}
        />
        <TutorialLajur
          kontrol={kontrol}
          jenis={jenis}
          label={labelLajur(jenis, pengaturan.controls)}
          tampil={tampilLajur}
          kidal={pengaturan.controls.leftHanded}
        />
        <TutorialKontrol
          state={state}
          onKembali={kembali}
          onUlangi={() => kontrol.send({ type: 'ulangi' })}
          onLanjut={() => kontrol.send({ type: 'lanjut' })}
          onLanjutkan={() => kontrol.resume()}
          onMainOrbitNeon={() => void mainOrbitNeon()}
          onKeMenu={() => void keMenu()}
        />
      </section>
      {dialog}
    </AppContextValue.Provider>
  );
}
