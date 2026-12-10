import {
  JUMLAH_LANGKAH,
  LANGKAH,
  type StepStats,
  type TutorialState,
} from '../../../app/tutorialSteps';
import { Ikon, Tombol } from '../../components';
import { TEKS_TUTORIAL } from '../../teks/tutorial';
import { umpanLangkah } from './tutorialLogika';

export interface TutorialPetunjukProps {
  state: TutorialState;
  stats: StepStats;
  /** Baris tombol yang sedang terpasang, contoh "Tekan D, F, J, atau K". */
  petunjukTombol: readonly string[];
  onLewati: () => void;
}

/** Kotak petunjuk di atas jalur: nomor langkah, teks langkah, tombol yang dipakai, umpan balik. */
export function TutorialPetunjuk({
  state,
  stats,
  petunjukTombol,
  onLewati,
}: TutorialPetunjukProps) {
  const umpan = umpanLangkah(state, stats);
  return (
    <section
      class="tutorial-kotak panel panel-hud panel-rapat"
      aria-label={TEKS_TUTORIAL.petunjukAria}
    >
      <div class="tutorial-kepala">
        <div class="tutorial-langkah">
          <span class="label-hud">{TEKS_TUTORIAL.langkah(state.step, JUMLAH_LANGKAH)}</span>
          <span class="tutorial-pip-baris" aria-hidden="true">
            {LANGKAH.map((n) => (
              <span
                key={n}
                class={`tutorial-pip ${
                  n < state.step
                    ? 'tutorial-pip-selesai'
                    : n === state.step
                      ? 'tutorial-pip-kini'
                      : ''
                }`}
              />
            ))}
          </span>
        </div>
        <Tombol varian="senyap" onClick={onLewati}>
          {TEKS_TUTORIAL.lewati}
        </Tombol>
      </div>
      <p class="tutorial-isi">{TEKS_TUTORIAL.petunjuk[state.step]}</p>
      {petunjukTombol.map((baris) => (
        <p key={baris} class="tutorial-tombol-petunjuk">
          {baris}
        </p>
      ))}
      <p
        class={`tutorial-umpan ${umpan?.jenis === 'berhasil' ? 'tutorial-umpan-berhasil' : ''}`}
        role="status"
        aria-live="polite"
      >
        {umpan ? (
          <>
            {umpan.jenis === 'berhasil' ? <Ikon nama="centang" /> : null}
            <span>{umpan.teks}</span>
          </>
        ) : null}
      </p>
    </section>
  );
}
