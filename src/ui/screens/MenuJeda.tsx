import { useEffect, useRef, useState } from 'preact/hooks';
import { useController, useServices } from '../../app/context';
import { hasCheckpoint, hud, jedaDialogOpen, nowPlaying, pauseNotice } from '../../app/gameState';
import { navigate } from '../../app/router';
import { settings, showToast, updateSettings } from '../../app/state';
import type { SaveSlotId, SavedGame } from '../../core/types';
import {
  Dialog,
  DialogKonfirmasi,
  Slider,
  StatusDaftar,
  Tombol,
  useKembali,
  useLandscape,
  type StatusDaftarNilai,
} from '../components';
import { formatDurasi, formatOffset, formatWaktuLalu } from '../format';
import { NAMA_TINGKAT, TEKS_JEDA, TEKS_UMUM, pesanGalat } from '../teks';

type SlotManual = 'slot-1' | 'slot-2' | 'slot-3';
const SLOT: readonly SlotManual[] = ['slot-1', 'slot-2', 'slot-3'];

function nomorSlot(slot: SlotManual): number {
  return Number(slot.slice(-1));
}

/** Pengaturan cepat: perubahan langsung berlaku dan disimpan (docs/03 bagian 8). */
function PengaturanCepat() {
  const s = settings.value;
  const spotify = nowPlaying.value?.spotify != null;
  const t = TEKS_JEDA.pengaturan;
  return (
    <div class="jeda-cepat">
      <h3 class="jeda-cepat-judul">{t.judul}</h3>
      {spotify ? (
        <p class="teks-kedua">{t.volumeSpotify}</p>
      ) : (
        <>
          <Slider
            label={t.volumeMusik}
            nilai={Math.round(s.audio.music * 100)}
            min={0}
            max={100}
            langkah={5}
            format={t.persen}
            onUbah={(v) => updateSettings((c) => ({ ...c, audio: { ...c.audio, music: v / 100 } }))}
          />
          <Slider
            label={t.volumeEfek}
            nilai={Math.round(s.audio.sfx * 100)}
            min={0}
            max={100}
            langkah={5}
            format={t.persen}
            onUbah={(v) => updateSettings((c) => ({ ...c, audio: { ...c.audio, sfx: v / 100 } }))}
          />
        </>
      )}
      <Slider
        label={t.offsetAudio}
        nilai={s.audio.audioOffsetMs}
        min={-300}
        max={300}
        langkah={1}
        format={formatOffset}
        onUbah={(v) => updateSettings((c) => ({ ...c, audio: { ...c.audio, audioOffsetMs: v } }))}
      />
      <Slider
        label={t.kecepatanNada}
        nilai={s.gameplay.noteSpeed}
        min={1}
        max={4}
        langkah={0.1}
        format={(v) => v.toFixed(1).replace('.', ',')}
        onUbah={(v) =>
          updateSettings((c) => ({
            ...c,
            gameplay: { ...c.gameplay, noteSpeed: Math.round(v * 10) / 10 },
          }))
        }
      />
    </div>
  );
}

interface DialogSimpanProps {
  onTutup: () => void;
}

