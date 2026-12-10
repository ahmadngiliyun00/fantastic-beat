// Teks layar Peringatan, Judul, Persiapan, Permainan, Jeda, Gagal, dan Hasil.
// Sumber: docs/03-LAYAR-DAN-ALUR.md bagian 1, 2, 7, 8, dan 9.

export const TEKS_PERINGATAN = {
  judul: 'Peringatan kesehatan: kilatan cahaya',
  paragraf1:
    'Game ini memakai kilatan cahaya, terutama di panggung Badai Listrik. Sebagian kecil orang bisa mengalami kejang atau migrain karena kilatan seperti ini, termasuk orang yang belum pernah punya riwayat epilepsi.',
  paragraf2:
    'Kalau kamu peka terhadap kilatan, matikan efek kilat sekarang. Kamu bisa mengubahnya kapan saja di Pengaturan > Grafis. Berhenti bermain bila kamu merasa pusing, penglihatanmu terganggu, atau ada otot yang berkedut.',
  kurangiGerakan: 'Kurangi gerakan',
  matikanKilat: 'Matikan efek kilat dan lanjut',
  lanjutKilat: 'Lanjut dengan efek kilat',
  galatSimpan:
    'Pilihanmu belum tersimpan, jadi layar ini muncul lagi saat aplikasi dibuka berikutnya.',
} as const;

export const TEKS_JUDUL = {
  wordmark: 'Fantastic Beat',
  petunjukSentuh: 'Ketuk untuk mulai',
  petunjukDesktop: 'Klik atau tekan Enter untuk mulai',
  namaAksesibelMulai: 'Mulai',
  logoAlt: 'Logo Fantastic Beat: kristal nada dengan retakan kilat',
  galatWebgl:
    'Perangkat ini tidak bisa menampilkan grafis 3D game ini. Coba buka di browser lain atau perangkat lain.',
  galatAudio: 'Suara belum menyala. Ketuk layar sekali untuk menyalakannya.',
} as const;

export const TEKS_PERSIAPAN = {
  judul: (judul: string) => `Menyiapkan ${judul}`,
  tahapAktif: 'Sedang berjalan',
  tahapSelesai: 'Selesai',
  tahapBelum: 'Belum',
  tahapGagal: 'Gagal',
  batal: 'Batal',
  cobaLagi: 'Coba lagi',
  keteranganAnalisis: 'Analisis berjalan di perangkatmu. Lagu yang panjang butuh waktu lebih lama.',
  progresAria: (tahap: string) => `Progres ${tahap}`,
  lagu: {
    membuatAudio: 'Membuat audio',
    menyusunNada: 'Menyusun nada',
    siap: 'Siap',
    memuatAudio: 'Memuat audio',
    membacaBerkas: 'Membaca berkas',
    menghitungSpektrum: 'Menghitung spektrum',
    mencariAwalBunyi: 'Mencari awal bunyi',
    menghitungTempo: 'Menghitung tempo',
    melacakKetukan: 'Melacak ketukan',
    membacaBass: 'Membaca nada bass',
    membagiBagian: 'Membagi bagian lagu',
    menyimpan: 'Menyimpan',
    menyambungkanPemutar: 'Menyambungkan pemutar',
    memulaiPemutaran: 'Memulai pemutaran',
  },
  galatPersiapanKetukanBelumAda:
    'Persiapan ketukan lagu ini belum ada. Buka Detail lagu, lalu pilih Siapkan ketukan.',
  galatSpotifyTerputus: 'Spotify belum tersambung. Sambungkan Spotify dulu, lalu coba lagi.',
  galatLaguLokalHilang: (judul: string) =>
    `Lagu ${judul} sudah tidak ada di perangkat ini. Tambahkan berkasnya lagi dari tab Lokal.`,
  galatAudioHilang:
    'Audio lagu ini tidak ditemukan di perangkat. Tambahkan berkasnya lagi dari tab Lokal.',
  galatPanggungTidakAda: 'Panggung 3D tidak bisa dibuka di perangkat ini.',
} as const;

