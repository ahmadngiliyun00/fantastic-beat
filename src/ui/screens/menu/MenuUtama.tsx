import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useServices } from '../../../app/context';
import { navigate } from '../../../app/router';
import { libraryTab, profile, settingsCategory } from '../../../app/state';
import { LOADOUT_AWAL } from '../../../app/startHook';
import { LogoKristal, Tombol, useScene } from '../../components';
import { TEKS_MENU_UTAMA } from '../../teks';
import './parts/menu.css';

/** Menu utama: Main adalah fokus layar (docs/03 bagian 4). Layar utama tidak punya tombol Kembali. */
export function MenuUtama() {
  const { storage, loadouts } = useServices();
  const pemain = profile.value;
  const loadout = pemain?.loadout ?? LOADOUT_AWAL;
  const [adaSimpanan, setAdaSimpanan] = useState(false);
  const tombolMain = useRef<HTMLButtonElement>(null);
  useScene({ kind: 'menu', stage: 'orbit-neon', mood: 'menu' });

  useEffect(() => {
    tombolMain.current?.focus();
  }, []);

  // Tombol Lanjutkan baru tampil setelah daftar simpanan terbaca, supaya tidak muncul lalu hilang.
  useEffect(() => {
    let batal = false;
    storage
      .listSaves()
      .then((daftar) => {
        if (!batal) setAdaSimpanan(daftar.length > 0);
      })
      .catch((error: unknown) => {
        console.error('Simpanan tidak terbaca', error);
      });
    return () => {
      batal = true;
    };
  }, [storage]);

  const ringkasan = useMemo(() => {
    const karakter = loadouts.characters().find((c) => c.id === loadout.characterId)?.name ?? '';
    const gitar = loadouts.guitars().find((g) => g.id === loadout.guitarId)?.name ?? '';
    return TEKS_MENU_UTAMA.ringkasanLoadout(karakter, gitar);
  }, [loadouts, loadout.characterId, loadout.guitarId]);

  return (
    <section class="layar layar-menu-utama" aria-labelledby="menu-sapaan">
      <header class="menu-kepala">
        <h1 id="menu-sapaan" class="menu-sapaan">
          {TEKS_MENU_UTAMA.sapaan(pemain?.name ?? '')}
        </h1>
        <p class="menu-ringkasan teks-kedua">{ringkasan}</p>
      </header>
      <nav class="menu-kolom" aria-label={TEKS_MENU_UTAMA.daftarAria}>
        <LogoKristal ukuran={72} />
        <Tombol
          varian="utama"
          penuh
          tombolRef={tombolMain}
          onClick={() => navigate('pustaka', { tab: libraryTab.value })}
        >
          {TEKS_MENU_UTAMA.main}
        </Tombol>
        {adaSimpanan ? (
          <Tombol penuh onClick={() => navigate('muatPermainan')}>
            {TEKS_MENU_UTAMA.lanjutkan}
          </Tombol>
        ) : null}
        <Tombol penuh onClick={() => navigate('loadout')}>
          {TEKS_MENU_UTAMA.loadout}
        </Tombol>
        <Tombol penuh onClick={() => navigate('tutorial')}>
          {TEKS_MENU_UTAMA.tutorial}
        </Tombol>
        <Tombol penuh onClick={() => navigate('pengaturan', { kategori: settingsCategory.value })}>
          {TEKS_MENU_UTAMA.pengaturan}
        </Tombol>
        <Tombol penuh onClick={() => navigate('tentang')}>
          {TEKS_MENU_UTAMA.tentang}
        </Tombol>
      </nav>
    </section>
  );
}
