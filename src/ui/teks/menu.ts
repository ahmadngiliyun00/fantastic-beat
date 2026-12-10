import { version } from '../../../package.json';
// Teks layar Profil baru, Menu utama, Pustaka, Detail lagu, Karakter dan Gitar, Muat permainan,
// dan Tentang. Sumber: docs/03-LAYAR-DAN-ALUR.md bagian 3, 4, 5, 6, 10, 14, dan 15.

export const TEKS_PROFIL = {
  judulNama: 'Siapa namamu?',
  labelNama: 'Nama pemain',
  keterangan: 'Nama ini tampil di menu dan hasil permainan. Kamu bisa mengubahnya di Pengaturan.',
  galatKosong: 'Isi nama dulu, minimal satu huruf.',
  galatPanjang: 'Nama paling panjang 20 karakter.',
  simpan: 'Simpan nama',
  menyimpan: 'Menyimpan nama',
  judulTawaran: (nama: string) => `Halo, ${nama}.`,
  isiTawaran:
    'Mau belajar cara main dulu? Tutorial memakai lagu Langkah Pertama dan kamu tidak bisa gagal di sana.',
  mulaiTutorial: 'Mulai tutorial',
  lewati: 'Lewati, ke menu',
} as const;

export const TEKS_MENU_UTAMA = {
  sapaan: (nama: string) => `Halo, ${nama}`,
  main: 'Main',
  lanjutkan: 'Lanjutkan permainan tersimpan',
  loadout: 'Karakter dan Gitar',
  tutorial: 'Tutorial',
  pengaturan: 'Pengaturan',
  tentang: 'Tentang',
  ringkasanLoadout: (karakter: string, gitar: string) => `${karakter} . ${gitar}`,
  logoAlt: 'Logo Fantastic Beat: kristal nada dengan retakan kilat',
  daftarAria: 'Menu utama',
} as const;

export const TEKS_PUSTAKA = {
  tabAria: 'Sumber lagu',
  tabBawaan: 'Bawaan',
  tabLokal: 'Lokal',
  tabSpotify: 'Spotify',
  tabYoutube: 'YouTube Music',
  kembaliKe: 'Menu',
  tutorial: 'Tutorial',
  meta: (bpm: number, durasi: string) => `${bpm} BPM . ${durasi}`,
  metaLokal: (artis: string, durasi: string) => `${artis} . ${durasi}`,
  belumDimainkan: 'Belum dimainkan',
  peringkatAria: (peringkat: string) => `Peringkat terbaik ${peringkat}`,
  barisBawaanAria: 'Lagu bawaan',
  barisLokalAria: 'Lagu lokal',
} as const;

export const TEKS_LOKAL = {
  tambah: 'Tambah lagu',
  memuat: 'Memuat lagu lokal',
  kosong:
    'Belum ada lagu lokal. Pilih berkas MP3, M4A, atau WAV dari perangkatmu. Nada dibuat otomatis dari analisis lagu.',
  hapusAria: (judul: string) => `Hapus ${judul}`,
  hapusJudul: (judul: string) => `Hapus ${judul}?`,
  hapusIsi: 'Audio, analisis, dan rekor lagu ini dihapus dari perangkat ini.',
  hapus: 'Hapus',
  terhapus: (judul: string) => `${judul} dihapus.`,
  tidakDikenal: 'Tidak diketahui',
  galatPilihBerkas: 'Pemilih berkas tidak bisa dibuka. Coba lagi.',
  dialog: {
    judul: 'Info lagu',
    labelJudul: 'Judul lagu',
    labelArtis: 'Artis',
    keteranganArtis: 'Kalau dikosongkan, disimpan sebagai "Tidak diketahui".',
    berkas: (nama: string, ukuran: string, durasi: string) =>
      `Berkas: ${nama} . ${ukuran} . ${durasi}`,
    berkasMembaca: (nama: string, ukuran: string) => `Berkas: ${nama} . ${ukuran} . membaca durasi`,
    membaca: 'Membaca berkas',
    analisis: 'Analisis lagu',
    menyimpan: 'Menyimpan lagu',
    batal: 'Batal',
    galatKosong: 'Isi judul lagu dulu, minimal satu huruf.',
    galatPanjang: 'Judul paling panjang 80 karakter.',
    galatArtisPanjang: 'Nama artis paling panjang 80 karakter.',
    galatFormat: 'Berkas ini tidak bisa dibaca. Coba MP3, M4A, atau WAV.',
  },
} as const;

