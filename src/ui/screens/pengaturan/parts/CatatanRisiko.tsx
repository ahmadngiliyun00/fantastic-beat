import { useServices } from '../../../../app/context';
import { showToast } from '../../../../app/state';
import { Tombol } from '../../../components';
import { TEKS_RISIKO, URL_KEBIJAKAN_SPOTIFY, pesanGalat } from '../../../teks';
import { Seksi } from './BarisPengaturan';

/** Catatan risiko Spotify. Teksnya sama persis di Pengaturan dan di layar Sambungkan (docs/03 bagian 11 dan 13). */
export function CatatanRisiko() {
  const { platform } = useServices();

  async function bukaKebijakan(): Promise<void> {
    try {
      await platform.openExternal(URL_KEBIJAKAN_SPOTIFY);
    } catch (error) {
      showToast(pesanGalat(error), 'galat');
    }
  }

  return (
    <Seksi judul={TEKS_RISIKO.judul} kelas="pg-risiko">
      <p>{TEKS_RISIKO.paragraf1}</p>
      <p>{TEKS_RISIKO.paragraf2}</p>
      <div>
        <Tombol onClick={() => void bukaKebijakan()}>{TEKS_RISIKO.tombolKebijakan}</Tombol>
      </div>
    </Seksi>
  );
}
