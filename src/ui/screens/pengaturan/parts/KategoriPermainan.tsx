import { useServices } from '../../../../app/context';
import { settings } from '../../../../app/state';
import {
  DIFFICULTIES,
  type Difficulty,
  type LaneCount,
  type Tolerance,
} from '../../../../core/types';
import { PilihanSegmen, Sakelar, Slider } from '../../../components';
import { NAMA_TINGKAT, NAMA_TOLERANSI, TEKS_PENGATURAN } from '../../../teks';
import { Baris, Kelompok, Seksi, perbarui } from './BarisPengaturan';

const t = TEKS_PENGATURAN.permainan;
const TOLERANSI: readonly Tolerance[] = ['ketat', 'normal', 'santai'];

/** Getar tampil hanya bila perangkat mendukung: aplikasi native atau browser dengan navigator.vibrate. */
function dukungGetar(native: boolean): boolean {
  return native || (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function');
}

export function KategoriPermainan() {
  const { platform } = useServices();
  const g = settings.value.gameplay;

  return (
    <>
      <Seksi judul={t.gayaMain}>
        <Baris>
          <Slider
            label={t.kecepatanNada}
            nilai={g.noteSpeed}
            min={1}
            max={4}
            langkah={0.1}
            format={t.kecepatanFormat}
            onUbah={(v) => perbarui('gameplay', { noteSpeed: Math.round(v * 10) / 10 })}
          />
        </Baris>
        <Kelompok label={t.toleransi} keterangan={t.toleransiKet[g.tolerance]}>
          <PilihanSegmen<Tolerance>
            ariaLabel={t.toleransi}
            nilai={g.tolerance}
            opsi={TOLERANSI.map((nilai) => ({ nilai, label: NAMA_TOLERANSI[nilai] }))}
            onUbah={(tolerance) => perbarui('gameplay', { tolerance })}
          />
        </Kelompok>
        <Baris>
          <Sakelar
            label={t.tanpaGagal}
            keterangan={t.tanpaGagalKet}
            nyala={g.noFail}
            onUbah={(noFail) => perbarui('gameplay', { noFail })}
          />
        </Baris>
        <Kelompok label={t.lajur}>
          <PilihanSegmen<number>
            ariaLabel={t.lajur}
            nilai={g.laneCount}
            opsi={[4, 5].map((n) => ({ nilai: n, label: t.lajurOpsi(n) }))}
            onUbah={(n) => perbarui('gameplay', { laneCount: (n === 5 ? 5 : 4) as LaneCount })}
          />
        </Kelompok>
        <Kelompok label={t.tingkat}>
          <PilihanSegmen<Difficulty>
            ariaLabel={t.tingkat}
            nilai={g.difficulty}
            opsi={DIFFICULTIES.map((nilai) => ({ nilai, label: NAMA_TINGKAT[nilai] }))}
            onUbah={(difficulty) => perbarui('gameplay', { difficulty })}
          />
        </Kelompok>
      </Seksi>
      <Seksi judul={t.umpanBalik}>
        <Baris>
          <Sakelar
            label={t.cepatLambat}
            nyala={g.showEarlyLate}
            onUbah={(showEarlyLate) => perbarui('gameplay', { showEarlyLate })}
          />
        </Baris>
        {dukungGetar(platform.native) ? (
          <Baris>
            <Sakelar
              label={t.getar}
              keterangan={t.getarKet}
              nyala={g.haptics}
              onUbah={(haptics) => perbarui('gameplay', { haptics })}
            />
          </Baris>
        ) : null}
        <Baris>
          <Sakelar
            label={t.jedaOtomatis}
            keterangan={t.jedaOtomatisKet}
            nyala={g.autoPause}
            onUbah={(autoPause) => perbarui('gameplay', { autoPause })}
          />
        </Baris>
        <Baris>
          <Sakelar
            label={t.efekKetukan}
            keterangan={t.efekKetukanKet}
            nyala={g.hitSounds}
            onUbah={(hitSounds) => perbarui('gameplay', { hitSounds })}
          />
        </Baris>
      </Seksi>
    </>
  );
}
