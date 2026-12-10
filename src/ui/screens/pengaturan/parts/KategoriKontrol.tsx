import { useEffect, useState } from 'preact/hooks';
import { useServices } from '../../../../app/context';
import { settings, showToast, updateSettings } from '../../../../app/state';
import { DEFAULT_SETTINGS } from '../../../../core/settings';
import { LANE_STYLES } from '../../../../core/palette';
import type { InputService } from '../../../../core/services';
import type { LaneCount } from '../../../../core/types';
import { assignKey, findKeyConflict, type KeySlot } from '../../../../input/mapping';
import {
  Dialog,
  DialogKonfirmasi,
  Ikon,
  PilihanSegmen,
  Sakelar,
  Tombol,
} from '../../../components';
import { TEKS_PENGATURAN } from '../../../teks';
import { Baris, Kelompok, Seksi, perbarui } from './BarisPengaturan';
import { ringkasNamaGamepad, tangkapTombolGamepad, useNamaGamepad } from './gamepad';
import {
  cariBentrokGamepad,
  labelTombol,
  labelTombolGamepad,
  namaSlot,
  pasangTombolGamepad,
  type SlotGamepad,
} from './kontrol';

const t = TEKS_PENGATURAN.kontrol;

type Tangkap =
  | { jenis: 'keyboard'; slot: KeySlot; nama: string }
  | { jenis: 'gamepad'; slot: SlotGamepad; nama: string };

type Bentrok =
  | { jenis: 'keyboard'; slot: KeySlot; nama: string; kode: string; aksi: string }
  | { jenis: 'gamepad'; slot: SlotGamepad; nama: string; tombol: number; aksi: string };

/**
 * Membatalkan captureNextKey yang masih menunggu. Layanan input tidak punya cara membatalkan,
 * dan panggilan baru malah memulai penangkapan lain, jadi Escape sintetis dikirim: penangkapan
 * yang menunggu menyelesaikan dirinya dengan null.
 */
function batalkanTangkapKeyboard(): void {
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape' }));
}

function useTangkapKeyboard(
  input: InputService,
  tangkap: Tangkap | null,
  selesai: (kode: string | null) => void,
): void {
  const aktif = tangkap?.jenis === 'keyboard';
  useEffect(() => {
    if (!aktif) return;
    let dibatalkan = false;
    let sudah = false;
    void input.captureNextKey().then((kode) => {
      sudah = true;
      if (!dibatalkan) selesai(kode);
    });
    return () => {
      dibatalkan = true;
      // Escape sintetis hanya bila penangkapan masih menunggu; kalau tidak, ia terbaca sebagai Kembali.
      if (!sudah) batalkanTangkapKeyboard();
    };
    // selesai dibaca lewat penutup terbaru di bawah; efek hanya bergantung pada tombol yang diatur.
  }, [aktif, tangkap?.nama]);
}

function useTangkapGamepad(tangkap: Tangkap | null, selesai: (tombol: number) => void): void {
  const aktif = tangkap?.jenis === 'gamepad';
  useEffect(() => {
    if (!aktif) return;
    return tangkapTombolGamepad(selesai);
  }, [aktif, tangkap?.nama]);
}

interface BarisTombolProps {
  nama: string;
  tombol: string;
  glyph?: { ikon: 'segitiga' | 'bulat' | 'belah-ketupat' | 'kotak' | 'plus'; warna: string };
  onKlik: () => void;
  disabled?: boolean;
}

function BarisTombol({ nama, tombol, glyph, onKlik, disabled }: BarisTombolProps) {
  return (
    <li>
      <button
        type="button"
        class="pg-tombol-baris"
        disabled={disabled}
        aria-label={t.ubahAria(nama, tombol)}
        onClick={onKlik}
      >
        {glyph ? (
          <span class="pg-simbol" style={{ color: glyph.warna }} aria-hidden="true">
            <Ikon nama={glyph.ikon} />
          </span>
        ) : (
          <span class="pg-simbol pg-simbol-kosong" aria-hidden="true" />
        )}
        <span class="pg-tombol-nama" aria-hidden="true">
          {nama}
        </span>
        <kbd class="pg-tombol-kunci" aria-hidden="true">
          {tombol}
        </kbd>
      </button>
    </li>
  );
}

