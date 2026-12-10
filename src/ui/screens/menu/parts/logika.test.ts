import { describe, expect, it } from 'vitest';
import type { SavedGame, ScoreRecord } from '../../../../core/types';
import {
  formatBpm,
  formatUkuran,
  idLagu,
  judulDariBerkas,
  namaBerkasPaket,
  periksaSimpanan,
  simpananUtuh,
  teksRekor,
  validasiArtis,
  validasiJudulLagu,
  validasiNama,
  type KonteksSimpanan,
} from './logika';

describe('validasiNama', () => {
  it('membuang spasi di ujung dan menerima satu sampai 20 karakter', () => {
    expect(validasiNama('  Budi  ')).toEqual({ nilai: 'Budi', galat: null });
    expect(validasiNama('a').galat).toBeNull();
    expect(validasiNama('a'.repeat(20)).galat).toBeNull();
  });

  it('menolak nama kosong atau hanya spasi', () => {
    expect(validasiNama('').galat).toBe('Isi nama dulu, minimal satu huruf.');
    expect(validasiNama('   ').galat).toBe('Isi nama dulu, minimal satu huruf.');
  });

  it('menolak 21 karakter dan menghitung per huruf, bukan per byte', () => {
    expect(validasiNama('a'.repeat(21)).galat).toBe('Nama paling panjang 20 karakter.');
    // 20 emoji adalah 40 unit UTF-16 tetapi hanya 20 karakter.
    expect(validasiNama('🎸'.repeat(20)).galat).toBeNull();
  });
});

describe('validasi isian lagu lokal', () => {
  it('judul wajib 1 sampai 80 karakter', () => {
    expect(validasiJudulLagu('  ').galat).not.toBeNull();
    expect(validasiJudulLagu('x'.repeat(81)).galat).toBe('Judul paling panjang 80 karakter.');
    expect(validasiJudulLagu(' Lagu ').nilai).toBe('Lagu');
  });

  it('artis kosong disimpan sebagai Tidak diketahui', () => {
    expect(validasiArtis('   ')).toEqual({ nilai: 'Tidak diketahui', galat: null });
    expect(validasiArtis('Rina').nilai).toBe('Rina');
    expect(validasiArtis('x'.repeat(81)).galat).not.toBeNull();
  });

  it('judul awal dari nama berkas membuang ekstensi terakhir saja', () => {
    expect(judulDariBerkas('lagu saya.final.mp3')).toBe('lagu saya.final');
    expect(judulDariBerkas('lagu_baru.wav')).toBe('lagu baru');
    expect(judulDariBerkas('tanpa-ekstensi')).toBe('tanpa-ekstensi');
    expect(judulDariBerkas('.tersembunyi')).toBe('.tersembunyi');
  });
});

describe('formatUkuran', () => {
  it('memakai format angka Indonesia dan satuan yang sesuai', () => {
    expect(formatUkuran(512)).toBe('512 B');
    expect(formatUkuran(1536)).toBe('1,5 KB');
    expect(formatUkuran(3 * 1024 * 1024)).toBe('3,0 MB');
  });

  it('nilai tidak masuk akal menjadi 0 B', () => {
    expect(formatUkuran(-1)).toBe('0 B');
    expect(formatUkuran(Number.NaN)).toBe('0 B');
  });
});

describe('formatBpm', () => {
  it('satu desimal dengan koma', () => {
    expect(formatBpm(118.24)).toBe('118,2');
    expect(formatBpm(92)).toBe('92,0');
    expect(formatBpm(Number.NaN)).toBe('0,0');
  });
});

describe('namaBerkasPaket', () => {
  it('membuang karakter yang tidak aman untuk nama berkas', () => {
    expect(namaBerkasPaket('A/B: "Lagu"?')).toBe('A B Lagu.fbpack.json');
  });

  it('judul kosong memakai nama cadangan', () => {
    expect(namaBerkasPaket('///')).toBe('lagu.fbpack.json');
  });
});

