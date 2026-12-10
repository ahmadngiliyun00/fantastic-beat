import { useMemo } from 'preact/hooks';
import { useServices } from '../../../../app/context';
import { navigate } from '../../../../app/router';
import { selectedSong } from '../../../../app/state';
import { formatDurasi } from '../../../format';
import { NAMA_PERINGKAT, TEKS_PUSTAKA } from '../../../teks';
import { BarisLagu } from './BarisLagu';
import { useRekor } from './useRekor';

/** Selalu lima lagu dari songs.list(), jadi tidak ada status kosong atau memuat (docs/03 bagian 5). */
export function TabBawaan() {
  const { songs } = useServices();
  const daftar = useMemo(() => songs.list(), [songs]);
  const rekor = useRekor(daftar.map((s) => `bawaan:${s.id}`));

  return (
    <ul class="daftar daftar-lagu" aria-label={TEKS_PUSTAKA.barisBawaanAria}>
      {daftar.map((lagu) => {
        const grade = rekor[`bawaan:${lagu.id}`];
        const meta = TEKS_PUSTAKA.meta(lagu.bpm, formatDurasi(lagu.durationSec));
        return (
          <BarisLagu
            key={lagu.id}
            judul={lagu.title}
            meta={lagu.tutorial ? `${meta} . ${TEKS_PUSTAKA.tutorial}` : meta}
            peringkat={grade ? NAMA_PERINGKAT[grade] : null}
            onPilih={() => {
              const song = { source: 'bawaan', id: lagu.id } as const;
              selectedSong.value = song;
              navigate('detailLagu', { song });
            }}
          />
        );
      })}
    </ul>
  );
}