export const TEKS_SPOTIFY_TAB = {
  belumDiatur:
    'Spotify belum diatur di aplikasi ini. Pemilik aplikasi perlu membuat aplikasi di Spotify Developer Dashboard dan mengisi Client ID. Langkahnya ada di panduan instal.',
  bukaPengaturan: 'Buka Pengaturan > Akun dan Koneksi',
  belumTersambung: 'Sambungkan akun Spotify-mu dulu untuk memilih lagu dari sana.',
  sambungkan: 'Sambungkan Spotify',
  sambungkanLagi: 'Sambungkan lagi',
  akunAria: 'Akun Spotify',
  kelolaKoneksi: 'Kelola koneksi',
  subTabAria: 'Isi Spotify',
  subLagu: 'Lagu disukai',
  subPlaylist: 'Playlist',
  subCari: 'Cari',
  labelCari: 'Cari lagu di Spotify',
  siap: 'Siap',
  tidakBisaDiputar: 'Tidak bisa diputar',
  muatLagi: 'Muat lagi',
  memuatHalaman: 'Memuat lagu berikutnya',
  kembaliPlaylist: 'Playlist',
  trackPlaylist: (jumlah: number) => `${jumlah} lagu`,
  kosongLagu: 'Belum ada lagu yang kamu sukai di Spotify. Coba tab Playlist atau Cari.',
  kosongPlaylist: 'Belum ada playlist di akun Spotify-mu.',
  kosongPlaylistIsi: 'Playlist ini belum berisi lagu.',
  kosongCari: (kata: string) => `Tidak ada lagu yang cocok dengan "${kata}".`,
  petunjukCari: 'Ketik judul lagu atau nama artis. Hasil muncul setelah kamu berhenti mengetik.',
  memuatLagu: 'Memuat lagu disukai',
  memuatPlaylist: 'Memuat playlist',
  memuatIsiPlaylist: 'Memuat lagu playlist',
  mencari: 'Mencari',
  artisDurasi: (artis: string, durasi: string) => `${artis} . ${durasi}`,
  logoAlt: 'Spotify',
} as const;

export const TEKS_YOUTUBE = {
  segeraHadir: 'Segera hadir',
} as const;

export const TEKS_DETAIL = {
  kembaliKe: 'Pustaka',
  meta: (artis: string, bpm: number, durasi: string, panggung: string) =>
    `${artis} . ${bpm} BPM . ${durasi} . Panggung ${panggung}`,
  metaLokal: (artis: string, durasi: string) => `${artis} . ${durasi}`,
  panggung: {
    'orbit-neon': 'Orbit Neon',
    'planet-xylo': 'Planet Xylo',
    'badai-listrik': 'Badai Listrik',
  },
  labelTingkat: 'Tingkat',
  tingkatAria: 'Tingkat',
  kesulitan: (n: number) => `Kesulitan ${n} dari 10`,
  labelLajur: 'Lajur',
  lajurAria: 'Jumlah lajur',
  lajur: (n: number) => `${n} lajur`,
  labelLoadout: 'Loadout',
  ubah: 'Ubah',
  ubahAria: 'Ubah karakter dan gitar',
  labelRekor: 'Rekor',
  rekor: (peringkat: string, skor: string, akurasi: string) =>
    `${peringkat} . ${skor} . ${akurasi}`,
  dibantu: 'dibantu',
  rekorKosong: 'Belum ada rekor untuk tingkat ini.',
  rekorGalat: 'Rekor tidak bisa dibaca.',
  rekorMemuat: 'Membaca rekor',
  main: 'Main',
  latihan: 'Latihan',
  ekspor: 'Ekspor paket chart',
  mengekspor: 'Menyiapkan paket',
  eksporSiap: 'Paket chart siap dibagikan.',
  eksporBelumAnalisis:
    'Lagu ini belum dianalisis, jadi belum ada paket untuk diekspor. Mainkan sekali dulu.',
  memuatLagu: 'Memuat data lagu',
  laguHilang: 'Lagu ini sudah tidak ada di perangkat ini. Tambahkan lagi dari tab Lokal.',
  audioHilang:
    'Audio lagu ini tidak ditemukan di perangkat. Tambahkan berkasnya lagi dari tab Lokal.',
  keTabLokal: 'Ke tab Lokal',
  tanpaLagu: 'Belum ada lagu yang dipilih. Pilih satu dari pustaka.',
  kePustaka: 'Ke pustaka',
  latihanDialog: {
    judul: 'Latihan',
    labelBagian: 'Mulai dari bagian',
    bagian: (n: number, waktu: string) => `Bagian ${n} . ${waktu}`,
    labelKecepatan: 'Kecepatan',
    kecepatanAria: 'Kecepatan latihan',
    mulai: 'Mulai latihan',
    batal: 'Batal',
    keterangan: 'Hasil latihan tidak masuk rekor.',
    memuat: 'Membaca bagian lagu',
    belumAnalisis:
      'Lagu ini belum dianalisis, jadi bagiannya belum diketahui. Mainkan sekali dulu, lalu coba lagi.',
    galat: 'Bagian lagu tidak bisa dibaca. Coba lagi.',
  },
  spotify: {
    persiapanBelum: 'Persiapan ketukan: belum ada',
    persiapanSiap: (bpm: string, asal: string) =>
      `Persiapan ketukan: siap, ${bpm} BPM dari ${asal}`,
    asal: {
      ketuk: 'ketukanmu',
      manual: 'BPM yang kamu isi',
      'pasangan-lokal': 'berkas lokal yang dipasangkan',
      impor: 'paket chart',
      'layanan-tempo': 'layanan tempo',
    },
    siapkan: 'Siapkan ketukan',
    ulangi: 'Ulangi persiapan',
    labelPemutar: 'Pemutar',
    browserIni: 'Browser ini',
    perangkat: (nama: string) => `Perangkat Spotify: ${nama}`,
    belumPilih: 'Belum ada perangkat dipilih',
    pilihPerangkat: 'Pilih perangkat',
    catatan:
      'Lagu Spotify memakai toleransi Santai dan tanpa efek suara, karena waktunya diperkirakan dari pemutar Spotify.',
    bukaSpotify: 'Buka Spotify',
    bukaSpotifyAria: (judul: string) => `Buka ${judul} di Spotify`,
    belumTersambung: 'Spotify belum tersambung. Sambungkan dulu untuk memainkan lagu ini.',
    sambungkan: 'Sambungkan Spotify',
    persiapanGalat: 'Persiapan ketukan tidak bisa dibaca. Coba lagi.',
    memuatPersiapan: 'Membaca persiapan ketukan',
  },
} as const;