export const TEKS_HUD = {
  jeda: 'Jeda',
  statusAria: 'Status permainan',
  pengaliEnergiAria: 'Pengali dan energi',
  skor: 'Skor',
  akurasi: 'Akurasi',
  combo: 'Combo',
  energi: 'Energi',
  daya: 'Daya',
  dayaRendah: 'Daya rendah',
  dayaAria: (sel: number) => `Daya Panggung ${sel} dari 10`,
  progresLagu: 'Progres lagu',
  skillSiap: 'Skill siap',
  skillAria: (nama: string) => `Pakai skill ${nama}`,
  skillAktif: (nama: string, detik: number) => `${nama} . ${detik} s`,
  perisai: (sisa: number) => `Perisai ${sisa}`,
  pengali: (nilai: number) => `x${nilai}`,
  cepat: 'Cepat',
  lambat: 'Lambat',
  checkpoint: 'Checkpoint',
  siap: 'Siap?',
  sinkron: 'Menyamakan waktu dengan Spotify',
  hitungMundurAria: (angka: number) => `Lanjut dalam ${angka}`,
  fps: (nilai: number) => `${nilai} FPS`,
  autoplayDiblokir: 'Ketuk untuk memutar',
  semangat: {
    10: 'Lanjutkan!',
    25: 'Mantap!',
    50: 'Luar biasa!',
    seratus: 'Fantastis!',
  },
  comboPutus: 'Ayo, bangkit lagi',
  atribusiAria: (judul: string, artis: string) => `${judul} oleh ${artis}, diputar oleh Spotify`,
  bukaSpotify: 'Buka Spotify',
  logoSpotifyAlt: 'Spotify',
} as const;

export const TEKS_JEDA = {
  judul: 'Jeda',
  lanjutkan: 'Lanjutkan',
  ulangCheckpoint: 'Ulang dari checkpoint',
  ulangAwal: 'Ulang dari awal',
  simpan: 'Simpan permainan',
  muat: 'Muat permainan',
  pengaturanCepat: 'Pengaturan cepat',
  keluar: 'Keluar ke pustaka',
  kembaliKeJeda: 'Kembali ke menu jeda',
  posisi: (sekarang: string, total: string) => `${sekarang}/${total}`,
  ringkasan: (judul: string, tingkat: string, lajur: number) =>
    `${judul} . ${tingkat} . ${lajur} lajur`,
  spotifyBerhenti: 'Lagu di Spotify berhenti. Tekan Lanjutkan untuk memutar lagi.',
  latihan: 'Latihan: hasilnya tidak masuk rekor.',
  pengaturan: {
    judul: 'Pengaturan cepat',
    volumeMusik: 'Volume musik',
    volumeEfek: 'Volume efek',
    offsetAudio: 'Offset audio',
    kecepatanNada: 'Kecepatan nada',
    volumeSpotify: 'Volume lagu Spotify diatur di aplikasi Spotify',
    persen: (nilai: number) => `${nilai}%`,
    offset: (nilai: number) => `${nilai > 0 ? '+' : ''}${nilai} ms`,
  },
  simpanDialog: {
    judul: 'Simpan permainan',
    memuat: 'Memuat simpanan',
    slot: (n: number) => `Slot ${n}`,
    kosong: 'Kosong',
    tersimpan: (n: number) => `Tersimpan di slot ${n}.`,
    timpaJudul: (n: number) => `Timpa simpanan di slot ${n}?`,
    timpaIsi: (judul: string) => `Simpanan ${judul} yang lama hilang.`,
    timpa: 'Timpa',
    isiSlot: (judul: string, tingkat: string, waktu: string, disimpan: string) =>
      `${judul} . ${tingkat} . ${waktu} . ${disimpan}`,
  },
  keluarDialog: {
    judul: 'Keluar dari lagu ini?',
    isi: 'Progres sejak checkpoint terakhir hilang. Checkpoint otomatis tetap bisa dimuat dari Muat permainan.',
    keluar: 'Keluar',
  },
} as const;

export const TEKS_GAGAL = {
  judul: 'Panggung padam',
  isi: (di: string, dari: string) => `Daya Panggung habis di ${di} dari ${dari}.`,
  lanjut: 'Lanjut dari checkpoint',
  ulang: 'Ulang dari awal',
  lihatHasil: 'Lihat hasil',
} as const;

export const TEKS_HASIL = {
  baris: (judul: string, tingkat: string, lajur: number) =>
    `${judul} . ${tingkat} . ${lajur} lajur`,
  rekorBaru: 'Rekor baru',
  skor: 'Skor',
  akurasi: (persen: string) => `Akurasi ${persen}`,
  comboMaks: (n: string) => `Combo maks ${n}`,
  fullCombo: 'Full Combo',
  semuaSempurna: 'Semua Sempurna',
  loadout: (karakter: string, gitar: string, toleransi: string) =>
    `${karakter} . ${gitar} . Toleransi ${toleransi}`,
  dibantu: 'Dibantu: permainan ini memakai muat atau checkpoint.',
  rekorTidakTersimpan: (pesan: string) => `Rekor tidak tersimpan. ${pesan}`,
  mainLagi: 'Main lagi',
  kePustaka: 'Ke pustaka',
  menyiapkan: 'Menyiapkan lagu',
  galatUlang: 'Lagu ini belum siap dimainkan ulang.',
  tidakAda: 'Belum ada hasil untuk ditampilkan. Mainkan satu lagu dulu.',
  keMenu: 'Ke menu utama',
  latihanSelesai: 'Latihan selesai. Hasil latihan tidak masuk rekor.',
} as const;
