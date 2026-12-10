import { useState } from 'preact/hooks';
import { useServices } from '../../../app/context';
import { panggungGagal } from '../../../app/gameState';
import { profile, saveProfile, showToast } from '../../../app/state';
import { LOADOUT_AWAL } from '../../../app/startHook';
import type { CharacterId, CharacterInfo, GuitarId, GuitarInfo } from '../../../core/types';
import { DaftarTab, Layar, PilihanSegmen, Tombol, useScene, type TabItem } from '../../components';
import { JUDUL_LAYAR, TEKS_LOADOUT, pesanGalat } from '../../teks';
import './parts/menu.css';
import { BarStat } from './parts/BarStat';

type Tab = 'karakter' | 'gitar';

const TAB: readonly TabItem[] = [
  { id: 'karakter', label: TEKS_LOADOUT.tabKarakter },
  { id: 'gitar', label: TEKS_LOADOUT.tabGitar },
];

/** Karakter dan Gitar: pilihan hanya mengubah pratinjau sampai Pakai ditekan (docs/03 bagian 10). */
export function Loadout() {
  const { loadouts } = useServices();
  const karakter = loadouts.characters();
  const gitar = loadouts.guitars();
  const dipakai = profile.value?.loadout ?? LOADOUT_AWAL;
  const [tab, setTab] = useState<Tab>('karakter');
  const [lihatKarakter, setLihatKarakter] = useState<CharacterId>(dipakai.characterId);
  const [lihatGitar, setLihatGitar] = useState<GuitarId>(dipakai.guitarId);
  const [menyimpan, setMenyimpan] = useState(false);

  // Pratinjau 3D mengikuti pilihan yang sedang dilihat, bukan yang tersimpan.
  useScene({
    kind: 'loadout',
    stage: 'orbit-neon',
    loadout: { characterId: lihatKarakter, guitarId: lihatGitar },
  });

  const infoKarakter = karakter.find((c) => c.id === lihatKarakter) ?? karakter[0];
  const infoGitar = gitar.find((g) => g.id === lihatGitar) ?? gitar[0];

  const sedangDipakai =
    tab === 'karakter' ? lihatKarakter === dipakai.characterId : lihatGitar === dipakai.guitarId;
  const namaPilihan = (tab === 'karakter' ? infoKarakter?.name : infoGitar?.name) ?? '';

  async function pakai(): Promise<void> {
    const pemain = profile.value;
    if (!pemain || menyimpan) return;
    setMenyimpan(true);
    try {
      await saveProfile({
        ...pemain,
        loadout:
          tab === 'karakter'
            ? { ...pemain.loadout, characterId: lihatKarakter }
            : { ...pemain.loadout, guitarId: lihatGitar },
      });
      showToast(TEKS_LOADOUT.tersimpan(namaPilihan));
    } catch (error) {
      showToast(pesanGalat(error), 'galat');
    } finally {
      setMenyimpan(false);
    }
  }

  return (
    <Layar
      judul={JUDUL_LAYAR.loadout}
      kembali={{ label: TEKS_LOADOUT.kembaliKe }}
      kelas="layar-loadout"
    >
      <div class="loadout">
        <div class="loadout-pratinjau" role="img" aria-label={TEKS_LOADOUT.pratinjauAria}>
          {panggungGagal.value ? (
            <p class="loadout-pratinjau-galat">{TEKS_LOADOUT.pratinjauGagal}</p>
          ) : null}
        </div>
        <div class="loadout-panel panel">
          <DaftarTab
            tabs={TAB}
            aktif={tab}
            onGanti={(id) => setTab(id as Tab)}
            ariaLabel={TEKS_LOADOUT.tabAria}
            awalan="loadout"
          />
          <div
            role="tabpanel"
            id={`loadout-panel-${tab}`}
            aria-labelledby={`loadout-tab-${tab}`}
            class="loadout-isi"
          >
            {tab === 'karakter' ? (
              <>
                <PilihanSegmen
                  ariaLabel={TEKS_LOADOUT.pilihKarakterAria}
                  nilai={lihatKarakter}
                  onUbah={setLihatKarakter}
                  opsi={karakter.map((c) => ({ nilai: c.id, label: c.name }))}
                />
                {infoKarakter ? <DetailKarakter info={infoKarakter} /> : null}
              </>
            ) : (
              <>
                <PilihanSegmen
                  ariaLabel={TEKS_LOADOUT.pilihGitarAria}
                  nilai={lihatGitar}
                  onUbah={setLihatGitar}
                  opsi={gitar.map((g) => ({ nilai: g.id, label: g.name }))}
                />
                {infoGitar ? <DetailGitar info={infoGitar} /> : null}
              </>
            )}
          </div>
          <div class="loadout-aksi">
            {sedangDipakai ? (
              <p class="loadout-dipakai" role="status">
                {TEKS_LOADOUT.sedangDipakai}
              </p>
            ) : (
              <Tombol varian="utama" penuh disabled={menyimpan} onClick={() => void pakai()}>
                {TEKS_LOADOUT.pakai(namaPilihan)}
              </Tombol>
            )}
          </div>
        </div>
      </div>
    </Layar>
  );
}

function DetailKarakter({ info }: { info: CharacterInfo }) {
  return (
    <div class="loadout-detail">
      <h2 class="loadout-nama">{info.name}</h2>
      <p class="teks-kedua">{info.origin}</p>
      <dl class="loadout-skill">
        <dt class="detail-label">{TEKS_LOADOUT.skillPasif}</dt>
        <dd>
          <strong>{info.passive.name}</strong>
          <span class="teks-kedua">{info.passive.desc}</span>
        </dd>
        <dt class="detail-label">{TEKS_LOADOUT.skillAktif}</dt>
        <dd>
          <strong>{info.active.name}</strong>
          <span class="teks-kedua">{info.active.desc}</span>
        </dd>
      </dl>
      <p class="loadout-bio teks-kedua">{info.bio}</p>
    </div>
  );
}

function DetailGitar({ info }: { info: GuitarInfo }) {
  return (
    <div class="loadout-detail">
      <h2 class="loadout-nama">{info.name}</h2>
      <p>{info.desc}</p>
      <div class="loadout-stat">
        <BarStat label={TEKS_LOADOUT.statDaya} nilai={info.stats.daya} />
        <BarStat label={TEKS_LOADOUT.statPresisi} nilai={info.stats.presisi} />
        <BarStat label={TEKS_LOADOUT.statArus} nilai={info.stats.arus} />
      </div>
      <ul class="loadout-stat-ket teks-kedua teks-kecil">
        <li>{TEKS_LOADOUT.keteranganDaya}</li>
        <li>{TEKS_LOADOUT.keteranganPresisi}</li>
        <li>{TEKS_LOADOUT.keteranganArus}</li>
      </ul>
    </div>
  );
}
