import { useServices } from '../../../../app/context';
import { navigate } from '../../../../app/router';
import { settings } from '../../../../app/state';
import { Slider, Tombol } from '../../../components';
import { formatOffset } from '../../../format';
import { TEKS_PENGATURAN } from '../../../teks';
import { Baris, Seksi, perbarui } from './BarisPengaturan';
import { kategoriTerbuka } from './navigasi';

const t = TEKS_PENGATURAN.audio;

export function KategoriAudio() {
  const { audio } = useServices();
  const a = settings.value.audio;

  function keKalibrasi(): void {
    kategoriTerbuka.value = 'audio';
    navigate('kalibrasi');
  }

  return (
    <>
      <Seksi judul={t.volume}>
        <Baris>
          <Slider
            label={t.volumeMusik}
            nilai={Math.round(a.music * 100)}
            min={0}
            max={100}
            langkah={5}
            format={t.persen}
            onUbah={(v) => perbarui('audio', { music: v / 100 })}
          />
        </Baris>
        {/* Event change dari slider muncul saat dilepas, bukan tiap geseran: efek "pilih" berbunyi sekali. */}
        <div onChange={() => audio.playSfx('pilih')}>
          <Baris>
            <Slider
              label={t.volumeEfek}
              nilai={Math.round(a.sfx * 100)}
              min={0}
              max={100}
              langkah={5}
              format={t.persen}
              onUbah={(v) => perbarui('audio', { sfx: v / 100 })}
            />
          </Baris>
        </div>
      </Seksi>
      <Seksi judul={t.waktu}>
        <Baris>
          <Slider
            label={t.offsetAudio}
            nilai={a.audioOffsetMs}
            min={-300}
            max={300}
            langkah={1}
            format={formatOffset}
            onUbah={(v) => perbarui('audio', { audioOffsetMs: v })}
          />
        </Baris>
        <Baris>
          <Slider
            label={t.offsetVisual}
            nilai={a.visualOffsetMs}
            min={-300}
            max={300}
            langkah={1}
            format={formatOffset}
            onUbah={(v) => perbarui('audio', { visualOffsetMs: v })}
          />
        </Baris>
        <p class="pg-ket">{t.offsetKet}</p>
        <Baris>
          <Tombol onClick={keKalibrasi}>{t.kalibrasi}</Tombol>
        </Baris>
      </Seksi>
    </>
  );
}
