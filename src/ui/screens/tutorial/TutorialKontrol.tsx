import { useEffect, useRef } from 'preact/hooks';
import {
  JUMLAH_LANGKAH,
  bisaLanjut,
  bisaUlangi,
  type TutorialState,
} from '../../../app/tutorialSteps';
import { Tombol } from '../../components';
import { TEKS_TUTORIAL } from '../../teks/tutorial';
import { kontrolTersembunyi } from './tutorialLogika';

export interface TutorialKontrolProps {
  state: TutorialState;
  onKembali: () => void;
  onUlangi: () => void;
  onLanjut: () => void;
  onLanjutkan: () => void;
  onMainOrbitNeon: () => void;
  onKeMenu: () => void;
}

/**
 * Deretan tombol di bawah layar. Disembunyikan selama pemain menekan sendiri, karena kawasan ini
 * adalah zona sentuh lajur; jeda atau selesai langkah memunculkannya lagi.
 */
export function TutorialKontrol(props: TutorialKontrolProps) {
  const { state } = props;
  const utama = useRef<HTMLButtonElement>(null);
  const kunci = `${state.step}-${state.phase}-${state.run}`;

  // Tombol utama mengambil fokus tiap kali kontrol muncul, supaya keyboard cukup Enter.
  useEffect(() => {
    if (!kontrolTersembunyi(state)) utama.current?.focus();
    // state dibaca lewat kunci supaya fokus tidak berpindah di tiap render.
  }, [kunci]);

  if (kontrolTersembunyi(state)) return null;
  const akhir = state.step === JUMLAH_LANGKAH;
  const jeda = state.phase === 'jeda';
  const ulangiUtama = state.phase === 'belumLulus';

  return (
    <div class="tutorial-aksi" role="group" aria-label={TEKS_TUTORIAL.aksiAria}>
      {akhir ? (
        <>
          <Tombol varian="utama" penuh tombolRef={utama} onClick={props.onMainOrbitNeon}>
            {TEKS_TUTORIAL.mainOrbitNeon}
          </Tombol>
          <Tombol penuh onClick={props.onKeMenu}>
            {TEKS_TUTORIAL.keMenu}
          </Tombol>
        </>
      ) : null}
      {jeda ? (
        <Tombol varian="utama" penuh tombolRef={utama} onClick={props.onLanjutkan}>
          {TEKS_TUTORIAL.lanjutkan}
        </Tombol>
      ) : null}
      {!akhir && !jeda && bisaLanjut(state) ? (
        <Tombol varian="utama" penuh tombolRef={utama} onClick={props.onLanjut}>
          {TEKS_TUTORIAL.lanjut}
        </Tombol>
      ) : null}
      <Tombol onClick={props.onKembali}>{TEKS_TUTORIAL.kembali}</Tombol>
      {bisaUlangi(state) ? (
        <Tombol
          varian={ulangiUtama ? 'utama' : 'biasa'}
          tombolRef={ulangiUtama ? utama : undefined}
          onClick={props.onUlangi}
        >
          {TEKS_TUTORIAL.ulangiLangkah}
        </Tombol>
      ) : null}
    </div>
  );
}
