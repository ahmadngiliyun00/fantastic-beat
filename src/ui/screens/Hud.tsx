import { useEffect, useRef, useState } from 'preact/hooks';
import { useController, useServices } from '../../app/context';
import { dayaSel, DAYA_RENDAH } from '../../app/gameLogic';
import {
  banner,
  checkpointTick,
  cheerPop,
  countdown,
  fps,
  hud,
  judgementPop,
  nowPlaying,
  phase,
  skillName,
} from '../../app/gameState';
import { settings } from '../../app/state';
import type { NowPlaying } from '../../app/types';
import { BilahProgres, TombolIkon } from '../components';
import { formatAngka, formatPersen } from '../format';
import { NAMA_PENILAIAN, TEKS_HUD } from '../teks';

/** Chakra Petch tidak punya angka tabular dan lebar digitnya berbeda, jadi tiap digit diberi kotak tetap. */
function AngkaTetap({ teks }: { teks: string }) {
  return (
    <span class="angka-tetap" aria-label={teks} role="img">
      {[...teks].map((c, i) =>
        c >= '0' && c <= '9' ? (
          <span key={i} class="digit" aria-hidden="true">
            {c}
          </span>
        ) : (
          <span key={i} aria-hidden="true">
            {c}
          </span>
        ),
      )}
    </span>
  );
}

/** Sel Daya Panggung: 10 heksagon, kolom tegak di potret dan baris mendatar di lanskap. */
function DayaPanggung({ life }: { life: number }) {
  const menyala = dayaSel(life);
  const rendah = life < DAYA_RENDAH;
  return (
    <div
      class={`daya ${rendah ? 'daya-rendah' : ''}`}
      role="img"
      aria-label={TEKS_HUD.dayaAria(menyala)}
    >
      {Array.from({ length: 10 }, (_, i) => (
        <span key={i} class={`daya-sel ${i < menyala ? 'daya-nyala' : ''}`} />
      ))}
    </div>
  );
}

/** Bola energi sekaligus tombol skill. Bercahaya hanya saat penuh (DESIGN.md, Anggaran glow). */
function BolaEnergi() {
  const controller = useController();
  const { energy, skillReady, skillActive } = hud.value;
  const nama = skillName.value;
  const penuh = skillReady;
  return (
    <button
      type="button"
      class={`bola ${penuh ? 'bola-penuh' : ''} ${skillActive ? 'bola-aktif' : ''}`}
      aria-label={TEKS_HUD.skillAria(nama)}
      aria-disabled={penuh ? undefined : 'true'}
      onClick={() => {
        if (penuh) controller.activateSkill();
      }}
    >
      <svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true">
        <defs>
          <clipPath id="bola-isi">
            <rect x="0" y={56 - (56 * Math.min(100, energy)) / 100} width="56" height="56" />
          </clipPath>
        </defs>
        <circle cx="28" cy="28" r="26" class="bola-dasar" />
        <circle cx="28" cy="28" r="26" class="bola-cairan" clip-path="url(#bola-isi)" />
        <circle cx="28" cy="28" r="26" class="bola-garis" />
      </svg>
    </button>
  );
}

function StatusSkill() {
  const { skillActive, skillRemainingSec, shieldCharges } = hud.value;
  if (!skillActive) return null;
  return (
    <div class="hud-status panel panel-hud panel-rapat">
      <span>{TEKS_HUD.skillAktif(skillName.value, skillRemainingSec)}</span>
      {skillActive === 'perisai-kilat' && shieldCharges > 0 ? (
        <span class="hud-perisai">{TEKS_HUD.perisai(shieldCharges)}</span>
      ) : null}
    </div>
  );
}

function Pengali() {
  const { multiplier, multiplierProgress, combo } = hud.value;
  const sebelumnya = useRef(multiplier);
  const [naik, setNaik] = useState(0);
  const [menyala, setMenyala] = useState(false);
  useEffect(() => {
    if (multiplier > sebelumnya.current) {
      setNaik((n) => n + 1);
      setMenyala(true);
      sebelumnya.current = multiplier;
      // Emas dan retakan hanya muncul sesaat saat pengali naik (DESIGN.md, Gerak).
      const timer = setTimeout(() => setMenyala(false), 600);
      return () => clearTimeout(timer);
    }
    sebelumnya.current = multiplier;
  }, [multiplier]);
  return (
    <div class="pengali">
      <div class={`pengali-nilai ${menyala ? 'pengali-naik' : ''}`} key={naik}>
        <span class="pengali-angka">{TEKS_HUD.pengali(multiplier)}</span>
        {menyala ? (
          <svg class="retakan" viewBox="0 0 60 30" aria-hidden="true">
            <polyline points="2,2 20,16 32,10 58,28" />
          </svg>
        ) : null}
      </div>
      <span class="pengali-bar" aria-hidden="true">
        <span style={{ width: `${Math.round(multiplierProgress * 100)}%` }} />
      </span>
      <div class="combo">
        <span class="label-hud">{TEKS_HUD.combo}</span>
        <span class="combo-angka">
          <AngkaTetap teks={String(combo)} />
        </span>
      </div>
    </div>
  );
}

