// Format angka dan waktu Indonesia (DESIGN.md, Tipografi dan Suara teks).

const angka = new Intl.NumberFormat('id-ID');
const persen1 = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** 12480 menjadi "12.480". */
export function formatAngka(nilai: number): string {
  return angka.format(Math.round(Number.isFinite(nilai) ? nilai : 0));
}

/** 0,972 menjadi "97,2%". Masukan 0 sampai 1. */
export function formatPersen(nilai: number): string {
  const aman = Number.isFinite(nilai) ? Math.min(1, Math.max(0, nilai)) : 0;
  return `${persen1.format(aman * 100)}%`;
}

/** Detik menjadi "m.ss", contoh 112 menjadi "1.52". */
export function formatDurasi(detik: number): string {
  const total = Math.max(0, Math.floor(Number.isFinite(detik) ? detik : 0));
  const menit = Math.floor(total / 60);
  const sisa = total % 60;
  return `${menit}.${String(sisa).padStart(2, '0')}`;
}

/** Selisih waktu simpan menjadi "baru saja", "5 menit lalu", "2 jam lalu", atau "3 hari lalu". */
export function formatWaktuLalu(waktuMs: number, sekarangMs: number): string {
  const selisihDetik = Math.max(0, Math.round((sekarangMs - waktuMs) / 1000));
  if (selisihDetik < 60) return 'baru saja';
  const menit = Math.floor(selisihDetik / 60);
  if (menit < 60) return `${menit} menit lalu`;
  const jam = Math.floor(menit / 60);
  if (jam < 24) return `${jam} jam lalu`;
  return `${Math.floor(jam / 24)} hari lalu`;
}

/** Offset bertanda untuk tampilan, contoh "+12 ms". */
export function formatOffset(ms: number): string {
  const bulat = Math.round(ms);
  return `${bulat > 0 ? '+' : ''}${bulat} ms`;
}
