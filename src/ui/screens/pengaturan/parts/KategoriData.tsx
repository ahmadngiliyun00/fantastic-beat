import { useEffect, useRef, useState } from 'preact/hooks';
import { useServices } from '../../../../app/context';
import { reset } from '../../../../app/router';
import { PERINGATAN_KEY, profile, profileLoaded, settings, showToast } from '../../../../app/state';
import { DEFAULT_SETTINGS } from '../../../../core/settings';
import {
  DialogKonfirmasi,
  StatusDaftar,
  Tombol,
  type StatusDaftarNilai,
} from '../../../components';
import { TEKS_PENGATURAN, pesanGalat } from '../../../teks';
import { Baris, Seksi } from './BarisPengaturan';
import {
  bacaRingkasan,
  tampakSepertiCadangan,
  tanggalBerkas,
  type RingkasanData,
} from './cadangan';

const t = TEKS_PENGATURAN.data;

type Dialog = null | { jenis: 'impor'; isi: string } | { jenis: 'hapus' };

export function KategoriData() {
  const { storage, platform, spotify } = useServices();
  const [status, setStatus] = useState<StatusDaftarNilai>('memuat');
  const [ringkasan, setRingkasan] = useState<RingkasanData | null>(null);
  const [percobaan, setPercobaan] = useState(0);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const inputBerkas = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let hidup = true;
    setStatus('memuat');
    bacaRingkasan(storage)
      .then((hasil) => {
        if (!hidup) return;
        setRingkasan(hasil);
        setStatus('siap');
      })
      .catch((error: unknown) => {
        console.error('Ringkasan data gagal dibaca', error);
        if (hidup) setStatus('galat');
      });
    return () => {
      hidup = false;
    };
  }, [storage, percobaan]);

  async function ekspor(): Promise<void> {
    setSibuk(true);
    setGalat(null);
    try {
      const json = await storage.exportAll();
      await platform.shareText(t.namaBerkas(tanggalBerkas(new Date())), json);
      showToast(t.eksporSelesai);
    } catch (error) {
      setGalat(pesanGalat(error));
    } finally {
      setSibuk(false);
    }
  }

  async function pilihBerkas(e: Event): Promise<void> {
    const input = e.currentTarget as HTMLInputElement;
    const berkas = input.files?.[0];
    // Dikosongkan supaya berkas yang sama bisa dipilih lagi setelah galat.
    input.value = '';
    if (!berkas) return;
    setGalat(null);
    try {
      const isi = await berkas.text();
      if (!tampakSepertiCadangan(isi)) {
        setGalat(t.imporRusak);
        return;
      }
      setDialog({ jenis: 'impor', isi });
    } catch {
      setGalat(t.imporRusak);
    }
  }

  async function impor(isi: string): Promise<void> {
    setDialog(null);
    setSibuk(true);
    setGalat(null);
    try {
      await storage.importAll(isi);
      // Pengaturan dan profil di memori mengikuti isi cadangan yang baru dipulihkan.
      settings.value = storage.loadSettings();
      profile.value = await storage.loadProfile();
      showToast(t.imporSelesai);
      setPercobaan((n) => n + 1);
    } catch (error) {
      const kode = (error as { code?: string } | null)?.code;
      setGalat(kode === 'paket-rusak' ? t.imporRusak : pesanGalat(error));
    } finally {
      setSibuk(false);
    }
  }

  async function hapusSemua(): Promise<void> {
    setDialog(null);
    setSibuk(true);
    setGalat(null);
    try {
      await storage.clearAll();
      spotify.disconnect();
      try {
        localStorage.removeItem(PERINGATAN_KEY);
      } catch {
        // Penanda tidak bisa dihapus: peringatan tetap ditampilkan karena profil sudah kosong.
      }
      profile.value = null;
      profileLoaded.value = true;
      settings.value = DEFAULT_SETTINGS;
      reset({ id: 'peringatan', params: undefined });
    } catch (error) {
      setGalat(pesanGalat(error));
      setSibuk(false);
    }
  }

  return (
    <>
      <Seksi judul={t.ringkasanJudul}>
        <StatusDaftar
          status={status}
          teksMemuat={t.memuat}
          teksKosong=""
          teksGalat={t.galatMuat}
          onCobaLagi={() => setPercobaan((n) => n + 1)}
          barisKerangka={1}
        >
          {ringkasan ? (
            <div class="pg-ringkasan">
              <p class="angka">
                {t.ringkasan(ringkasan.lagu, ringkasan.simpanan, ringkasan.persiapan)}
              </p>
              {ringkasan.mb !== null ? <p class="pg-ket angka">{t.ruang(ringkasan.mb)}</p> : null}
            </div>
          ) : null}
        </StatusDaftar>
      </Seksi>

      <Seksi judul={t.cadangan}>
        <Baris>
          <Tombol onClick={() => void ekspor()} disabled={sibuk}>
            {t.ekspor}
          </Tombol>
          <p class="pg-ket">{t.eksporKet}</p>
        </Baris>
        <Baris>
          <Tombol onClick={() => inputBerkas.current?.click()} disabled={sibuk}>
            {t.impor}
          </Tombol>
          <input
            ref={inputBerkas}
            class="sr-saja"
            type="file"
            accept="application/json,.json"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => void pilihBerkas(e)}
          />
        </Baris>
        {galat ? (
          <p class="pg-galat" role="alert">
            {galat}
          </p>
        ) : null}
      </Seksi>

      <Seksi judul={t.bahaya}>
        <Baris>
          <Tombol bahaya onClick={() => setDialog({ jenis: 'hapus' })} disabled={sibuk}>
            {t.hapus}
          </Tombol>
          <p class="pg-ket">{t.hapusKet}</p>
        </Baris>
      </Seksi>

      {dialog?.jenis === 'impor' ? (
        <DialogKonfirmasi
          judul={t.imporJudul}
          isi={t.imporIsi}
          labelYa={t.imporYa}
          onYa={() => void impor(dialog.isi)}
          onBatal={() => setDialog(null)}
        />
      ) : null}
      {dialog?.jenis === 'hapus' ? (
        <DialogKonfirmasi
          judul={t.hapusJudul}
          isi={t.hapusIsi}
          labelYa={t.hapusYa}
          bahaya
          onYa={() => void hapusSemua()}
          onBatal={() => setDialog(null)}
        />
      ) : null}
    </>
  );
}
