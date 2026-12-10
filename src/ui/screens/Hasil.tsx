import { useEffect, useRef, useState } from 'preact/hooks';
import { useController, useServices } from '../../app/context';
import { result } from '../../app/gameState';
import { popTo, replace, reset } from '../../app/router';
import { lastRequest } from '../../app/state';
import { Panel, Tombol, useKembali, useLandscape, useScene } from '../components';
import { formatAngka, formatPersen } from '../format';
import {
  NAMA_PENILAIAN,
  NAMA_PERINGKAT,
  NAMA_TINGKAT,
  NAMA_TOLERANSI,
  TEKS_HASIL,
  pesanGalat,
} from '../teks';

const KE_PUSTAKA = [
  { id: 'menuUtama', params: undefined },
  { id: 'pustaka', params: undefined },
] as const;

/** Hasil: peringkat adalah titik fokus. Teks selalu di atas panel, bukan langsung di panggung. */
export function Hasil() {
  const controller = useController();
  const { loadouts } = useServices();
  const landscape = useLandscape();
  const hasil = result.value;
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const mainLagiRef = useRef<HTMLButtonElement>(null);
  useScene({ kind: 'menu', stage: 'orbit-neon', mood: 'hasil' });

  const kePustaka = (): void => {
    controller.exit();
    popTo('pustaka', [...KE_PUSTAKA]);
  };
  useKembali(kePustaka);
  useEffect(() => {
    mainLagiRef.current?.focus();
  }, []);

  async function mainLagi(): Promise<void> {
    const request = lastRequest.value;
    if (!request) {
      setGalat(TEKS_HASIL.galatUlang);
      return;
    }
    setSibuk(true);
    setGalat(null);
    try {
      const hasilPersiapan = await controller.prepare(request, () => undefined);
      if (hasilPersiapan === 'selesai') replace('permainan');
    } catch (error) {
      setGalat(pesanGalat(error));
      setSibuk(false);
    }
  }

  if (!hasil) {
    return (
      <section class="layar layar-hasil" aria-labelledby="hasil-kosong">
        <Panel kelas="hasil-panel">
          <h1 id="hasil-kosong">{TEKS_HASIL.tidakAda}</h1>
          <Tombol onClick={() => reset({ id: 'menuUtama', params: undefined })}>
            {TEKS_HASIL.keMenu}
          </Tombol>
        </Panel>
      </section>
    );
  }

  const { now, grade, counts } = hasil;
  const karakter = loadouts.characters().find((c) => c.id === now.request.loadout.characterId);
  const gitar = loadouts.guitars().find((g) => g.id === now.request.loadout.guitarId);
  const label = hasil.allPerfect
    ? TEKS_HASIL.semuaSempurna
    : hasil.fullCombo
      ? TEKS_HASIL.fullCombo
      : null;

  return (
    <section
      class={`layar layar-hasil ${landscape ? 'hasil-lanskap' : ''}`}
      aria-labelledby="hasil-judul"
    >
      <Panel kelas="hasil-panel">
        <h1 id="hasil-judul" class="hasil-baris">
          {TEKS_HASIL.baris(now.title, NAMA_TINGKAT[now.request.difficulty], now.request.laneCount)}
        </h1>
        <div class="hasil-badan">
          <div
            class={`hasil-peringkat hasil-${grade}`}
            aria-label={`Peringkat ${NAMA_PERINGKAT[grade]}`}
          >
            <span aria-hidden="true">{NAMA_PERINGKAT[grade]}</span>
          </div>
          <div class="hasil-rincian">
            <div class="hasil-skor-baris">
              <p class="hasil-skor angka">
                <span class="sr-saja">{TEKS_HASIL.skor} </span>
                {formatAngka(hasil.score)}
              </p>
              {hasil.isBest ? <p class="hasil-rekor">{TEKS_HASIL.rekorBaru}</p> : null}
            </div>
            {hasil.saveError ? (
              <p class="status-galat" role="alert">
                {TEKS_HASIL.rekorTidakTersimpan(hasil.saveError)}
              </p>
            ) : null}
            <p class="angka">{TEKS_HASIL.akurasi(formatPersen(hasil.accuracy))}</p>
            <p class="angka">{TEKS_HASIL.comboMaks(formatAngka(hasil.maxCombo))}</p>
            {label ? <p class="hasil-label">{label}</p> : null}
            <dl class="hasil-hitungan">
              {(['sempurna', 'bagus', 'oke', 'meleset'] as const).map((kind) => (
                <div key={kind} class="hasil-hitung">
                  <dt>{NAMA_PENILAIAN[kind]}</dt>
                  <dd class="angka">{formatAngka(counts[kind])}</dd>
                </div>
              ))}
            </dl>
            <p class="teks-kedua teks-kecil">
              {TEKS_HASIL.loadout(
                karakter?.name ?? now.request.loadout.characterId,
                gitar?.name ?? now.request.loadout.guitarId,
                NAMA_TOLERANSI[now.tolerance],
              )}
            </p>
            {hasil.assisted ? <p class="teks-kecil">{TEKS_HASIL.dibantu}</p> : null}
            {galat ? (
              <p class="status-galat" role="alert">
                {galat}
              </p>
            ) : null}
          </div>
        </div>
        <div class="hasil-aksi">
          <Tombol onClick={kePustaka}>{TEKS_HASIL.kePustaka}</Tombol>
          <Tombol
            varian="utama"
            tombolRef={mainLagiRef}
            disabled={sibuk}
            onClick={() => void mainLagi()}
          >
            {sibuk ? TEKS_HASIL.menyiapkan : TEKS_HASIL.mainLagi}
          </Tombol>
        </div>
      </Panel>
    </section>
  );
}
