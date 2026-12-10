import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { isAppError, type ErrorCode } from '../../../../core/errors';
import type { Page } from '../../../../core/types';
import { pesanGalat } from '../../../teks';

export const UKURAN_HALAMAN = 50;

export interface HasilHalaman<T> {
  items: T[];
  /** 'memuat' hanya untuk halaman pertama; halaman berikutnya memakai memuatLagi. */
  status: 'diam' | 'memuat' | 'siap' | 'galat';
  galat: string | null;
  kodeGalat: ErrorCode | null;
  ada: boolean;
  memuatLagi: boolean;
  muatLagi: () => void;
  ulang: () => void;
}

/**
 * Daftar berhalaman 50 per halaman (docs/03 bagian 5, tab Spotify). ambil bernilai null berarti
 * belum ada yang dimuat, misalnya kotak cari masih kosong. Hasil dari kunci yang sudah usang dibuang.
 */
export function useHalaman<T>(
  ambil: ((offset: number) => Promise<Page<T>>) | null,
  kunci: readonly unknown[],
): HasilHalaman<T> {
  const [items, setItems] = useState<T[]>([]);
  const [status, setStatus] = useState<HasilHalaman<T>['status']>(ambil ? 'memuat' : 'diam');
  const [galat, setGalat] = useState<string | null>(null);
  const [kodeGalat, setKodeGalat] = useState<ErrorCode | null>(null);
  const [ada, setAda] = useState(false);
  const [memuatLagi, setMemuatLagi] = useState(false);
  const [percobaan, setPercobaan] = useState(0);
  const generasi = useRef(0);
  const ambilRef = useRef(ambil);
  ambilRef.current = ambil;
  const jumlah = useRef(0);
  jumlah.current = items.length;

  useEffect(() => {
    generasi.current += 1;
    const saya = generasi.current;
    setItems([]);
    setGalat(null);
    setKodeGalat(null);
    setAda(false);
    setMemuatLagi(false);
    const fungsi = ambilRef.current;
    if (!fungsi) {
      setStatus('diam');
      return;
    }
    setStatus('memuat');
    fungsi(0)
      .then((halaman) => {
        if (generasi.current !== saya) return;
        setItems(halaman.items);
        setAda(halaman.hasNext);
        setStatus('siap');
      })
      .catch((error: unknown) => {
        if (generasi.current !== saya) return;
        console.error('Daftar Spotify gagal dimuat', error);
        setGalat(pesanGalat(error));
        setKodeGalat(isAppError(error) ? error.code : null);
        setStatus('galat');
      });
    // ambil dibaca lewat ref; kunci dan percobaan ulang yang menentukan kapan memuat dari awal.
  }, [percobaan, ...kunci]);

  const muatLagi = useCallback(() => {
    const fungsi = ambilRef.current;
    if (!fungsi) return;
    const saya = generasi.current;
    setMemuatLagi(true);
    setGalat(null);
    setKodeGalat(null);
    fungsi(jumlah.current)
      .then((halaman) => {
        if (generasi.current !== saya) return;
        setItems((lama) => [...lama, ...halaman.items]);
        setAda(halaman.hasNext);
        setMemuatLagi(false);
      })
      .catch((error: unknown) => {
        if (generasi.current !== saya) return;
        setGalat(pesanGalat(error));
        setKodeGalat(isAppError(error) ? error.code : null);
        setMemuatLagi(false);
      });
  }, []);

  const ulang = useCallback(() => setPercobaan((n) => n + 1), []);
  return { items, status, galat, kodeGalat, ada, memuatLagi, muatLagi, ulang };
}
