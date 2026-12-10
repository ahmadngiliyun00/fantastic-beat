import { useEffect, useState } from 'preact/hooks';
import { useServices } from '../../../../app/context';
import { settings } from '../../../../app/state';
import type { Grade } from '../../../../core/types';

/**
 * Peringkat terbaik per lagu untuk tingkat dan jumlah lajur yang sedang dipilih. Rekor yang gagal
 * dibaca dibiarkan kosong: daftar tetap tampil tanpa peringkat (docs/03 bagian 5, tab Bawaan).
 */
export function useRekor(songIds: readonly string[]): Readonly<Record<string, Grade | null>> {
  const { storage } = useServices();
  const { difficulty, laneCount } = settings.value.gameplay;
  const [peta, setPeta] = useState<Record<string, Grade | null>>({});
  const kunci = songIds.join('|');

  useEffect(() => {
    let batal = false;
    setPeta({});
    void Promise.all(
      songIds.map(async (songId): Promise<[string, Grade | null]> => {
        try {
          const rekor = await storage.getBest({ songId, difficulty, laneCount });
          return [songId, rekor ? rekor.grade : null];
        } catch (error) {
          console.error('Rekor tidak terbaca', error);
          return [songId, null];
        }
      }),
    ).then((pasangan) => {
      if (!batal) setPeta(Object.fromEntries(pasangan));
    });
    return () => {
      batal = true;
    };
    // songIds dibaca lewat kunci supaya larik baru dengan isi sama tidak memicu pembacaan ulang.
  }, [storage, difficulty, laneCount, kunci]);

  return peta;
}
