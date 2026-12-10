import { useRef } from 'preact/hooks';
import { paramsOf } from '../../../app/router';
import { libraryTab } from '../../../app/state';
import { DaftarTab, Layar, useScene, type TabItem } from '../../components';
import { JUDUL_LAYAR, TEKS_PUSTAKA } from '../../teks';
import './parts/menu.css';
import { TabBawaan } from './parts/TabBawaan';
import { TabLokal } from './parts/TabLokal';
import { TabSpotify } from './parts/TabSpotify';

const TAB: readonly TabItem[] = [
  { id: 'bawaan', label: TEKS_PUSTAKA.tabBawaan },
  { id: 'lokal', label: TEKS_PUSTAKA.tabLokal },
  { id: 'spotify', label: TEKS_PUSTAKA.tabSpotify },
  // YouTube Music belum ada: tab tampil dengan label Segera hadir dan tidak melakukan apa pun.
  { id: 'youtube', label: TEKS_PUSTAKA.tabYoutube, segeraHadir: true },
];

const TAB_VALID = new Set(TAB.filter((t) => !t.segeraHadir).map((t) => t.id));

/** Pustaka lagu: tiga sumber aktif dan satu yang segera hadir (docs/03 bagian 5). */
export function Pustaka() {
  const dariParam = paramsOf('pustaka')?.tab;
  const awal = useRef(true);
  // Tab dari parameter (misalnya kembali dari login Spotify) dipasang sekali sebelum render pertama,
  // lalu diingat sebagai tab terakhir. Setelah itu pilihan pemain yang menentukan.
  if (awal.current) {
    awal.current = false;
    if (dariParam && TAB_VALID.has(dariParam)) libraryTab.value = dariParam;
  }
  const aktif = TAB_VALID.has(libraryTab.value) ? libraryTab.value : 'bawaan';
  useScene({ kind: 'menu', stage: 'orbit-neon', mood: 'menu' });

  return (
    <Layar judul={JUDUL_LAYAR.pustaka} kembali={{ label: TEKS_PUSTAKA.kembaliKe }} lebarMaks={880}>
      <div class="pustaka">
        <DaftarTab
          tabs={TAB}
          aktif={aktif}
          onGanti={(id) => {
            libraryTab.value = id;
          }}
          ariaLabel={TEKS_PUSTAKA.tabAria}
          awalan="pustaka"
        />
        <div
          role="tabpanel"
          id={`pustaka-panel-${aktif}`}
          aria-labelledby={`pustaka-tab-${aktif}`}
          class="tab-panel"
        >
          {aktif === 'lokal' ? <TabLokal /> : aktif === 'spotify' ? <TabSpotify /> : <TabBawaan />}
        </div>
      </div>
    </Layar>
  );
}
