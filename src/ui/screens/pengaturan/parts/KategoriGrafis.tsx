import { settings } from '../../../../app/state';
import type { Settings } from '../../../../core/settings';
import { PilihanSegmen, Sakelar } from '../../../components';
import { TEKS_PENGATURAN } from '../../../teks';
import { Baris, Kelompok, Seksi, perbarui } from './BarisPengaturan';

const t = TEKS_PENGATURAN.grafis;
type Kualitas = Settings['graphics']['quality'];
type Gerak = Settings['graphics']['reducedMotion'];

const KUALITAS: readonly Kualitas[] = ['otomatis', 'rendah', 'sedang', 'tinggi'];
const GERAK: readonly Gerak[] = ['sistem', 'ya', 'tidak'];

export function KategoriGrafis() {
  const g = settings.value.graphics;
  return (
    <Seksi judul={TEKS_PENGATURAN.kategori.grafis}>
      <Kelompok label={t.kualitas}>
        <PilihanSegmen<Kualitas>
          ariaLabel={t.kualitas}
          nilai={g.quality}
          opsi={KUALITAS.map((nilai) => ({ nilai, label: t.kualitasOpsi[nilai] }))}
          onUbah={(quality) => perbarui('graphics', { quality })}
        />
      </Kelompok>
      <Kelompok label={t.batasFps}>
        <PilihanSegmen<number>
          ariaLabel={t.batasFps}
          nilai={g.fpsCap}
          opsi={[
            { nilai: 30, label: '30' },
            { nilai: 60, label: '60' },
            { nilai: 0, label: t.tanpaBatas },
          ]}
          onUbah={(n) => perbarui('graphics', { fpsCap: n === 30 ? 30 : n === 60 ? 60 : 0 })}
        />
      </Kelompok>
      <Baris>
        <Sakelar
          label={t.kilat}
          keterangan={t.kilatKet}
          nyala={g.flashes}
          onUbah={(flashes) => perbarui('graphics', { flashes })}
        />
      </Baris>
      <Kelompok label={t.kurangiGerakan} keterangan={t.kurangiGerakanKet}>
        <PilihanSegmen<Gerak>
          ariaLabel={t.kurangiGerakan}
          nilai={g.reducedMotion}
          opsi={GERAK.map((nilai) => ({ nilai, label: t.kurangiGerakanOpsi[nilai] }))}
          onUbah={(reducedMotion) => perbarui('graphics', { reducedMotion })}
        />
      </Kelompok>
      <Baris>
        <Sakelar
          label={t.tampilkanFps}
          nyala={g.showFps}
          onUbah={(showFps) => perbarui('graphics', { showFps })}
        />
      </Baris>
    </Seksi>
  );
}