function KataUmpan() {
  const cheer = cheerPop.value;
  const pop = judgementPop.value;
  if (cheer) {
    return (
      <div class="kata" aria-hidden="true">
        <span
          key={cheer.id}
          class={`kata-utama kata-semangat ${cheer.tone === 'putus' ? 'kata-putus' : ''}`}
        >
          {cheer.text}
        </span>
      </div>
    );
  }
  return (
    <div class="kata" aria-hidden="true">
      {pop ? (
        <>
          <span key={pop.id} class={`kata-utama kata-${pop.kind}`}>
            {NAMA_PENILAIAN[pop.kind]}
          </span>
          {pop.timing ? (
            <span class="kata-waktu">
              {pop.timing === 'cepat' ? TEKS_HUD.cepat : TEKS_HUD.lambat}
            </span>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

/** Sampul, judul, artis, dan logo Spotify. Tautan hanya aktif saat menu jeda terbuka (DESIGN.md). */
function Atribusi({ now, blok }: { now: NowPlaying; blok: boolean }) {
  const { platform } = useServices();
  const [logoRusak, setLogoRusak] = useState(false);
  if (!now.spotify) return null;
  const { imageUrl, url } = now.spotify;
  const aktif = phase.value === 'jeda';
  const logo = `${import.meta.env.BASE_URL}brand/spotify/Spotify_Full_Logo_RGB_White.png`;
  return (
    <a
      class={`atribusi ${blok ? 'atribusi-blok' : 'atribusi-strip'} ${aktif ? 'atribusi-aktif' : ''}`}
      href={url}
      tabIndex={aktif ? 0 : -1}
      aria-label={`${TEKS_HUD.atribusiAria(now.title, now.artist)}. ${TEKS_HUD.bukaSpotify}`}
      onClick={(e) => {
        e.preventDefault();
        void platform.openExternal(url).catch(() => undefined);
      }}
    >
      {imageUrl ? (
        <img
          class="atribusi-sampul"
          src={imageUrl}
          alt=""
          width={blok ? 64 : 32}
          height={blok ? 64 : 32}
        />
      ) : (
        <span class="atribusi-sampul atribusi-tanpa-sampul" />
      )}
      <span class="atribusi-teks">
        <span class="atribusi-judul">{now.title}</span>
        <span class="atribusi-artis">{now.artist}</span>
      </span>
      {logoRusak ? (
        <span class="atribusi-logo-teks">{TEKS_HUD.logoSpotifyAlt}</span>
      ) : (
        <img
          class="atribusi-logo"
          src={logo}
          alt={TEKS_HUD.logoSpotifyAlt}
          width={70}
          height={21}
          onError={() => setLogoRusak(true)}
        />
      )}
    </a>
  );
}

function Pusat() {
  const angka = countdown.value;
  const spanduk = banner.value;
  const tick = checkpointTick.value;
  const [tampilCheckpoint, setTampilCheckpoint] = useState(false);
  useEffect(() => {
    if (tick === 0) return;
    setTampilCheckpoint(true);
    const timer = setTimeout(() => setTampilCheckpoint(false), 1500);
    return () => clearTimeout(timer);
  }, [tick]);
  return (
    <>
      {angka !== null ? (
        <div
          class="hud-pusat panel panel-hud"
          role="status"
          aria-label={TEKS_HUD.hitungMundurAria(angka)}
        >
          <span key={angka} class="hitung-mundur" aria-hidden="true">
            {angka}
          </span>
        </div>
      ) : spanduk ? (
        <div class="hud-pusat panel panel-hud" role="status">
          <span class="spanduk">{spanduk === 'siap' ? TEKS_HUD.siap : TEKS_HUD.sinkron}</span>
        </div>
      ) : null}
      {tampilCheckpoint ? (
        <div class="hud-checkpoint panel panel-hud panel-rapat" role="status">
          {TEKS_HUD.checkpoint}
        </div>
      ) : null}
    </>
  );
}

/** HUD di atas kanvas: potret (bilah atas, dua jalur) atau lanskap (dua panel samping). */
export function Hud({ landscape }: { landscape: boolean }) {
  const { renderer } = useServices();
  const controller = useController();
  const akar = useRef<HTMLDivElement>(null);
  const state = hud.value;
  const now = nowPlaying.value;
  const s = settings.value;

  // Posisi garis gerbang dibaca dari renderer: kata penilaian dan jalur HUD berpatokan padanya.
  useEffect(() => {
    const perbarui = (): void => {
      const y = renderer.gateScreenY();
      if (y > 0 && akar.current) akar.current.style.setProperty('--gerbang', `${Math.round(y)}px`);
    };
    perbarui();
    const timer = setInterval(perbarui, 300);
    window.addEventListener('resize', perbarui);
    return () => {
      clearInterval(timer);
      window.removeEventListener('resize', perbarui);
    };
  }, [renderer, landscape]);

  const tombolJeda = (
    <TombolIkon ikon="jeda" label={TEKS_HUD.jeda} ukuran="hud" onClick={() => controller.pause()} />
  );
  const dayaRendah = state.life < DAYA_RENDAH;
  const skor = formatAngka(state.score);
  const akurasi = formatPersen(state.accuracy);

  return (
    <div
      ref={akar}
      class={`hud ${landscape ? 'hud-lanskap' : 'hud-potret'} ${now?.spotify ? 'hud-spotify' : ''}`}
      style={{ '--skala-hud': String(s.display.hudScale) }}
    >
      {landscape ? (
        <>
          <aside class="hud-panel hud-kiri panel panel-hud" aria-label={TEKS_HUD.statusAria}>
            {tombolJeda}
            <Pengali />
            <div class="bola-kotak">
              <BolaEnergi />
              <span class="label-hud">
                {state.skillReady ? TEKS_HUD.skillSiap : TEKS_HUD.energi}
              </span>
            </div>
            <div class="daya-kotak">
              <span class={`label-hud ${dayaRendah ? 'label-peringatan' : ''}`}>
                {dayaRendah ? TEKS_HUD.dayaRendah : TEKS_HUD.daya}
              </span>
              <DayaPanggung life={state.life} />
            </div>
          </aside>
          <aside class="hud-panel hud-kanan panel panel-hud" aria-label={TEKS_HUD.skor}>
            <div class="skor-blok">
              <span class="label-hud">{TEKS_HUD.skor}</span>
              <span class="skor">
                <AngkaTetap teks={skor} />
              </span>
              <span class="label-hud">{TEKS_HUD.akurasi}</span>
              <span class="akurasi">
                <AngkaTetap teks={akurasi} />
              </span>
            </div>
            <KataUmpan />
            {now ? <Atribusi now={now} blok /> : null}
            <BilahProgres nilai={state.songProgress} label={TEKS_HUD.progresLagu} />
          </aside>
          <StatusSkill />
        </>
      ) : (
        <>
          <header class="hud-atas panel panel-hud">
            {tombolJeda}
            <span class="skor">
              <AngkaTetap teks={skor} />
            </span>
            <span class="akurasi">
              <AngkaTetap teks={akurasi} />
            </span>
            <BilahProgres
              nilai={state.songProgress}
              label={TEKS_HUD.progresLagu}
              kelas="hud-progres"
            />
          </header>
          {now && now.spotify ? <Atribusi now={now} blok={false} /> : null}
          <aside
            class="hud-rel hud-rel-kiri panel panel-hud"
            aria-label={TEKS_HUD.pengaliEnergiAria}
          >
            <Pengali />
            <div class="bola-kotak">
              <BolaEnergi />
              <span class="label-hud">
                {state.skillReady ? TEKS_HUD.skillSiap : TEKS_HUD.energi}
              </span>
            </div>
          </aside>
          <aside class="hud-rel hud-rel-kanan panel panel-hud" aria-label={TEKS_HUD.daya}>
            <span class={`label-hud ${dayaRendah ? 'label-peringatan' : ''}`}>
              {dayaRendah ? TEKS_HUD.dayaRendah : TEKS_HUD.daya}
            </span>
            <DayaPanggung life={state.life} />
          </aside>
          <StatusSkill />
          <div class="hud-kata-gerbang">
            <KataUmpan />
          </div>
        </>
      )}
      <Pusat />
      {s.graphics.showFps ? <div class="hud-fps angka">{TEKS_HUD.fps(fps.value)}</div> : null}
    </div>
  );
}