function DialogSimpan({ onTutup }: DialogSimpanProps) {
  const { storage } = useServices();
  const controller = useController();
  const [status, setStatus] = useState<StatusDaftarNilai>('memuat');
  const [isi, setIsi] = useState<Partial<Record<SaveSlotId, SavedGame>>>({});
  const [galatSimpan, setGalatSimpan] = useState<string | null>(null);
  const [timpa, setTimpa] = useState<SlotManual | null>(null);
  const [galatMuat, setGalatMuat] = useState<string | undefined>();
  const [percobaan, setPercobaan] = useState(0);
  const t = TEKS_JEDA.simpanDialog;

  useEffect(() => {
    setStatus('memuat');
    storage
      .listSaves()
      .then((daftar) => {
        const peta: Partial<Record<SaveSlotId, SavedGame>> = {};
        for (const item of daftar) peta[item.slot] = item.data;
        setIsi(peta);
        setStatus('siap');
      })
      .catch((error: unknown) => {
        setGalatMuat(pesanGalat(error));
        setStatus('galat');
      });
  }, [storage, percobaan]);

  async function simpan(slot: SlotManual): Promise<void> {
    setGalatSimpan(null);
    try {
      await controller.saveToSlot(slot);
      showToast(t.tersimpan(nomorSlot(slot)));
      onTutup();
    } catch (error) {
      setGalatSimpan(pesanGalat(error));
    }
  }

  function pilih(slot: SlotManual): void {
    if (isi[slot]) setTimpa(slot);
    else void simpan(slot);
  }

  if (timpa) {
    const lama = isi[timpa];
    return (
      <DialogKonfirmasi
        judul={t.timpaJudul(nomorSlot(timpa))}
        isi={t.timpaIsi(lama?.title ?? '')}
        labelYa={t.timpa}
        bahaya
        onYa={() => {
          const slot = timpa;
          setTimpa(null);
          void simpan(slot);
        }}
        onBatal={() => setTimpa(null)}
      />
    );
  }

  return (
    <Dialog
      judul={t.judul}
      onTutup={onTutup}
      aksi={
        <Tombol onClick={onTutup} fokusAwal>
          {TEKS_UMUM.batal}
        </Tombol>
      }
    >
      <StatusDaftar
        status={status}
        teksMemuat={t.memuat}
        teksKosong=""
        teksGalat={galatMuat}
        onCobaLagi={() => setPercobaan((n) => n + 1)}
        barisKerangka={3}
      >
        <ul class="daftar slot-daftar">
          {SLOT.map((slot) => {
            const data = isi[slot];
            const nama = t.slot(nomorSlot(slot));
            return (
              <li key={slot}>
                <button type="button" class="slot-tombol" onClick={() => pilih(slot)}>
                  <span class="slot-nama">{nama}</span>
                  <span class="slot-isi teks-kedua">
                    {data
                      ? t.isiSlot(
                          data.title,
                          NAMA_TINGKAT[data.difficulty],
                          formatDurasi(data.snapshot.t),
                          formatWaktuLalu(data.savedAt, Date.now()),
                        )
                      : t.kosong}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </StatusDaftar>
      {galatSimpan ? (
        <p class="status-galat" role="alert">
          {galatSimpan}
        </p>
      ) : null}
    </Dialog>
  );
}

/** Menu jeda: tirai Malam 70% dan panel di atas permainan yang membeku (docs/03 bagian 8). */
export function MenuJeda() {
  const controller = useController();
  const landscape = useLandscape();
  const now = nowPlaying.value;
  const state = hud.value;
  const [tampilan, setTampilan] = useState<'utama' | 'cepat'>('utama');
  const [dialog, setDialog] = useState<'simpan' | 'keluar' | null>(null);
  const lanjutRef = useRef<HTMLButtonElement>(null);
  const adaCheckpoint = hasCheckpoint.value;
  const t = TEKS_JEDA;

  useEffect(() => {
    lanjutRef.current?.focus();
  }, []);
  useEffect(() => {
    jedaDialogOpen.value = dialog !== null;
    return () => {
      jedaDialogOpen.value = false;
    };
  }, [dialog]);

  useKembali(() => {
    if (tampilan === 'cepat' && !landscape) setTampilan('utama');
    else void controller.resume();
  });

  if (!now) return null;
  const ringkasan = t.ringkasan(
    now.title,
    NAMA_TINGKAT[now.request.difficulty],
    now.request.laneCount,
  );
  const posisi = t.posisi(formatDurasi(state.songTime), formatDurasi(now.durationSec));
  const tampilCepat = tampilan === 'cepat' || landscape;
  const tampilMenu = tampilan === 'utama' || landscape;

  return (
    <div class="jeda-tirai">
      <div class={`jeda-bayangan ${dialog ? 'jeda-tersembunyi' : ''}`}>
        <section
          class={`panel jeda-panel ${landscape ? 'jeda-lanskap' : ''}`}
          aria-labelledby="jeda-judul"
        >
          <div class="jeda-kepala">
            <h2 id="jeda-judul" class="jeda-judul">
              {t.judul}
            </h2>
            <p class="teks-kedua teks-kecil jeda-ringkasan">
              {landscape ? ringkasan : `${now.title} . ${posisi}`}
            </p>
          </div>
          {pauseNotice.value ? (
            <p class="jeda-pesan" role="alert">
              {pauseNotice.value}
            </p>
          ) : null}
          {now.request.practice ? <p class="teks-kecil teks-kedua">{t.latihan}</p> : null}
          <div class="jeda-badan">
            {tampilMenu ? (
              <div class="jeda-menu">
                <Tombol
                  varian="utama"
                  penuh
                  tombolRef={lanjutRef}
                  onClick={() => void controller.resume()}
                >
                  {t.lanjutkan}
                </Tombol>
                <Tombol penuh ikon="ulang" onClick={() => void controller.restartFromCheckpoint()}>
                  {adaCheckpoint ? t.ulangCheckpoint : t.ulangAwal}
                </Tombol>
                <Tombol penuh ikon="simpan" onClick={() => setDialog('simpan')}>
                  {t.simpan}
                </Tombol>
                <Tombol penuh ikon="muat" onClick={() => navigate('muatPermainan')}>
                  {t.muat}
                </Tombol>
                {!landscape ? (
                  <Tombol penuh onClick={() => setTampilan('cepat')} ariaHaspopup="dialog">
                    {t.pengaturanCepat}
                  </Tombol>
                ) : null}
                <Tombol penuh bahaya onClick={() => setDialog('keluar')}>
                  {t.keluar}
                </Tombol>
              </div>
            ) : null}
            {tampilCepat ? (
              <div class="jeda-samping">
                <PengaturanCepat />
                {!landscape ? (
                  <Tombol penuh onClick={() => setTampilan('utama')}>
                    {t.kembaliKeJeda}
                  </Tombol>
                ) : null}
              </div>
            ) : null}
          </div>
        </section>
      </div>
      {dialog === 'simpan' ? <DialogSimpan onTutup={() => setDialog(null)} /> : null}
      {dialog === 'keluar' ? (
        <DialogKonfirmasi
          judul={t.keluarDialog.judul}
          isi={t.keluarDialog.isi}
          labelYa={t.keluarDialog.keluar}
          bahaya
          onYa={() => {
            setDialog(null);
            controller.leaveToLibrary();
          }}
          onBatal={() => setDialog(null)}
        />
      ) : null}
    </div>
  );
}