export const TEKS_PERANGKAT = {
  judul: 'Putar di mana?',
  browser: 'Browser ini',
  browserKet: 'Spotify diputar langsung di tab ini.',
  aktif: 'Aktif',
  tidakBisa: 'Tidak bisa dikendalikan',
  muatUlang: 'Muat ulang',
  bukaSpotify: 'Buka Spotify',
  pasangSpotify: 'Pasang Spotify',
  kosong:
    'Tidak ada perangkat Spotify yang aktif. Buka aplikasi Spotify, putar lagu apa saja sebentar, lalu ketuk Muat ulang.',
  memuat: 'Mencari perangkat Spotify',
  tutup: 'Tutup',
  daftarAria: 'Perangkat Spotify',
  jenis: (jenis: string) => jenis,
} as const;

export const TEKS_LOADOUT = {
  tabAria: 'Pilihan',
  tabKarakter: 'Karakter',
  tabGitar: 'Gitar',
  pilihKarakterAria: 'Pilih karakter',
  pilihGitarAria: 'Pilih gitar',
  kembaliKe: 'Menu',
  skillPasif: 'Skill pasif',
  skillAktif: 'Skill aktif (energi penuh)',
  statDaya: 'Daya',
  statPresisi: 'Presisi',
  statArus: 'Arus',
  keteranganDaya: 'Daya: bonus skor.',
  keteranganPresisi: 'Presisi: jendela waktu lebih lebar.',
  keteranganArus: 'Arus: energi terisi lebih cepat.',
  statAria: (nama: string, nilai: number) => `${nama} ${nilai} dari 5`,
  pakai: (nama: string) => `Pakai ${nama}`,
  sedangDipakai: 'Sedang dipakai',
  tersimpan: (nama: string) => `${nama} dipakai.`,
  pratinjauGagal: 'Pratinjau 3D tidak bisa ditampilkan.',
  pratinjauAria: 'Pratinjau karakter dan gitar',
} as const;

