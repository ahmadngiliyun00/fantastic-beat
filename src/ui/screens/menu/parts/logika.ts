import type { SavedGame, ScoreRecord, SongRef } from '../../../../core/types';
import { formatAngka, formatPersen } from '../../../format';
import { NAMA_PERINGKAT, TEKS_DETAIL, TEKS_LOKAL, TEKS_PROFIL } from '../../../teks';

// Logika murni layar menu. Dipisah dari komponen supaya bisa diuji tanpa DOM.

export const NAMA_MAKS = 20;
export const JUDUL_MAKS = 80;
export const ARTIS_MAKS = 80;

/** Spasi di ujung dibuang, lalu 1 sampai 20 karakter. Karakter dihitung per huruf, bukan per byte. */
export function validasiNama(mentah: string): { nilai: string; galat: string | null } {
  const nilai = mentah.trim();
  const panjang = Array.from(nilai).length;
  if (panjang === 0) return { nilai, galat: TEKS_PROFIL.galatKosong };
  if (panjang > NAMA_MAKS) return { nilai, galat: TEKS_PROFIL.galatPanjang };
  return { nilai, galat: null };
}

export function validasiJudulLagu(mentah: string): { nilai: string; galat: string | null } {
  const nilai = mentah.trim();
  const panjang = Array.from(nilai).length;
  if (panjang === 0) return { nilai, galat: TEKS_LOKAL.dialog.galatKosong };
  if (panjang > JUDUL_MAKS) return { nilai, galat: TEKS_LOKAL.dialog.galatPanjang };
  return { nilai, galat: null };
}

/** Artis kosong disimpan sebagai "Tidak diketahui" (docs/03 bagian 5). */
export function validasiArtis(mentah: string): { nilai: string; galat: string | null } {
  const nilai = mentah.trim();
  if (Array.from(nilai).length > ARTIS_MAKS) {
    return { nilai, galat: TEKS_LOKAL.dialog.galatArtisPanjang };
  }
  return { nilai: nilai === '' ? TEKS_LOKAL.tidakDikenal : nilai, galat: null };
}

/** "lagu saya.final.mp3" menjadi "lagu saya.final". */
export function judulDariBerkas(namaBerkas: string): string {
  const titik = namaBerkas.lastIndexOf('.');
  const tanpaEkstensi = titik > 0 ? namaBerkas.slice(0, titik) : namaBerkas;
  return tanpaEkstensi.replace(/_+/g, ' ').trim();
}

const SATUAN_UKURAN = ['B', 'KB', 'MB', 'GB'] as const;
const satuDesimal = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** 3.145.728 menjadi "3,0 MB". Format angka Indonesia. */
export function formatUkuran(byte: number): string {
  if (!Number.isFinite(byte) || byte < 0) return '0 B';
  let nilai = byte;
  let i = 0;
  while (nilai >= 1024 && i < SATUAN_UKURAN.length - 1) {
    nilai /= 1024;
    i += 1;
  }
  const teks = i === 0 ? formatAngka(nilai) : satuDesimal.format(nilai);
  return `${teks} ${SATUAN_UKURAN[i]}`;
}

/** 118,24 menjadi "118,2". */
export function formatBpm(bpm: number): string {
  return satuDesimal.format(Number.isFinite(bpm) ? bpm : 0);
}

/** Nama berkas aman untuk diunduh atau dibagikan di semua sistem. */
export function namaBerkasPaket(judul: string): string {
  const aman = judul
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
  return `${aman === '' ? 'lagu' : aman}.fbpack.json`;
}

/** Peringkat untuk baris pustaka. null berarti belum pernah dimainkan. */
export function peringkatBaris(rekor: ScoreRecord | null): string | null {
  return rekor ? NAMA_PERINGKAT[rekor.grade] : null;
}

/** "A . 182.340 . 93,1%" dan "dibantu" bila rekor dibuat dengan muat atau checkpoint. */
export function teksRekor(rekor: ScoreRecord): string {
  const dasar = TEKS_DETAIL.rekor(
    NAMA_PERINGKAT[rekor.grade],
    formatAngka(rekor.score),
    formatPersen(rekor.accuracy),
  );
  return rekor.assisted ? `${dasar} . ${TEKS_DETAIL.dibantu}` : dasar;
}

/** Id lagu untuk kunci rekor dan penyimpanan, sama dengan ChartMeta.songId. */
export function idLagu(song: SongRef): string {
  return song.source === 'spotify' ? `spotify:${song.track.id}` : `${song.source}:${song.id}`;
}

export type MasalahSimpanan =
  | { jenis: 'rusak' }
  | { jenis: 'lokal-hilang'; judul: string }
  | { jenis: 'bawaan-hilang' }
  | { jenis: 'spotify-putus' }
  | { jenis: 'spotify-tanpa-persiapan' };

export interface KonteksSimpanan {
  bawaanIds: ReadonlySet<string>;
  lokal: ReadonlyMap<string, { title: string }>;
  spotifyTersambung: boolean;
  /** Id lagu Spotify yang sudah punya persiapan ketukan. */
  spotifyDenganPersiapan: ReadonlySet<string>;
}

/** Bentuk minimum yang dibutuhkan agar snapshot bisa dipulihkan tanpa melempar galat. */
export function simpananUtuh(data: SavedGame): boolean {
  // Data dari IndexedDB bisa rusak walau tipenya benar, jadi bentuknya diperiksa ulang.
  const snap = data.snapshot as SavedGame['snapshot'] | undefined;
  return (
    data.song !== undefined &&
    snap !== undefined &&
    snap !== null &&
    snap.version === 1 &&
    Array.isArray(snap.noteStatuses) &&
    typeof snap.t === 'number' &&
    Number.isFinite(snap.t) &&
    typeof data.title === 'string'
  );
}

/** Memeriksa sumber lagu sebelum Muat: bawaan selalu ada, lokal harus tersimpan, Spotify harus siap. */
export function periksaSimpanan(data: SavedGame, konteks: KonteksSimpanan): MasalahSimpanan | null {
  if (!simpananUtuh(data)) return { jenis: 'rusak' };
  const song = data.song;
  if (song.source === 'bawaan') {
    return konteks.bawaanIds.has(song.id) ? null : { jenis: 'bawaan-hilang' };
  }
  if (song.source === 'lokal') {
    return konteks.lokal.has(song.id) ? null : { jenis: 'lokal-hilang', judul: data.title };
  }
  if (!konteks.spotifyTersambung) return { jenis: 'spotify-putus' };
  return konteks.spotifyDenganPersiapan.has(song.track.id)
    ? null
    : { jenis: 'spotify-tanpa-persiapan' };
}