export function KategoriKontrol() {
  const { input } = useServices();
  const kontrol = settings.value.controls;
  const [mode, setMode] = useState<LaneCount>(settings.value.gameplay.laneCount);
  const [tangkap, setTangkap] = useState<Tangkap | null>(null);
  const [bentrok, setBentrok] = useState<Bentrok | null>(null);
  const [konfirmasiReset, setKonfirmasiReset] = useState(false);
  const gamepad = useNamaGamepad();
  const gaya = LANE_STYLES[mode];

  function terapkanKeyboard(slot: KeySlot, kode: string, nama: string): void {
    updateSettings((s) => ({ ...s, controls: assignKey(s.controls, slot, kode) }));
    showToast(t.tersimpan(nama, labelTombol(kode)));
  }

  function terapkanGamepad(slot: SlotGamepad, tombol: number, nama: string): void {
    updateSettings((s) => ({ ...s, controls: pasangTombolGamepad(s.controls, slot, tombol) }));
    showToast(t.tersimpan(nama, labelTombolGamepad(tombol)));
  }

  useTangkapKeyboard(input, tangkap, (kode) => {
    if (!tangkap || tangkap.jenis !== 'keyboard') return;
    const { slot, nama } = tangkap;
    setTangkap(null);
    if (kode === null || kode === kontrol[slot.group][slot.index]) return;
    const lawan = findKeyConflict(kontrol, slot, kode);
    if (lawan) setBentrok({ jenis: 'keyboard', slot, nama, kode, aksi: namaSlot(lawan) });
    else terapkanKeyboard(slot, kode, nama);
  });

  useTangkapGamepad(tangkap, (tombol) => {
    if (!tangkap || tangkap.jenis !== 'gamepad') return;
    const { slot, nama } = tangkap;
    setTangkap(null);
    const lawan = cariBentrokGamepad(kontrol, slot, tombol)[0];
    if (lawan) setBentrok({ jenis: 'gamepad', slot, nama, tombol, aksi: namaSlot(lawan) });
    else terapkanGamepad(slot, tombol, nama);
  });

  function tukar(): void {
    if (!bentrok) return;
    if (bentrok.jenis === 'keyboard') terapkanKeyboard(bentrok.slot, bentrok.kode, bentrok.nama);
    else terapkanGamepad(bentrok.slot, bentrok.tombol, bentrok.nama);
    setBentrok(null);
  }

  function kembalikan(): void {
    const d = DEFAULT_SETTINGS.controls;
    updateSettings((s) => ({
      ...s,
      controls: {
        ...s.controls,
        lanes4: [...d.lanes4],
        lanes5: [...d.lanes5],
        skill: [...d.skill],
        jeda: [...d.jeda],
        gamepadLanes4: [...d.gamepadLanes4],
        gamepadLanes5: [...d.gamepadLanes5],
        gamepadSkill: d.gamepadSkill,
        gamepadJeda: d.gamepadJeda,
      },
    }));
    setKonfirmasiReset(false);
    showToast(t.kembalikanSelesai);
  }

  const kunciLajur = mode === 5 ? kontrol.lanes5 : kontrol.lanes4;
  const tombolLajur = mode === 5 ? kontrol.gamepadLanes5 : kontrol.gamepadLanes4;
  const grupKey = mode === 5 ? 'lanes5' : 'lanes4';
  const grupPad = mode === 5 ? 'gamepadLanes5' : 'gamepadLanes4';

  return (
    <>
      <Seksi judul={t.tombolKeyboard}>
        <Kelompok label={t.mode}>
          <PilihanSegmen<number>
            ariaLabel={t.mode}
            nilai={mode}
            opsi={[4, 5].map((n) => ({ nilai: n, label: t.modeOpsi(n) }))}
            onUbah={(n) => setMode(n === 5 ? 5 : 4)}
          />
        </Kelompok>
        <ul class="pg-daftar-tombol">
          {kunciLajur.map((kode, i) => {
            const nama = t.lajur(i + 1);
            const gaya1 = gaya[i];
            return (
              <BarisTombol
                key={`${grupKey}-${i}`}
                nama={nama}
                tombol={labelTombol(kode)}
                glyph={gaya1 ? { ikon: gaya1.glyph, warna: gaya1.color } : undefined}
                onKlik={() =>
                  setTangkap({
                    jenis: 'keyboard',
                    slot: { group: grupKey, index: i },
                    nama: namaSlot({ group: grupKey, index: i }),
                  })
                }
              />
            );
          })}
          {(['skill', 'jeda'] as const).flatMap((grup) =>
            kontrol[grup].map((kode, i) => {
              const nama =
                kontrol[grup].length > 1
                  ? `${grup === 'skill' ? t.skill : t.jeda}, ${t.tombolKe(i + 1)}`
                  : grup === 'skill'
                    ? t.skill
                    : t.jeda;
              return (
                <BarisTombol
                  key={`${grup}-${i}`}
                  nama={nama}
                  tombol={labelTombol(kode)}
                  onKlik={() =>
                    setTangkap({
                      jenis: 'keyboard',
                      slot: { group: grup, index: i },
                      nama: namaSlot({ group: grup, index: i }),
                    })
                  }
                />
              );
            }),
          )}
        </ul>
      </Seksi>

      <Seksi judul={t.tombolGamepad}>
        <p class="pg-ket" role="status">
          {gamepad ? t.gamepadSiap(ringkasNamaGamepad(gamepad)) : t.gamepadKosong}
        </p>
        <ul class="pg-daftar-tombol">
          {tombolLajur.map((tombol, i) => {
            const gaya1 = gaya[i];
            return (
              <BarisTombol
                key={`${grupPad}-${i}`}
                nama={t.lajur(i + 1)}
                tombol={labelTombolGamepad(tombol)}
                glyph={gaya1 ? { ikon: gaya1.glyph, warna: gaya1.color } : undefined}
                disabled={!gamepad}
                onKlik={() =>
                  setTangkap({
                    jenis: 'gamepad',
                    slot: { group: grupPad, index: i },
                    nama: t.lajur(i + 1),
                  })
                }
              />
            );
          })}
          <BarisTombol
            nama={t.skill}
            tombol={labelTombolGamepad(kontrol.gamepadSkill)}
            disabled={!gamepad}
            onKlik={() =>
              setTangkap({ jenis: 'gamepad', slot: { group: 'gamepadSkill' }, nama: t.skill })
            }
          />
          <BarisTombol
            nama={t.jeda}
            tombol={labelTombolGamepad(kontrol.gamepadJeda)}
            disabled={!gamepad}
            onKlik={() =>
              setTangkap({ jenis: 'gamepad', slot: { group: 'gamepadJeda' }, nama: t.jeda })
            }
          />
        </ul>
      </Seksi>

      <Seksi judul={t.tanganSentuhan}>
        <Baris>
          <Sakelar
            label={t.kidal}
            keterangan={t.kidalKet}
            nyala={kontrol.leftHanded}
            onUbah={(leftHanded) => perbarui('controls', { leftHanded })}
          />
        </Baris>
        <Kelompok label={t.zonaSentuh}>
          <PilihanSegmen<'bawah' | 'penuh'>
            ariaLabel={t.zonaSentuh}
            nilai={kontrol.touchZone}
            opsi={[
              { nilai: 'bawah', label: t.zonaBawah },
              { nilai: 'penuh', label: t.zonaPenuh },
            ]}
            onUbah={(touchZone) => perbarui('controls', { touchZone })}
          />
        </Kelompok>
        <Baris>
          <Tombol onClick={() => setKonfirmasiReset(true)}>{t.kembalikan}</Tombol>
        </Baris>
      </Seksi>

      {tangkap ? (
        <Dialog
          judul={t.tangkapJudul}
          onTutup={() => setTangkap(null)}
          aksi={
            <Tombol fokusAwal onClick={() => setTangkap(null)}>
              {t.tangkapBatal}
            </Tombol>
          }
        >
          <p class="pg-tangkap" role="status" aria-live="assertive">
            {tangkap.jenis === 'keyboard'
              ? t.tangkapKeyboard(tangkap.nama)
              : t.tangkapGamepad(tangkap.nama)}
          </p>
        </Dialog>
      ) : null}

      {bentrok ? (
        <DialogKonfirmasi
          judul={t.bentrokJudul}
          isi={t.bentrok(
            bentrok.jenis === 'keyboard'
              ? labelTombol(bentrok.kode)
              : labelTombolGamepad(bentrok.tombol),
            bentrok.aksi,
          )}
          labelYa={t.tukar}
          onYa={tukar}
          onBatal={() => setBentrok(null)}
        />
      ) : null}

      {konfirmasiReset ? (
        <DialogKonfirmasi
          judul={t.kembalikanJudul}
          isi={t.kembalikanIsi}
          labelYa={t.kembalikanYa}
          onYa={kembalikan}
          onBatal={() => setKonfirmasiReset(false)}
        />
      ) : null}
    </>
  );
}
