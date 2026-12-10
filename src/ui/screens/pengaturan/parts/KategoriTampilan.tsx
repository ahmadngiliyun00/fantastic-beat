import { settings } from '../../../../app/state';
import { LANE_STYLES } from '../../../../core/palette';
import { Ikon, Sakelar, Slider } from '../../../components';
import { TEKS_PENGATURAN } from '../../../teks';
import { Baris, Seksi, perbarui } from './BarisPengaturan';

const t = TEKS_PENGATURAN.tampilan;

// Batas atas 120%: migrateSettings membatasi hudScale di 1,25, jadi 130 dan 140 tidak akan tersimpan.
const HUD_MIN = 80;
const HUD_MAKS = 120;

/** Lima kristal dengan simbolnya. Warna lajur boleh tampil di sini karena inilah pratinjau lajur (DESIGN.md). */
function PratinjauLajur({ simbol }: { simbol: boolean }) {
  return (
    <ul class="pg-pratinjau" aria-label={t.pratinjauAria}>
      {LANE_STYLES[5].map((gaya, i) => (
        <li key={gaya.name} class="pg-kristal" style={{ '--warna-lajur': gaya.color }}>
          {simbol ? <Ikon nama={gaya.glyph} ukuran={22} /> : null}
          <span class="sr-saja">{t.pratinjauNama(i + 1, gaya.name, gaya.glyph)}</span>
        </li>
      ))}
    </ul>
  );
}

export function KategoriTampilan() {
  const d = settings.value.display;
  return (
    <Seksi judul={TEKS_PENGATURAN.kategori.tampilan}>
      <Baris>
        <Sakelar
          label={t.simbolLajur}
          keterangan={t.simbolLajurKet}
          nyala={d.colorblindGlyphs}
          onUbah={(colorblindGlyphs) => perbarui('display', { colorblindGlyphs })}
        />
      </Baris>
      <PratinjauLajur simbol={d.colorblindGlyphs} />
      <Baris>
        <Slider
          label={t.ukuranHud}
          nilai={Math.round(d.hudScale * 100)}
          min={HUD_MIN}
          max={HUD_MAKS}
          langkah={10}
          format={t.persen}
          onUbah={(v) => perbarui('display', { hudScale: Math.round(v) / 100 })}
        />
      </Baris>
    </Seksi>
  );
}