export const TEKS_MUAT = {
  kembaliKe: 'Menu',
  daftarAria: 'Simpanan permainan',
  memuat: 'Memuat simpanan',
  kosong: 'Belum ada permainan tersimpan. Simpan dari menu jeda saat bermain.',
  kePustaka: 'Pilih lagu',
  galatBaca: 'Simpanan tidak bisa dibaca dari perangkat ini. Coba lagi.',
  slot: { otomatis: 'Otomatis', 'slot-1': 'Slot 1', 'slot-2': 'Slot 2', 'slot-3': 'Slot 3' },
  slotKosong: 'Kosong',
  ringkasan: (judul: string, tingkat: string, lajur: number) =>
    `${judul} . ${tingkat} . ${lajur} lajur`,
  posisi: (sekarang: string, total: string | null, waktu: string) =>
    total ? `${sekarang} dari ${total} . ${waktu}` : `${sekarang} . ${waktu}`,
  muat: 'Muat',
  muatAria: (slot: string) => `Muat simpanan ${slot}`,
  hapus: 'Hapus',
  hapusAria: (slot: string) => `Hapus simpanan ${slot}`,
  hapusJudul: (slot: string) => `Hapus simpanan di ${slot}?`,
  hapusIsi: 'Simpanan ini tidak bisa dikembalikan.',
  terhapus: (slot: string) => `Simpanan di ${slot} dihapus.`,
  galatLokalHilang: (judul: string) =>
    `Lagu ${judul} sudah tidak ada di perangkat ini. Simpanan ini tidak bisa dimuat.`,
  galatSpotify: 'Simpanan ini memakai lagu Spotify. Sambungkan Spotify dulu.',
  galatSpotifyTanpaPersiapan:
    'Simpanan ini memakai lagu Spotify yang belum punya persiapan ketukan. Siapkan ketukannya dari Detail lagu dulu.',
  galatBawaanHilang: 'Lagu bawaan simpanan ini tidak dikenal lagi. Simpanan ini tidak bisa dimuat.',
  galatRusak: 'Simpanan ini rusak dan tidak bisa dimuat.',
  sambungkan: 'Sambungkan Spotify',
  detailLagu: 'Ke Detail lagu',
} as const;

export const TEKS_TENTANG = {
  kembaliKe: 'Menu',
  judul: `Fantastic Beat v${version} "Pratinjau Pertama"`,
  paragraf: 'Game ritme 3D buatan Ahmad untuk dimainkan bersama teman dekat. Kode berlisensi MIT.',
  laguBawaanJudul: 'Lagu bawaan',
  laguBawaan:
    'Lima lagu bawaan disusun dan disintesis oleh kode Fantastic Beat. Artis: Fantastic Beat.',
  hurufJudul: 'Huruf',
  huruf:
    'Chakra Petch oleh Cadson Demak dan Plus Jakarta Sans oleh Tokotype, keduanya berlisensi SIL Open Font License 1.1.',
  spotifyJudul: 'Spotify',
  spotify: 'Lagu Spotify diputar oleh Spotify. Fantastic Beat tidak terafiliasi dengan Spotify.',
  dataJudul: 'Data dan privasi',
  data: 'Semua data Fantastic Beat tersimpan di perangkat ini. Bila Spotify tersambung, token login Spotify dan persiapan ketukan per lagu juga disimpan di sini. Hapus lewat Putuskan sambungan di Pengaturan > Akun dan Koneksi, atau Hapus semua data di Pengaturan > Data.',
  pustakaJudul: 'Pustaka sumber terbuka',
  kodeSumber: 'Kode sumber di GitHub',
  kodeSumberUrl: 'https://github.com/ahmadngiliyun00/fantastic-beat',
  galatBuka: 'Tautan tidak bisa dibuka. Coba lagi.',
} as const;

/** Pustaka sumber terbuka yang dibundel di aplikasi, dengan lisensi dari package.json masing-masing. */
export const PUSTAKA_TERBUKA: ReadonlyArray<{ nama: string; lisensi: string }> = [
  { nama: 'Three.js', lisensi: 'MIT' },
  { nama: 'Preact', lisensi: 'MIT' },
  { nama: 'Preact Signals', lisensi: 'MIT' },
  { nama: 'idb', lisensi: 'ISC' },
  { nama: 'Capacitor', lisensi: 'MIT' },
  { nama: 'Capacitor Keep Awake', lisensi: 'MIT' },
  { nama: 'Chakra Petch (Fontsource)', lisensi: 'OFL-1.1' },
  { nama: 'Plus Jakarta Sans (Fontsource)', lisensi: 'OFL-1.1' },
];

/** Kumpulan lama yang dipakai bagian lain; hanya berisi ringkasan agar jalur impor tetap tunggal. */
export const TEKS_MENU = {
  profil: TEKS_PROFIL,
  utama: TEKS_MENU_UTAMA,
  pustaka: TEKS_PUSTAKA,
  lokal: TEKS_LOKAL,
  spotify: TEKS_SPOTIFY_TAB,
  detail: TEKS_DETAIL,
  perangkat: TEKS_PERANGKAT,
  loadout: TEKS_LOADOUT,
  muat: TEKS_MUAT,
  tentang: TEKS_TENTANG,
} as const;