describe('teksRekor dan idLagu', () => {
  const rekor: ScoreRecord = {
    songId: 'bawaan:orbit-neon',
    difficulty: 'sedang',
    laneCount: 4,
    title: 'Orbit Neon',
    score: 182340,
    accuracy: 0.931,
    maxCombo: 100,
    grade: 'A',
    fullCombo: false,
    allPerfect: false,
    counts: { sempurna: 1, bagus: 1, oke: 1, meleset: 1 },
    loadout: { characterId: 'nara', guitarId: 'komet' },
    assisted: false,
    playedAt: 0,
  };

  it('menulis peringkat, skor, dan akurasi dengan format Indonesia', () => {
    expect(teksRekor(rekor)).toBe('A . 182.340 . 93,1%');
  });

  it('menandai rekor yang dibantu', () => {
    expect(teksRekor({ ...rekor, assisted: true })).toBe('A . 182.340 . 93,1% . dibantu');
  });

  it('id lagu sama dengan ChartMeta.songId', () => {
    expect(idLagu({ source: 'bawaan', id: 'orbit-neon' })).toBe('bawaan:orbit-neon');
    expect(idLagu({ source: 'lokal', id: 'abc' })).toBe('lokal:abc');
  });
});

describe('periksaSimpanan', () => {
  const dasar: SavedGame = {
    song: { source: 'bawaan', id: 'orbit-neon' },
    title: 'Orbit Neon',
    difficulty: 'sedang',
    laneCount: 4,
    loadout: { characterId: 'nara', guitarId: 'komet' },
    snapshot: {
      version: 1,
      t: 12,
      state: {} as SavedGame['snapshot']['state'],
      noteStatuses: ['menunggu'],
      assisted: false,
    },
    savedAt: 0,
  };
  const konteks: KonteksSimpanan = {
    bawaanIds: new Set(['orbit-neon']),
    lokal: new Map([['ada', { title: 'Ada' }]]),
    spotifyTersambung: true,
    spotifyDenganPersiapan: new Set(['t1']),
  };

  it('lagu bawaan yang dikenal bisa dimuat', () => {
    expect(periksaSimpanan(dasar, konteks)).toBeNull();
  });

  it('lagu bawaan yang tidak dikenal lagi ditolak', () => {
    const lain = { ...dasar, song: { source: 'bawaan', id: 'hilang' } } as SavedGame;
    expect(periksaSimpanan(lain, konteks)).toEqual({ jenis: 'bawaan-hilang' });
  });

  it('lagu lokal harus masih tersimpan', () => {
    const ada = { ...dasar, song: { source: 'lokal', id: 'ada' } } as SavedGame;
    const hilang = { ...dasar, song: { source: 'lokal', id: 'x' }, title: 'Judul X' } as SavedGame;
    expect(periksaSimpanan(ada, konteks)).toBeNull();
    expect(periksaSimpanan(hilang, konteks)).toEqual({ jenis: 'lokal-hilang', judul: 'Judul X' });
  });

  it('lagu Spotify butuh sambungan dan persiapan ketukan', () => {
    const track = { id: 't1' } as never;
    const data = { ...dasar, song: { source: 'spotify', track } } as SavedGame;
    expect(periksaSimpanan(data, konteks)).toBeNull();
    expect(periksaSimpanan(data, { ...konteks, spotifyTersambung: false })).toEqual({
      jenis: 'spotify-putus',
    });
    expect(periksaSimpanan(data, { ...konteks, spotifyDenganPersiapan: new Set() })).toEqual({
      jenis: 'spotify-tanpa-persiapan',
    });
  });

  it('snapshot yang bentuknya salah dianggap rusak', () => {
    const rusak = { ...dasar, snapshot: { version: 2 } } as unknown as SavedGame;
    const tanpaSnapshot = { ...dasar, snapshot: undefined } as unknown as SavedGame;
    expect(simpananUtuh(rusak)).toBe(false);
    expect(periksaSimpanan(rusak, konteks)).toEqual({ jenis: 'rusak' });
    expect(periksaSimpanan(tanpaSnapshot, konteks)).toEqual({ jenis: 'rusak' });
  });
});
