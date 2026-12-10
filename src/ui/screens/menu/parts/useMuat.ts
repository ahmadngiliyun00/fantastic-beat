import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { pesanGalat } from '../../../teks';

export type StatusMuat = 'memuat' | 'siap' | 'galat';

export interface HasilMuat<T> {
  status: StatusMuat;
  data: T | null;
  /** Pesan galat siap tampil, null bila tidak ada. */
  galat: string | null;
  ulang: () => void;
  /** Mengganti data tanpa memuat ulang, misalnya setelah menghapus satu baris. */
  setData: (next: T) => void;
}

/**
 * Memuat data asinkron dengan tiga status. Hasil dari pemuatan yang sudah usang diabaikan, jadi
 * berpindah tab atau mengetik cepat tidak menimpa data yang lebih baru.
 */
export function useMuat<T>(muat: () => Promise<T>, kunci: readonly unknown[]): HasilMuat<T> {
  const [status, setStatus] = useState<StatusMuat>('memuat');
  const [data, setDataState] = useState<T | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [percobaan, setPercobaan] = useState(0);
  const muatRef = useRef(muat);
  muatRef.current = muat;

  useEffect(() => {
    let batal = false;
    setStatus('memuat');
    setGalat(null);
    muatRef
      .current()
      .then((hasil) => {
        if (batal) return;
        setDataState(hasil);
        setStatus('siap');
      })
      .catch((error: unknown) => {
        if (batal) return;
        console.error('Pemuatan gagal', error);
        setGalat(pesanGalat(error));
        setStatus('galat');
      });
    return () => {
      batal = true;
    };
    // muat dibaca lewat ref; hanya kunci dan percobaan ulang yang memicu pemuatan baru.
  }, [percobaan, ...kunci]);

  const ulang = useCallback(() => setPercobaan((n) => n + 1), []);
  const setData = useCallback((next: T) => setDataState(next), []);
  return { status, data, galat, ulang, setData };
}
