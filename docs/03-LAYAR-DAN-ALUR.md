# Layar dan alur

Dokumen ini merinci setiap layar Fantastic Beat v0.1: tujuannya, cara masuk dan keluar, tata letak di HP potret serta lanskap dan desktop, status kosong, memuat, dan galat, setiap kontrol beserta perilakunya, teks layar persis, dan navigasi keyboard serta gamepad. Bagian akhir merangkai layar-layar itu menjadi alur lengkap.

Arah visual (palet, huruf, motif, gerak, HUD) ada di [../DESIGN.md](../DESIGN.md). Aturan main (penilaian, skor, energi, skill) ada di [02-DESAIN-GAME.md](02-DESAIN-GAME.md). Nama tipe dan layanan yang disebut di sini mengikuti kontrak di [04-ARSITEKTUR.md](04-ARSITEKTUR.md) Lampiran A. Layar dibangun di T14, kecuali tutorial (T15).

Teks layar di dokumen ini adalah teks final v0.1. Kurung kurawal seperti `{judul}` adalah isian dari data, dan `{m.ss}` berarti menit dan detik seperti "1.52". Semua teks disimpan di `src/ui/teks.ts`. Teks di dalam sketsa tata letak hanya penanda posisi; bila berbeda dengan tabel teks, tabel yang berlaku.

## Aturan bersama

### Navigasi

- Setiap layar selain Peringatan fotosensitif, Judul, Profil baru, Permainan, dan Hasil punya tombol Kembali di kiri atas, berupa ikon chevron dengan label tujuan ("Menu", "Pustaka"). Label ditulis, bukan ikon saja.
- Escape di keyboard, tombol B di gamepad, dan gestur atau tombol kembali Android menjalankan aksi Kembali yang sama. Di layar Permainan, aksi itu membuka menu jeda.
- Dialog ditutup dengan Escape, tombol B, atau tombol Batal. Fokus kembali ke kontrol yang membuka dialog.
- Transisi antarlayar mengikuti [../DESIGN.md](../DESIGN.md) bagian Gerak.
- Semua layar berjalan di potret dan lanskap. Tata letak dipilih dari rasio layar, bukan dari jenis perangkat: potret bila tinggi lebih besar dari lebar, lanskap bila sebaliknya. Desktop memakai tata letak lanskap.
- Fitur yang belum ada (YouTube Music, login Google dan GitHub) tampil dengan label "Segera hadir", tidak bisa difokus, memakai `aria-disabled="true"` dan kursor `not-allowed`, dan tidak melakukan apa pun saat diketuk.

### Keyboard dan gamepad di menu

| Aksi | Keyboard | Gamepad (pemetaan standar) | Sentuh |
| --- | --- | --- | --- |
| Pindah fokus | Tab, Shift+Tab, tombol panah | D-pad atau stik kiri | tidak ada |
| Pilih atau tekan | Enter, Spasi | A | ketuk |
| Kembali | Escape | B | tombol Kembali, gestur kembali Android |
| Ganti tab | panah kiri dan kanan saat fokus di deretan tab | LB dan RB | ketuk tab |
| Ubah slider | panah kiri dan kanan (langkah kecil), Page Up dan Page Down (langkah besar) | D-pad kiri dan kanan | geser |

Cincin fokus Toska 3px selalu terlihat saat navigasi memakai keyboard atau gamepad. Urutan fokus mengikuti urutan baca: atas ke bawah, kiri ke kanan.

### Kontrol saat bermain

| Aksi | Keyboard (default) | Gamepad (default) | Sentuh |
| --- | --- | --- | --- |
| Lajur, mode 4 | D, F, J, K | LT, LB, RB, RT | zona lajur di bawah gerbang |
| Lajur, mode 5 | D, F, Spasi, J, K | LT, LB, A, RB, RT | zona lajur di bawah gerbang |
| Skill | Enter, Shift kanan | Y | bola energi |
| Jeda | Escape, P | Start | tombol jeda |

Default gamepad mengikuti `DEFAULT_SETTINGS` di kontrak. Semua tombol bisa diatur ulang di Pengaturan > Kontrol.

### Pesan galat

Galat untuk pemain datang sebagai `AppError` dengan kode tetap. Tabel ini satu-satunya sumber teks galat pemain. [05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md) bagian 2.22 dan 5.4 hanya mencatat kode dan penyebabnya.

| Kode | Teks |
| --- | --- |
| `spotify-belum-diatur` | Spotify belum diatur di aplikasi ini. Isi Client ID di Pengaturan > Akun dan Koneksi. |
| `spotify-login` | Login Spotify tidak selesai. Coba sambungkan lagi. |
| `spotify-login`, varian akun belum terdaftar (403 "the user may not be registered") | Akun Spotify ini belum terdaftar di aplikasi. Minta pemilik aplikasi menambahkan email Spotify-mu di dashboard developer. |
| `spotify-premium` | Spotify menolak memutar lagu dari akun ini. Memutar lagu Spotify di game ini butuh akun Premium. Lagu bawaan dan lagu dari perangkatmu tetap bisa dimainkan. |
| `spotify-tanpa-perangkat` | Tidak ada perangkat Spotify yang aktif. Buka aplikasi Spotify, putar lagu apa saja sebentar, lalu muat ulang daftar perangkat. |
| `spotify-batas-permintaan` | Spotify sedang membatasi permintaan. Tunggu {detik} detik, lalu coba lagi. |
| `spotify-batas-permintaan`, varian kuota habis (`QUOTA_EXCEEDED`) | Kuota Spotify untuk aplikasi ini habis untuk sementara. Coba lagi nanti. Lagu bawaan dan lagu dari perangkatmu tetap bisa dimainkan. |
| `spotify-jaringan` | Spotify tidak bisa dihubungi. Periksa koneksi internetmu, lalu coba lagi. |
| `spotify-lagu-tidak-tersedia` | Lagu ini tidak bisa diputar dari akunmu. Pilih lagu lain. |
| `audio-terkunci` | Suara belum menyala. Ketuk layar sekali untuk menyalakannya. |
| `audio-format` | Berkas ini tidak bisa dibaca. Coba MP3, M4A, atau WAV. |
| `analisis-gagal` | Analisis berhenti di tahap {tahap}. Coba lagi, atau pilih berkas lain. |
| `penyimpanan-penuh` | Ruang penyimpanan di perangkat ini penuh. Hapus lagu lokal yang tidak kamu mainkan di tab Lokal. |
| `tidak-dikenal` | Ada yang tidak beres. Coba lagi. Kalau terulang, kabari pemilik aplikasi dan sebutkan langkah terakhirmu. |

Kontrak belum punya kode khusus untuk akun yang belum terdaftar; sampai ada, T12 memakai `spotify-login` dengan teks varian di atas. `{detik}` diisi dari header `Retry-After`. Penyebab teknis setiap kode ada di [05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md) bagian 2.22.

### Pola status

- Memuat: teks yang menyebut pekerjaannya ("Memuat playlist") dan indikator progres bila progresnya diketahui. Daftar yang memuat menampilkan 3 baris kerangka setinggi baris asli, tidak lebih.
- Kosong: satu kalimat alasan dan satu tombol aksi.
- Galat: teks dari tabel di atas, tombol "Coba lagi" bila mengulang masuk akal, dan isi lama tetap tampil bila ada.

## Peta layar

```text
                      [1 Peringatan fotosensitif]   (sekali)
                                  |
                              [2 Judul]
                                  |
                 profil belum ada |  profil ada
                    +-------------+-------------+
                    v                           |
          [3 Profil baru + tawaran tutorial]    |
               |               |                |
          [Tutorial]           +------------->  v
               |                          [4 Menu utama]
               +------------------------------> |
     +------------+-------------+------------+--+---------+-----------+
     v            v             v            v            v           v
 [5 Pustaka] [10 Karakter   [Tutorial]  [11 Pengaturan] [14 Muat]  [15 Tentang]
     |        dan Gitar]                  |       |        |
     v                                    v       v        |
 [6 Detail lagu] <--> [13 Spotify]   [12 Kalibrasi] [13 Spotify]
     |                                             |
     v                                             |
 [7 Persiapan lagu]                                |
     |                                             |
     v                                             |
 [8 Permainan + menu jeda] <-----------------------+
     |
     v
 [9 Hasil] --> Main lagi (ke 7 atau 8) atau Ke pustaka (ke 5)
```

## 1. Peringatan fotosensitif

| Hal | Isi |
| --- | --- |
| Tujuan | Memberi tahu risiko kilatan dan menawarkan mematikan Efek kilat sebelum apa pun bergerak. |
| Masuk | Otomatis saat aplikasi dibuka dan `profile.photosensitivityAcknowledged` belum `true` (atau profil belum ada). |
| Keluar | Salah satu tombol, lalu ke Judul. Pilihan disimpan, dan layar ini tidak muncul lagi. |

Layar ini statis: tanpa panggung 3D, tanpa animasi, latar Malam Orbit polos.

### Tata letak layar peringatan

```text
Potret                                Lanskap dan desktop
+------------------------------+      +--------------------------------------------+
|                              |      |                                            |
|  Peringatan kesehatan:       |      |   Peringatan kesehatan: kilatan cahaya     |
|  kilatan cahaya              |      |                                            |
|                              |      |   paragraf 1                               |
|  paragraf 1                  |      |   paragraf 2         (lebar teks maks      |
|  paragraf 2                  |      |                       640px, di tengah)    |
|                              |      |   [x] Kurangi gerakan                      |
|  [x] Kurangi gerakan         |      |                                            |
|                              |      |   [Matikan efek kilat dan lanjut]          |
|  [Matikan efek kilat         |      |   [Lanjut dengan efek kilat]               |
|   dan lanjut]                |      |                                            |
|  [Lanjut dengan efek kilat]  |      +--------------------------------------------+
+------------------------------+
```

### Kontrol layar peringatan

| Kontrol | Perilaku |
| --- | --- |
| Sakelar "Kurangi gerakan" | Awalnya menyala bila sistem meminta kurangi gerakan. Mengubah `graphics.reducedMotion` menjadi Ya atau Tidak. |
| Tombol "Matikan efek kilat dan lanjut" | Menyimpan `graphics.flashes = false`, menandai peringatan sudah dibaca, ke Judul. Fokus awal ada di tombol ini. |
| Tombol "Lanjut dengan efek kilat" | Menyimpan `graphics.flashes = true`, menandai peringatan sudah dibaca, ke Judul. |

### Teks di layar peringatan

| Elemen | Teks |
| --- | --- |
| Judul | Peringatan kesehatan: kilatan cahaya |
| Paragraf 1 | Game ini memakai kilatan cahaya, terutama di panggung Badai Listrik. Sebagian kecil orang bisa mengalami kejang atau migrain karena kilatan seperti ini, termasuk orang yang belum pernah punya riwayat epilepsi. |
| Paragraf 2 | Kalau kamu peka terhadap kilatan, matikan efek kilat sekarang. Kamu bisa mengubahnya kapan saja di Pengaturan > Grafis. Berhenti bermain bila kamu merasa pusing, penglihatanmu terganggu, atau ada otot yang berkedut. |
| Sakelar | Kurangi gerakan |
| Tombol 1 | Matikan efek kilat dan lanjut |
| Tombol 2 | Lanjut dengan efek kilat |

Status kosong, memuat, dan galat tidak berlaku: layar ini tidak memuat data. Bila penyimpanan gagal, pilihan tetap berlaku untuk sesi ini dan layar muncul lagi di pembukaan berikutnya.

## 2. Judul

| Hal | Isi |
| --- | --- |
| Tujuan | Menampilkan identitas dan membuka kunci audio lewat gesture pertama (`audio.unlock()`). |
| Masuk | Setelah peringatan fotosensitif, atau langsung saat aplikasi dibuka bila peringatan sudah dibaca. |
| Keluar | Ketukan, klik, Enter, Spasi, atau tombol A ke Profil baru (bila profil belum ada) atau Menu utama. |

Panggung latar: `menu` dengan `mood: 'judul'` di panggung Orbit Neon.

### Tata letak layar judul

```text
Potret                                Lanskap dan desktop
+------------------------------+      +--------------------------------------------+
|                              |      |                                            |
|                              |      |               [logo kristal]               |
|        [logo kristal]        |      |               Fantastic Beat               |
|        Fantastic Beat        |      |                                            |
|                              |      |       Klik atau tekan Enter untuk mulai    |
|                              |      |                                            |
|     Ketuk untuk mulai        |      |                                   v0.1.0   |
|                       v0.1.0 |      +--------------------------------------------+
+------------------------------+
```

Seluruh layar adalah satu target. Secara teknis berupa satu `<button>` selebar layar dengan nama aksesibel "Mulai".

### Teks di layar judul

| Elemen | Teks |
| --- | --- |
| Wordmark | Fantastic Beat |
| Petunjuk (layar sentuh, `pointer: coarse`) | Ketuk untuk mulai |
| Petunjuk (desktop) | Klik atau tekan Enter untuk mulai |
| Versi | v0.1.0 |

### Status layar judul

| Status | Tampilan |
| --- | --- |
| Memuat | Sebelum font dan renderer siap, logo tampil di atas latar polos tanpa panggung 3D. Petunjuk tetap aktif. |
| Galat WebGL tidak tersedia | "Perangkat ini tidak bisa menampilkan grafis 3D game ini. Coba buka di browser lain atau perangkat lain." Tanpa tombol mulai. |
| Galat audio | Bila `unlock()` gagal, pesan `audio-terkunci` tampil di bawah petunjuk, dan ketukan berikutnya mencoba lagi. |

## 3. Profil baru dan tawaran tutorial

| Hal | Isi |
| --- | --- |
| Tujuan | Menanyakan nama pemain, lalu menawarkan tutorial. |
| Masuk | Dari Judul bila `storage.loadProfile()` mengembalikan `null`. |
| Keluar | "Mulai tutorial" ke Tutorial. "Lewati" ke Menu utama. Tidak ada tombol Kembali, karena belum ada layar sebelumnya yang berguna. |

Dua langkah di satu layar: langkah nama, lalu langkah tawaran.

### Tata letak layar profil baru

```text
Potret: langkah nama                  Potret: langkah tawaran
+------------------------------+      +------------------------------+
|  Siapa namamu?               |      |  Halo, {nama}.               |
|                              |      |                              |
|  Nama pemain                 |      |  Mau belajar cara main dulu? |
|  [______________________]    |      |  Tutorial memakai lagu       |
|  Nama ini tampil di menu     |      |  Langkah Pertama dan kamu    |
|  dan hasil permainan.        |      |  tidak bisa gagal di sana.   |
|                              |      |                              |
|  [Simpan nama]               |      |  [Mulai tutorial]            |
+------------------------------+      |  [Lewati, ke menu]           |
                                      +------------------------------+

Lanskap dan desktop: panel Lambung 480px di tengah, isi sama, panggung 3D di belakang.
```

### Kontrol layar profil baru

| Kontrol | Perilaku |
| --- | --- |
| Isian "Nama pemain" | 1 sampai 20 karakter, spasi di awal dan akhir dibuang. Enter sama dengan Simpan nama. Fokus awal di sini, dan papan ketik HP terbuka. |
| Tombol "Simpan nama" | Bila kosong, tampilkan galat di bawah isian. Bila valid, buat `Profile` dengan loadout default Nara dan Komet, `tutorialDone: false`, lalu tampilkan langkah tawaran. |
| Tombol "Mulai tutorial" | Ke Tutorial (lihat bagian Tutorial). |
| Tombol "Lewati, ke menu" | Ke Menu utama. Tutorial tetap ada di menu. |

### Teks di layar profil baru

| Elemen | Teks |
| --- | --- |
| Judul langkah 1 | Siapa namamu? |
| Label isian | Nama pemain |
| Keterangan | Nama ini tampil di menu dan hasil permainan. Kamu bisa mengubahnya di Pengaturan. |
| Galat kosong | Isi nama dulu, minimal satu huruf. |
| Galat terlalu panjang | Nama paling panjang 20 karakter. |
| Tombol | Simpan nama |
| Judul langkah 2 | Halo, {nama}. |
| Isi | Mau belajar cara main dulu? Tutorial memakai lagu Langkah Pertama dan kamu tidak bisa gagal di sana. |
| Tombol 1 | Mulai tutorial |
| Tombol 2 | Lewati, ke menu |

Galat penyimpanan: pesan `penyimpanan-penuh` atau `tidak-dikenal` di bawah tombol, isian tidak dikosongkan.

## 4. Menu utama

| Hal | Isi |
| --- | --- |
| Tujuan | Titik awal semua kegiatan. Tombol Main adalah fokus layar. |
| Masuk | Dari Judul (profil ada), dari Profil baru, dari tombol Kembali layar lain, dari Hasil lewat Pustaka. |
| Keluar | Ke layar tujuan tiap tombol. Di Android, aksi Kembali di menu utama menutup aplikasi seperti biasa. |

Panggung latar: `menu` dengan `mood: 'menu'`. Di lanskap, karakter dari loadout aktif berdiri di panggung sebelah kanan.

### Tata letak layar menu utama

```text
Potret                                Lanskap dan desktop
+------------------------------+      +--------------------------------------------+
| Halo, {nama}    Nara . Komet |      | Halo, {nama}                               |
|                              |      |                                            |
|       [logo kecil]           |      | <=== Main ===>       panggung 3D dan       |
|                              |      | Lanjutkan permainan  karakter aktif        |
|   <====== Main ======>       |      |  tersimpan                                 |
|                              |      | Karakter dan Gitar                         |
|   Lanjutkan permainan        |      | Tutorial                                   |
|   tersimpan                  |      | Pengaturan                                 |
|   Karakter dan Gitar         |      | Tentang                Nara . Komet        |
|   Tutorial                   |      |                                            |
|   Pengaturan                 |      +--------------------------------------------+
|   Tentang                    |       kolom menu 360px di kiri, sisanya panggung
+------------------------------+
```

### Kontrol layar menu utama

| Kontrol | Perilaku |
| --- | --- |
| Tombol "Main" (Emas, heksagon memanjang) | Ke Pustaka lagu, tab terakhir yang dibuka (awal: Bawaan). Fokus awal di sini. |
| Tombol "Lanjutkan permainan tersimpan" | Hanya tampil bila `storage.listSaves()` berisi minimal satu simpanan. Ke Muat permainan. |
| Tombol "Karakter dan Gitar" | Ke layar Karakter dan Gitar. |
| Tombol "Tutorial" | Memulai tutorial dari langkah 1. |
| Tombol "Pengaturan" | Ke Pengaturan, kategori terakhir yang dibuka. |
| Tombol "Tentang" | Ke Tentang dan kredit. |
| Ringkasan loadout "Nara . Komet" | Teks saja, bukan tombol. |

### Teks di layar menu utama

| Elemen | Teks |
| --- | --- |
| Sapaan | Halo, {nama} |
| Tombol | Main |
| Tombol | Lanjutkan permainan tersimpan |
| Tombol | Karakter dan Gitar |
| Tombol | Tutorial |
| Tombol | Pengaturan |
| Tombol | Tentang |
| Ringkasan loadout | {karakter} . {gitar} |

Memuat: tombol "Lanjutkan permainan tersimpan" tidak tampil sampai daftar simpanan selesai dibaca, supaya tidak muncul lalu hilang. Galat membaca simpanan: tombol tidak tampil, galat dicatat di konsol.

## 5. Pustaka lagu

| Hal | Isi |
| --- | --- |
| Tujuan | Memilih lagu dari tiga sumber yang tersedia. |
| Masuk | Dari tombol Main, dari Hasil ("Ke pustaka"), dari menu jeda ("Keluar ke pustaka"). |
| Keluar | Ketuk baris lagu ke Detail lagu. Kembali ke Menu utama. |

### Tata letak layar pustaka

```text
Potret                                Lanskap dan desktop
+------------------------------+      +--------------------------------------------+
| < Menu     Pustaka lagu      |      | < Menu   Pustaka lagu                      |
| [Bawaan ] [Lokal  ]          |      | [Bawaan] [Lokal] [Spotify] [YouTube Music] |
| [Spotify] [YouTube Music]    |      |                             Segera hadir   |
|           Segera hadir       |      | +----------------------------------------+ |
| +--------------------------+ |      | | Langkah Pertama 92 BPM . 1.00 Tutorial | |
| | Langkah Pertama       -- | |      | | Orbit Neon      118 BPM . 1.50     A   | |
| | 92 BPM . 1.00 . Tutorial | |      | | Planet Xylo     104 BPM . 1.50     --  | |
| +--------------------------+ |      | | Badai Listrik   128 BPM . 1.55     --  | |
| | Orbit Neon             A | |      | | Hujan Meteor    150 BPM . 1.50     --  | |
| | 118 BPM . 1.50           | |      | +----------------------------------------+ |
| +--------------------------+ |      |  daftar maks 880px, di tengah              |
| | ...                      | |      +--------------------------------------------+
+------------------------------+
```

- Di bawah lebar 400px, deretan tab menjadi kisi 2 x 2 supaya label tidak terpotong. Di atasnya, satu baris.
- Setiap lagu adalah satu baris setinggi minimal 64px: judul (Chakra Petch 600), artis atau BPM dan durasi (Teks Kedua), dan peringkat terbaik untuk tingkat dan jumlah lajur terakhir yang dipilih di kanan ("--" bila belum pernah dimainkan).
- Baris, bukan kisi kartu, karena pemain memindai judul dan peringkat.

### Tab Bawaan

Selalu berisi lima lagu dari `songs.list()`. Lagu Langkah Pertama diberi keterangan "Tutorial". Tidak ada status kosong. Galat membaca rekor: daftar tetap tampil tanpa peringkat.

### Tab Lokal

| Kontrol | Perilaku |
| --- | --- |
| Tombol "Tambah lagu" | `platform.pickAudioFile()`. Bila berkas dipilih, buka dialog Info lagu. Bila dibatalkan, tidak terjadi apa-apa. |
| Baris lagu | Ke Detail lagu. |
| Tombol hapus di baris (ikon, `aria-label="Hapus {judul}"`) | Dialog konfirmasi, lalu `storage.deleteLocalSong(id)`. |

Dialog Info lagu (sebelum analisis):

| Elemen | Teks atau perilaku |
| --- | --- |
| Judul dialog | Info lagu |
| Isian "Judul lagu" | Terisi nama berkas tanpa ekstensi. Wajib, 1 sampai 80 karakter. |
| Isian "Artis" | Kosong. Bila tetap kosong, disimpan sebagai "Tidak diketahui". |
| Keterangan | Berkas: {nama berkas} . {ukuran} . {durasi} |
| Tombol "Analisis lagu" | Dekode berkas. Bila gagal, galat `audio-format` di dialog. Bila berhasil, ke Persiapan lagu (analisis). |
| Tombol "Batal" | Menutup dialog tanpa menyimpan. |

| Status | Teks |
| --- | --- |
| Kosong | Belum ada lagu lokal. Pilih berkas MP3, M4A, atau WAV dari perangkatmu. Nada dibuat otomatis dari analisis lagu. [Tambah lagu] |
| Memuat | Memuat lagu lokal (3 baris kerangka) |
| Galat | pesan dari tabel galat, [Coba lagi] |
| Konfirmasi hapus | Hapus {judul}? Audio, analisis, dan rekor lagu ini dihapus dari perangkat ini. [Hapus] [Batal] |

### Tab Spotify

Isi tab tergantung keadaan `SpotifyService`:

| Keadaan | Tampilan |
| --- | --- |
| Belum diatur (`configured` salah) | Teks: "Spotify belum diatur di aplikasi ini. Pemilik aplikasi perlu membuat aplikasi di Spotify Developer Dashboard dan mengisi Client ID. Langkahnya ada di panduan instal." Tombol utama: [Isi Client ID di Akun dan Koneksi]. Layar Sambungkan tidak menampilkan tombol Sambungkan yang mati; tombol utamanya berganti jadi pengisian Client ID. |
| Diatur, belum tersambung | Ke layar Spotify bagian Sambungkan (layar 13). |
| Tersambung | Sub-tab: Lagu disukai, Playlist, Cari. Di atasnya baris akun: logo Spotify putih (minimal 70 px), "{nama tampilan}", dan tautan "Kelola koneksi". Logo ini menjadi atribusi untuk semua metadata Spotify di daftar ([05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md) bagian 2.20). |

| Sub-tab | Isi dan perilaku |
| --- | --- |
| Lagu disukai | `spotify.likedTracks(offset, 50)`, dimuat 50 per halaman saat digulir ke bawah. Baris: sampul 48px tanpa potong dengan sudut 4 px, judul, artis, durasi, tanda "Siap" bila persiapan ketukan sudah ada. |
| Playlist | `spotify.playlists`. Baris playlist ke daftar lagu playlist (`playlistTracks`) dengan tombol Kembali "Playlist". |
| Cari | Isian "Cari lagu di Spotify", pencarian dijalankan 400 ms setelah berhenti mengetik atau saat Enter. |

Lagu dengan `isPlayable: false` tampil redup dengan keterangan "Tidak bisa diputar" dan tidak bisa dipilih.

| Status | Teks |
| --- | --- |
| Kosong, lagu disukai | Belum ada lagu yang kamu sukai di Spotify. Coba tab Playlist atau Cari. |
| Kosong, playlist | Belum ada playlist di akun Spotify-mu. |
| Kosong, cari | Tidak ada lagu yang cocok dengan "{kata}". |
| Memuat | Memuat lagu disukai / Memuat playlist / Mencari (3 baris kerangka) |
| Galat | pesan dari tabel galat, [Coba lagi]. Untuk `spotify-login`: [Sambungkan lagi]. |

### Tab YouTube Music

Tab tampil dengan label "YouTube Music" dan baris kecil "Segera hadir", tidak bisa difokus atau dipilih. Rencananya ada di [07-ROADMAP-DAN-RISIKO.md](07-ROADMAP-DAN-RISIKO.md).

## 6. Detail lagu

| Hal | Isi |
| --- | --- |
| Tujuan | Memilih tingkat, jumlah lajur, dan loadout, melihat rekor, lalu main atau latihan. |
| Masuk | Dari baris lagu di Pustaka, dari persiapan ketukan Spotify yang selesai, dari Karakter dan Gitar (kembali). |
| Keluar | Main ke Persiapan lagu atau langsung Permainan. Latihan ke panel Latihan. Kembali ke Pustaka. |

### Tata letak layar detail lagu

```text
Potret                                Lanskap dan desktop
+------------------------------+      +--------------------------------------------+
| < Pustaka                    |      | < Pustaka                                  |
| Orbit Neon                   |      | Orbit Neon              | Tingkat          |
| Fantastic Beat . 118 BPM     |      | Fantastic Beat          | [Mudah] [Sedang] |
| 1.50 . Panggung Orbit Neon   |      | 118 BPM . 1.50          | [Sulit] [Ahli]   |
|                              |      |                         | Lajur  [4] [5]   |
| Tingkat                      |      | panggung 3D lagu ini    | Loadout          |
| [Mudah][Sedang][Sulit][Ahli] |      | di belakang             | Nara . Komet     |
| Kesulitan 2 . 4 . 6 . 8      |      |                         |   [Ubah]         |
| Lajur   [4 lajur] [5 lajur]  |      |                         | Rekor            |
| Loadout Nara . Komet [Ubah]  |      |                         | A . 182.340      |
| Rekor  A . 182.340 . 93,1%   |      |                         |                  |
|                              |      |                         | [Latihan]        |
| [Latihan]  <==== Main ====>  |      |                         | <=== Main ===>   |
+------------------------------+      +--------------------------------------------+
```

Tombol Main dan Latihan menempel di bawah layar potret, di atas inset aman, supaya terjangkau ibu jari.

### Kontrol layar detail lagu

| Kontrol | Perilaku |
| --- | --- |
| Chip tingkat (Mudah, Sedang, Sulit, Ahli) | Grup radio. Pilihan disimpan ke `gameplay.difficulty` dan memperbarui rekor yang tampil. Di bawahnya "Kesulitan {n}" dari `BuiltinSongInfo.levels` untuk lagu bawaan saja, tanpa ikon bintang. |
| Pilihan lajur (4 lajur, 5 lajur) | Grup radio, disimpan ke `gameplay.laneCount`. |
| Tombol "Ubah" loadout | Ke Karakter dan Gitar, lalu kembali ke sini. |
| Rekor | Teks dari `storage.getBest`. Bila `assisted`, ditambah "dibantu". Bila belum ada: "Belum ada rekor untuk tingkat ini." |
| Tombol "Main" (Emas) | Lagu bawaan dan lokal: ke Persiapan lagu (atau langsung Permainan bila analisis dan audio sudah siap di sesi ini). Spotify: bila persiapan ketukan belum ada, ke Persiapan ketukan; bila ada, ke Persiapan lagu tahap Spotify. |
| Tombol "Latihan" | Lagu bawaan dan lokal saja. Membuka panel Latihan. |
| Tombol "Ekspor paket chart" (di menu tiga titik bawah) | Tampil untuk lagu lokal dan untuk lagu Spotify yang persiapan ketukannya sudah ada. `charts.exportPack` dengan `songId` lagu itu (`lokal:<sha1>` atau `spotify:<trackId>`), lalu `platform.shareText('{judul}.fbpack.json', ...)`. Paket hanya diimpor lewat "Impor paket chart" di Persiapan ketukan lagu Spotify (layar 13). |

Panel Latihan (dialog):

| Kontrol | Perilaku |
| --- | --- |
| Daftar "Mulai dari bagian" | Bagian dari `chart.sections`, ditulis "Bagian {n} . {m.ss}". Default bagian 1. |
| Pilihan "Kecepatan" | 75% atau 100%, default 100%. |
| Tombol "Mulai latihan" | Main dari awal bagian terpilih dengan `player.setRate`. Hasil latihan tidak masuk rekor. |
| Tombol "Batal" | Menutup panel. |

Untuk lagu Spotify, Detail lagu menambah:

| Kontrol | Perilaku |
| --- | --- |
| Status persiapan | "Persiapan ketukan: belum ada" atau "Persiapan ketukan: siap, {bpm} BPM dari {n} ketukan". |
| Tombol "Siapkan ketukan" atau "Ulangi persiapan" | Ke Persiapan ketukan (layar 13). |
| Pilihan pemutar | "Browser ini" (hanya bila `canUseBrowserPlayer()`), atau "Perangkat Spotify: {nama}". Tombol "Pilih perangkat" membuka dialog Pilih perangkat. |
| Catatan toleransi | "Lagu Spotify memakai toleransi Santai dan tanpa efek suara, karena waktunya diperkirakan dari pemutar Spotify." |
| Atribusi | Sampul tanpa potong (sudut 4 px di HP, 8 px di layar besar), judul, artis, dan logo Spotify putih minimal 70 px. Sampul dan judul menjadi tautan "Buka Spotify" ke `external_urls.spotify`. |

Latihan tidak tersedia untuk lagu Spotify. Tombol Latihan tidak tampil, bukan tampil nonaktif.

### Teks di layar detail lagu

| Elemen | Teks |
| --- | --- |
| Metadata | {artis} . {bpm} BPM . {durasi} . Panggung {panggung} |
| Label | Tingkat |
| Chip | Mudah, Sedang, Sulit, Ahli |
| Label | Lajur |
| Pilihan | 4 lajur, 5 lajur |
| Label | Loadout |
| Tombol | Ubah |
| Label | Rekor |
| Rekor | {peringkat} . {skor} . {akurasi} |
| Rekor kosong | Belum ada rekor untuk tingkat ini. |
| Tombol | Main |
| Tombol | Latihan |
| Judul panel latihan | Latihan |
| Label | Mulai dari bagian |
| Label | Kecepatan |
| Tombol | Mulai latihan |
| Keterangan latihan | Hasil latihan tidak masuk rekor. |

Galat: lagu lokal yang audionya sudah hilang dari penyimpanan menampilkan "Audio lagu ini tidak ditemukan di perangkat. Tambahkan berkasnya lagi dari tab Lokal." dan tombol Main nonaktif.

## 7. Persiapan lagu

| Hal | Isi |
| --- | --- |
| Tujuan | Menunjukkan progres render, analisis, atau penyambungan pemutar, per tahap. |
| Masuk | Dari Main di Detail lagu, dari Analisis lagu di dialog Info lagu, dari Muat permainan. |
| Keluar | Selesai: lagu bawaan dan Spotify langsung ke Permainan; lagu lokal yang baru diimpor ke Detail lagu. Batal: kembali ke layar asal. |

### Tata letak layar persiapan lagu

```text
Potret                                Lanskap dan desktop
+------------------------------+      +--------------------------------------------+
| Menyiapkan Planet Xylo       |      |  Menyiapkan Planet Xylo                    |
|                              |      |                                            |
| [v] Membuat audio            |      |  [v] Membuat audio                         |
| [>] Menyusun nada            |      |  [>] Menyusun nada   [==========------]    |
|     [==========--------]     |      |  [ ] Siap                                  |
| [ ] Siap                     |      |                                            |
|                              |      |  panel 480px di tengah, panggung lagu      |
| [Batal]                      |      |  di belakang                  [Batal]      |
+------------------------------+      +--------------------------------------------+
```

Setiap tahap punya tanda: selesai (centang), sedang (segitiga), belum (kotak kosong), gagal (silang Koral). Tanda selalu disertai teks tahap. Progres tahap yang sedang berjalan memakai `role="progressbar"`.

### Tahap per sumber

| Sumber | Tahap yang tampil |
| --- | --- |
| Bawaan | Membuat audio, Menyusun nada, Siap |
| Lokal (impor atau belum dianalisis) | Membaca berkas, Menghitung spektrum, Mencari awal bunyi, Menghitung tempo, Melacak ketukan, Membaca nada bass, Membagi bagian lagu, Menyimpan, Menyusun nada |
| Lokal (sudah dianalisis) | Memuat audio, Menyusun nada |
| Spotify | Menyambungkan pemutar, Memulai pemutaran, Menyusun nada |

Tahap analisis lokal sesuai `AnalysisStage`: `menyiapkan` = Membaca berkas, `spektrum` = Menghitung spektrum, `onset` = Mencari awal bunyi, `tempo` = Menghitung tempo, `ketukan` = Melacak ketukan, `bass` = Membaca nada bass, `bagian` = Membagi bagian lagu.

### Kontrol dan teks layar persiapan lagu

| Elemen | Teks atau perilaku |
| --- | --- |
| Judul | Menyiapkan {judul} |
| Tombol "Batal" | Menghentikan worker atau render, tidak menyimpan hasil sebagian, kembali ke layar asal. |
| Keterangan analisis lokal | Analisis berjalan di perangkatmu. Lagu yang panjang butuh waktu lebih lama. |
| Galat | Tahap yang gagal ditandai silang, pesan galat di bawahnya, tombol [Coba lagi] dan [Batal]. |

Tidak ada status kosong.

## 8. Permainan dan menu jeda

| Hal | Isi |
| --- | --- |
| Tujuan | Bermain. Garis gerbang adalah fokus layar. |
| Masuk | Dari Persiapan lagu, dari Muat permainan, dari "Main lagi" di Hasil, dari Tutorial. |
| Keluar | Lagu selesai ke Hasil. Gagal ke lapisan Panggung padam. Keluar ke pustaka dari menu jeda. |

HUD potret dan lanskap dirinci di [../DESIGN.md](../DESIGN.md) bagian Komposisi HUD. Teks yang tampil di HUD:

| Elemen | Teks |
| --- | --- |
| Penilaian | Sempurna, Bagus, Oke, Meleset |
| Cepat atau lambat | Cepat, Lambat (tidak tampil untuk Sempurna, bisa dimatikan) |
| Tonggak combo 10 | Lanjutkan! |
| Tonggak combo 25 | Mantap! |
| Tonggak combo 50 | Luar biasa! |
| Tonggak combo 100 dan tiap 100 berikutnya | Fantastis! |
| Combo putus setelah 10 ke atas | Ayo, bangkit lagi |
| Pengali | x2, x3, x4 |
| Label energi | Energi |
| Bola energi penuh | Skill siap |
| Skill aktif | {nama skill} . {sisa detik} s |
| Perisai Kilat | Perisai {sisa} |
| Label Daya Panggung | Daya |
| Daya di bawah 25 | Daya rendah |
| Checkpoint baru | Checkpoint |
| Label tombol jeda (aksesibel) | Jeda |
| Label bola energi (aksesibel) | Pakai skill {nama skill} |
| Atribusi Spotify (lagu Spotify saja) | Sampul tanpa potong, {judul lagu}, {artis}, dan logo Spotify putih minimal 70 px. Letak dan ukurannya di [../DESIGN.md](../DESIGN.md) bagian Komposisi HUD. Label aksesibel: "{judul lagu} oleh {artis}, diputar oleh Spotify". |

### Awal lagu dan hitung mundur

- Saat masuk, layar menampilkan "Siap?" selama lead-in, nada pertama paling cepat 3 detik setelah putar ([04-ARSITEKTUR.md](04-ARSITEKTUR.md) bagian 4).
- Lanjut setelah jeda atau muat: hitung mundur "3", "2", "1" di tengah layar, audio diputar dari 2 detik sebelum titik jeda, nada sebelum titik jeda tidak muncul.
- Lagu Spotify menampilkan "Menyamakan waktu dengan Spotify" selama 3 detik pertama sinkron.

### Menu jeda

Dibuka dengan tombol jeda, Escape, P, Start, aksi kembali Android, atau otomatis saat aplikasi ke latar belakang (`gameplay.autoPause`). Audio berhenti, panggung membeku.

```text
Potret                                Lanskap dan desktop
+------------------------------+      +--------------------------------------------+
| tirai Malam 70%              |      |  tirai Malam 70%                           |
|  +------------------------+  |      |   +--------------------------------------+ |
|  | Jeda                   |  |      |   | Jeda     Orbit Neon . Sedang . 4 lajur | |
|  | Orbit Neon . 1.12/1.50 |  |      |   |                                      | |
|  | <=== Lanjutkan ===>    |  |      |   | <== Lanjutkan ==>   Pengaturan cepat | |
|  | Ulang dari checkpoint  |  |      |   | Ulang dari          Musik     [====] | |
|  | Simpan permainan       |  |      |   |  checkpoint         Efek      [==  ] | |
|  | Muat permainan         |  |      |   | Simpan permainan    Offset   +12 ms  | |
|  | Pengaturan cepat       |  |      |   | Muat permainan      Kecepatan   2,0  | |
|  | Keluar ke pustaka      |  |      |   | Keluar ke pustaka                    | |
|  +------------------------+  |      |   +--------------------------------------+ |
+------------------------------+      +--------------------------------------------+
 Pengaturan cepat membuka panel        Pengaturan cepat tampil di kolom kanan
 sendiri di potret
```

| Kontrol | Perilaku |
| --- | --- |
| "Lanjutkan" | Fokus awal. Hitung mundur, lalu main. Escape, P, dan Start di menu jeda juga melanjutkan. |
| "Ulang dari checkpoint" | Memulihkan snapshot checkpoint otomatis terakhir, menandai sesi "dibantu", hitung mundur. Bila belum ada checkpoint, label menjadi "Ulang dari awal" dan sesi dimulai ulang tanpa tanda dibantu. |
| "Simpan permainan" | Dialog Simpan dengan 3 slot. |
| "Muat permainan" | Ke layar Muat permainan (layar 14). Sesi sekarang dibuang setelah simpanan lain dimuat. |
| "Pengaturan cepat" | Panel berisi: Volume musik, Volume efek, Offset audio, Kecepatan nada. Perubahan langsung berlaku dan disimpan ke pengaturan. Untuk lagu Spotify, Volume musik diganti teks "Volume lagu Spotify diatur di aplikasi Spotify" dan Volume efek tidak tampil. |
| "Keluar ke pustaka" | Dialog konfirmasi, lalu ke Pustaka. |

Dialog Simpan:

| Elemen | Teks atau perilaku |
| --- | --- |
| Judul | Simpan permainan |
| Baris slot | "Slot {n}" ditambah isi lama: "{judul} . {tingkat} . {m.ss} . {waktu simpan}", atau "Kosong". |
| Ketuk slot kosong | `storage.saveGame`, lalu pesan "Tersimpan di slot {n}." dan kembali ke menu jeda. |
| Ketuk slot berisi | Konfirmasi: "Timpa simpanan di slot {n}? Simpanan {judul} yang lama hilang." [Timpa] [Batal] |
| Galat | pesan `penyimpanan-penuh` atau `tidak-dikenal`, sesi tetap terjeda. |

Dialog Keluar: "Keluar dari lagu ini? Progres sejak checkpoint terakhir hilang. Checkpoint otomatis tetap bisa dimuat dari Muat permainan." [Keluar] [Batal]

### Panggung padam (gagal)

Saat Daya Panggung habis dan Tanpa gagal mati, permainan berhenti dan lapisan ini muncul.

```text
+------------------------------+
| tirai Malam 70%              |
|      Panggung padam          |
|  Daya Panggung habis di      |
|  1.12 dari 1.50.             |
|                              |
|  <== Lanjut dari checkpoint ==>
|  Ulang dari awal             |
|  Lihat hasil                 |
+------------------------------+
```

| Kontrol | Perilaku |
| --- | --- |
| "Lanjut dari checkpoint" | Hanya tampil bila checkpoint ada. Memulihkan snapshot checkpoint otomatis (Daya Panggung sesuai snapshot), menandai dibantu, hitung mundur. Fokus awal. |
| "Ulang dari awal" | Sesi baru dari awal lagu. |
| "Lihat hasil" | Ke Hasil dengan peringkat Gagal. |

Teks: judul "Panggung padam", isi "Daya Panggung habis di {m.ss} dari {m.ss}."

### Galat saat bermain

| Kejadian | Perilaku dan teks |
| --- | --- |
| Pemutar Spotify berhenti dari luar (misalnya dijeda di aplikasi Spotify) | Permainan dijeda, menu jeda terbuka dengan pesan "Lagu di Spotify berhenti. Tekan Lanjutkan untuk memutar lagi." |
| Koneksi Spotify putus | Menu jeda dengan pesan `spotify-jaringan`. |
| Konteks audio terhenti sistem (panggilan masuk, iOS) | Jeda otomatis. Lanjutkan membuka kunci audio lagi lewat ketukan. |
| FPS rendah terus-menerus di kualitas Otomatis | Renderer menurunkan kualitas sendiri. Tidak ada pesan. |

## 9. Hasil

| Hal | Isi |
| --- | --- |
| Tujuan | Menunjukkan hasil lagu. Peringkat adalah fokus layar. |
| Masuk | Lagu selesai, atau "Lihat hasil" dari Panggung padam. |
| Keluar | "Main lagi" ke Permainan (lagu yang sama, persiapan dipakai ulang). "Ke pustaka" ke Pustaka. |

### Tata letak layar hasil

```text
Potret                                Lanskap dan desktop
+------------------------------+      +--------------------------------------------+
| Orbit Neon . Sedang . 4 lajur|      | Orbit Neon . Sedang . 4 lajur              |
|                              |      |                                            |
|             A                |      |      A        Skor 182.340  Rekor baru     |
|                              |      |               Akurasi 93,1%                |
|    182.340     Rekor baru    |      |   panggung    Combo maks 148               |
|    Akurasi 93,1%             |      |   karakter    Sempurna 312   Bagus 54      |
|    Combo maks 148            |      |   bereaksi    Oke 12         Meleset 7     |
|    Full Combo                |      |               Full Combo                   |
|  Sempurna 312   Bagus 54     |      |               Nara . Komet . Normal        |
|  Oke 12         Meleset 7    |      |                                            |
|  Nara . Komet . Normal       |      |       [Ke pustaka]   <=== Main lagi ===>   |
| [Ke pustaka] <= Main lagi => |      +--------------------------------------------+
+------------------------------+
```

### Teks dan perilaku layar hasil

| Elemen | Teks atau perilaku |
| --- | --- |
| Baris atas | {judul} . {tingkat} . {n} lajur |
| Peringkat | S, A, B, C, D, atau Gagal (huruf raksasa Chakra Petch). |
| Skor | {skor} |
| Rekor baru | "Rekor baru" berwarna Emas, hanya bila `putScore` mengembalikan `isBest: true`. |
| Akurasi | Akurasi {persen} |
| Combo | Combo maks {n} |
| Label | "Full Combo" bila tanpa Meleset; "Semua Sempurna" bila semua Sempurna (menggantikan Full Combo). |
| Hitungan | Sempurna {n}, Bagus {n}, Oke {n}, Meleset {n} |
| Loadout | {karakter} . {gitar} . Toleransi {toleransi} |
| Dibantu | "Dibantu: permainan ini memakai muat atau checkpoint." Tampil bila `assisted`. |
| Latihan | Hasil latihan tidak tampil di layar ini. Latihan kembali ke Detail lagu. |
| Tombol "Main lagi" (Emas) | Fokus awal. |
| Tombol "Ke pustaka" | Ke Pustaka. |

Galat menyimpan rekor: hasil tetap tampil, dengan pesan "Rekor tidak tersimpan. {pesan galat}" di bawah skor.

## 10. Karakter dan Gitar

| Hal | Isi |
| --- | --- |
| Tujuan | Memilih karakter (membawa skill) dan gitar (membawa stat), dengan pratinjau 3D. |
| Masuk | Dari Menu utama atau tombol Ubah di Detail lagu. |
| Keluar | Kembali ke layar asal. Pilihan langsung tersimpan di `profile.loadout`. |

Panggung: `loadout` dengan loadout yang sedang dilihat. Karakter bergerak mengikuti ketukan lagu menu.

### Tata letak layar Karakter dan Gitar

```text
Potret                                Lanskap dan desktop
+------------------------------+      +--------------------------------------------+
| < Menu   Karakter dan Gitar  |      | < Menu   Karakter dan Gitar                |
| [Karakter] [Gitar]           |      | [Karakter] [Gitar]  |                      |
| +--------------------------+ |      | Nara  Sedang dipakai|                      |
| |   pratinjau 3D, 40%      | |      | Bimo                |   pratinjau 3D       |
| |   tinggi layar           | |      | Zuzu                |   karakter dan       |
| +--------------------------+ |      | Volta               |   gitar              |
| Nara   Bimo   Zuzu   Volta   |      |---------------------|                      |
| (4 pilihan dalam satu baris) |      | Nara                |                      |
| Nara                         |      | astronaut gitaris   |                      |
| astronaut gitaris, visor ... |      | Pasif: Napas Panjang|                      |
| Pasif: Napas Panjang         |      | Aktif: Gravitasi Nol|                      |
| Aktif: Gravitasi Nol         |      |                     |                      |
| <======= Pakai Nara =======> |      | <=== Pakai Nara ===>|                      |
+------------------------------+      +--------------------------------------------+
```

### Kontrol layar Karakter dan Gitar

| Kontrol | Perilaku |
| --- | --- |
| Tab "Karakter" dan "Gitar" | Mengganti daftar. |
| Pilihan karakter atau gitar | Grup radio. Memilih mengubah pratinjau, belum mengubah loadout. |
| Tombol "Pakai {nama}" | Menyimpan ke `profile.loadout`. Bila sudah dipakai, tombol menjadi teks "Sedang dipakai" (bukan tombol). |
| Stat gitar | Tiga baris: Daya, Presisi, Arus, masing-masing 5 pip heksagon, terisi sesuai nilai. Teks aksesibel: "Daya 3 dari 5". |

### Teks di layar Karakter dan Gitar

Nama, asal, dan skill diambil dari `LoadoutService` (data di [02-DESAIN-GAME.md](02-DESAIN-GAME.md)). Teks tetap:

| Elemen | Teks |
| --- | --- |
| Judul | Karakter dan Gitar |
| Label | Skill pasif |
| Label | Skill aktif (energi penuh) |
| Label stat | Daya: bonus skor. Presisi: jendela waktu lebih lebar. Arus: energi terisi lebih cepat. |
| Tombol | Pakai {nama} |
| Status | Sedang dipakai |

Memuat: daftar tampil segera (data lokal), pratinjau menampilkan siluet panggung sampai model siap. Galat model 3D: pratinjau diganti teks "Pratinjau 3D tidak bisa ditampilkan." dan pilihan tetap bisa dipakai.

## 11. Pengaturan

| Hal | Isi |
| --- | --- |
| Tujuan | Mengubah semua pengaturan di `Settings` dan profil. |
| Masuk | Dari Menu utama. Dari tab Spotify atau galat Spotify langsung ke kategori Akun dan Koneksi. |
| Keluar | Kembali ke Menu utama. Setiap perubahan langsung disimpan (`storage.saveSettings`), tanpa tombol Simpan. |

### Tata letak layar pengaturan

```text
Potret: daftar kategori              Potret: isi kategori         Lanskap dan desktop
+--------------------------+         +--------------------------+ +----------------------------------+
| < Menu   Pengaturan      |         | < Pengaturan  Grafis     | | < Menu  Pengaturan               |
| Permainan              > |         | Kualitas                 | | Permainan     | Kualitas         |
| Kontrol                > |         | [Otomatis][Rendah]...    | | Kontrol       | [Otomatis] ...   |
| Audio                  > |  --->   | Batas FPS                | | Audio         | Batas FPS        |
| Grafis                 > |         | [30][60][Tanpa batas]    | | Grafis   <--  | ...              |
| Tampilan               > |         | Efek kilat      [Nyala]  | | Tampilan      | Efek kilat Nyala |
| Akun dan Koneksi       > |         | Kurangi gerakan          | | Akun dan      |                  |
| Data                   > |         | [Ikuti sistem][Ya][Tidak]| |  Koneksi      |                  |
+--------------------------+         | Tampilkan FPS    [Mati]  | | Data          |                  |
                                     +--------------------------+ +----------------------------------+
```

Di potret, kategori adalah daftar navigasi yang membuka halaman sendiri. Di lanskap dan desktop, kategori di kolom kiri 240px dan isinya di kanan.

### Permainan

| Kontrol | Nilai | Perilaku |
| --- | --- | --- |
| Kecepatan nada | 1 sampai 4, langkah 0,1, default 2 | `gameplay.noteSpeed`. Teks nilai: "2,0". |
| Toleransi | Ketat, Normal, Santai | `gameplay.tolerance`. Keterangan per pilihan: "Jendela Sempurna 35 ms", "50 ms", "70 ms". |
| Tanpa gagal | sakelar | `gameplay.noFail`. Keterangan: "Daya Panggung tidak bisa habis. Hasil tetap masuk rekor." |
| Jumlah lajur bawaan | 4, 5 | `gameplay.laneCount` |
| Tingkat bawaan | Mudah, Sedang, Sulit, Ahli | `gameplay.difficulty` |
| Tampilkan Cepat atau Lambat | sakelar | `gameplay.showEarlyLate` |
| Getar | sakelar | `gameplay.haptics`. Keterangan: "Getar singkat di tonggak combo, naik pengali, saat skill dimulai, dan saat panggung padam." Tidak tampil bila perangkat tidak mendukung getar. |
| Jeda otomatis | sakelar | `gameplay.autoPause`. Keterangan: "Jeda saat aplikasi pindah ke latar belakang." |
| Efek suara ketukan | sakelar | `gameplay.hitSounds`. Keterangan: "Selalu mati untuk lagu Spotify." |

### Kontrol (pengaturan tombol)

| Kontrol | Perilaku |
| --- | --- |
| Pilihan "4 lajur" dan "5 lajur" | Menentukan daftar tombol yang tampil di bawahnya. |
| Baris tombol lajur (simbol lajur, nama lajur, tombol sekarang) | Ketuk membuka "Tekan tombol untuk lajur {n}. Tekan Esc untuk batal." lalu `input.captureNextKey()`. Bila tombol sudah dipakai aksi lain: "Tombol {tombol} sudah dipakai {aksi}. Tukar?" [Tukar] [Batal]. |
| Baris "Skill" dan "Jeda" | Sama, masing-masing dua tombol. |
| Bagian Gamepad | Sama untuk tombol gamepad: "Tekan tombol gamepad untuk lajur {n}." Tampil "Belum ada gamepad tersambung" bila tidak ada. |
| Mode kidal | sakelar, `controls.leftHanded`. Keterangan: "Urutan lajur dibalik, kanan ke kiri." |
| Zona sentuh | "Di bawah gerbang" atau "Seluruh tinggi kolom", `controls.touchZone`. |
| Tombol "Kembalikan ke bawaan" | Konfirmasi "Kembalikan semua tombol ke bawaan?" [Kembalikan] [Batal]. |

### Audio

| Kontrol | Nilai | Perilaku |
| --- | --- | --- |
| Volume musik | 0 sampai 100% | `audio.music`, langsung terdengar. |
| Volume efek | 0 sampai 100% | `audio.sfx`, memutar efek "pilih" saat dilepas. |
| Offset audio | -300 sampai +300 ms, langkah 1 | `audio.audioOffsetMs`. Teks nilai "+38 ms". |
| Offset visual | -300 sampai +300 ms, langkah 1 | `audio.visualOffsetMs`. |
| Tombol "Kalibrasi" | tidak ada | Ke layar Kalibrasi. |

Keterangan di bawah offset: "Pakai headset Bluetooth? Jalankan kalibrasi dengan headset itu, karena jedanya berbeda dari speaker HP."

### Grafis

| Kontrol | Nilai | Perilaku |
| --- | --- | --- |
| Kualitas | Otomatis, Rendah, Sedang, Tinggi | `graphics.quality` |
| Batas FPS | 30, 60, Tanpa batas | `graphics.fpsCap` |
| Efek kilat | sakelar | `graphics.flashes`. Keterangan: "Kilatan cahaya besar di panggung Badai Listrik dan saat skill aktif." |
| Kurangi gerakan | Ikuti sistem, Ya, Tidak | `graphics.reducedMotion`. Keterangan: "Mematikan denyut kamera, kilat, dan gerak latar." |
| Tampilkan FPS | sakelar | `graphics.showFps` |

### Tampilan

| Kontrol | Nilai | Perilaku |
| --- | --- | --- |
| Simbol lajur | sakelar | `display.colorblindGlyphs`. Pratinjau lima kristal dengan simbolnya di bawah sakelar. Keterangan: "Menampilkan simbol di setiap nada, membantu bila warna lajur sulit dibedakan." |
| Ukuran HUD | 80% sampai 120%, langkah 10% | `display.hudScale` (0,8 sampai 1,25, [02-DESAIN-GAME.md](02-DESAIN-GAME.md) bagian 16.5) |

### Akun dan Koneksi

```text
Potret
+--------------------------------+
| < Pengaturan  Akun dan Koneksi |
| Profil                         |
|  Nama pemain [Ahmad______]     |
|                                |
| Spotify                        |
|  Tersambung sebagai {nama}     |
|  [Putuskan sambungan]          |
|  Pemutar  [Otomatis][Browser]  |
|           [Spotify Connect]    |
|  Sinkron adaptif      [Nyala]  |
|  Client ID [______________]    |
|                                |
|  Tentang risiko Spotify        |
|  paragraf 1, paragraf 2        |
|  [Baca Kebijakan Developer     |
|   Spotify]                     |
|                                |
| Layanan lain                   |
|  YouTube Music   Segera hadir  |
|  Masuk dengan Google           |
|                  Segera hadir  |
|  Masuk dengan GitHub           |
|                  Segera hadir  |
+--------------------------------+
```

| Kontrol | Perilaku |
| --- | --- |
| Isian "Nama pemain" | Disimpan ke profil saat fokus lepas atau Enter. Aturan sama dengan layar Profil baru. |
| Tombol "Sambungkan Spotify" (bila belum tersambung) | Ke layar Spotify bagian Sambungkan. |
| Teks akun (bila tersambung) | "Tersambung sebagai {nama tampilan}". Jenis langganan tidak ditampilkan, karena aplikasi tier Personal tidak menerima data itu dari Spotify ([05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md) bagian 2.5). |
| Tombol "Putuskan sambungan" | Dialog konfirmasi: "Putuskan Spotify? Token login dan profil Spotify dihapus dari perangkat ini.", kotak centang "Hapus juga persiapan ketukan ({n} lagu)" (awalnya tercentang), tautan "Cabut izin di akun Spotify" yang membuka `https://www.spotify.com/account/apps/` lewat `platform.openExternal`, lalu tombol [Putuskan] [Batal]. Putuskan memanggil `spotify.disconnect()`, dan bila kotak dicentang juga menghapus semua data `spotifyPrep`. |
| Pilihan "Pemutar" | Otomatis, Browser ini, Spotify Connect. `spotify.preferredPlayer`. "Browser ini" tidak tampil di HP dan aplikasi native. |
| Sakelar "Sinkron adaptif" | `spotify.adaptiveSync`. Keterangan: "Menggeser waktu sedikit demi sedikit mengikuti ketukanmu. Sebaiknya tetap menyala." |
| Isian "Client ID" | `spotify.clientIdOverride`. Kosong berarti memakai Client ID dari build. Keterangan: "Isi hanya bila kamu membuat aplikasi sendiri di Spotify Developer Dashboard." |
| Tombol "Baca Kebijakan Developer Spotify" | `platform.openExternal('https://developer.spotify.com/policy')`. |
| Baris YouTube Music, Masuk dengan Google, Masuk dengan GitHub | Teks dengan label "Segera hadir". Bukan tombol, tidak bisa difokus atau ditekan. |

Catatan risiko Spotify, tampil selalu di kategori ini, baik sudah tersambung maupun belum:

| Elemen | Teks |
| --- | --- |
| Judul | Tentang risiko Spotify |
| Paragraf 1 | Kebijakan Developer Spotify melarang aplikasi pihak ketiga membuat game (butir III.2) dan menyinkronkan rekaman lagu dengan visual (butir III.6). Fantastic Beat tetap tersambung ke Spotify untuk pemakaian pribadi pemiliknya dan paling banyak lima teman dekat yang didaftarkan, atas keputusan pemilik aplikasi. Akibatnya, Spotify bisa menonaktifkan akses aplikasi ini kapan saja, dan tab Spotify akan berhenti bekerja. Lagu bawaan, lagu lokal, rekor, dan simpananmu tidak terpengaruh. |
| Paragraf 2 | Audio Spotify tidak pernah diunduh, direkam, atau dianalisis. Efek suara game dimatikan selama lagu Spotify diputar. |
| Tombol | Baca Kebijakan Developer Spotify |

Teks ini mengacu ke [Kebijakan Developer Spotify](https://developer.spotify.com/policy) versi "Effective as of 7 January, 2027". Bila kebijakan berubah, perbarui teks ini dan [05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md) bersamaan.

### Data

| Kontrol | Perilaku |
| --- | --- |
| Ringkasan | "Lagu lokal: {n} . Simpanan: {n} . Persiapan Spotify: {n}". Bila `navigator.storage.estimate()` tersedia: "Ruang terpakai sekitar {MB} MB". |
| Tombol "Ekspor cadangan" | `storage.exportAll()` lalu `platform.shareText('fantastic-beat-cadangan-{tanggal}.json', ...)`. Keterangan: "Cadangan berisi profil, pengaturan, rekor, simpanan, dan analisis. Audio lagu lokal tidak ikut." |
| Tombol "Impor cadangan" | Pilih berkas JSON, konfirmasi "Impor cadangan ini? Data yang sama di perangkat ini diganti dengan isi cadangan." lalu `storage.importAll`. Berkas rusak: "Berkas ini bukan cadangan Fantastic Beat yang utuh. Data lamamu tidak diubah." |
| Tombol "Hapus semua data" (Koral) | Konfirmasi "Hapus semua data Fantastic Beat di perangkat ini? Profil, pengaturan, lagu lokal, rekor, simpanan, dan login Spotify dihapus. Ini tidak bisa dibatalkan." [Hapus semua data] [Batal]. Setelah itu aplikasi kembali ke Peringatan fotosensitif. |

## 12. Kalibrasi offset audio dan visual

| Hal | Isi |
| --- | --- |
| Tujuan | Mengukur jeda audio perangkat dan headset (offset audio), lalu menyamakan gambar nada dengan bunyi (offset visual). |
| Masuk | Dari Pengaturan > Audio. |
| Keluar | "Simpan" atau "Batal", kembali ke Pengaturan > Audio. |

Dua langkah berurutan. Klik berasal dari `audio.createMetronome()` pada 100 BPM.

### Tata letak layar kalibrasi

```text
Potret: langkah audio                 Lanskap dan desktop: langkah visual
+------------------------------+      +--------------------------------------------+
| < Audio   Kalibrasi  1 dari 2|      | < Audio   Kalibrasi                2 dari 2|
| Ketuk mengikuti bunyi klik.  |      |  Geser sampai kristal menyentuh gerbang    |
| Abaikan 4 klik pertama.      |      |  tepat saat klik terdengar.                |
|                              |      |                                            |
| Ketukan 9 dari 16            |      |        jalur 3D satu lajur, satu kristal   |
| Offset sementara +36 ms      |      |        per ketukan                         |
|                              |      |                                            |
| +--------------------------+ |      |  Offset visual  [-----|-----]  -12 ms      |
| |                          | |      |                                            |
| |     area ketuk besar     | |      |  [Kembali ke langkah 1]   [Simpan]  [Batal]|
| |         Ketuk            | |      +--------------------------------------------+
| +--------------------------+ |
| [Ulangi]           [Batal]   |
+------------------------------+
```

### Kontrol dan perilaku layar kalibrasi

| Kontrol | Perilaku |
| --- | --- |
| Tombol "Mulai" (langkah 1) | Memutar klik. Setelah 4 klik pertama, 16 ketukan dicatat. |
| Area "Ketuk" | Ketukan, klik, Spasi, atau tombol lajur mana pun. Waktu ketukan dibandingkan dengan `metronome.clickTimesPerfMs()`. |
| Hasil langkah 1 | Rata-rata selisih setelah membuang ketukan yang menyimpang lebih dari 3 kali MAD. Simpangan baku di atas 40 ms: "Ketukanmu belum rata. Coba ulangi dengan tenang." |
| Tombol "Ulangi" | Mengulang langkah yang sedang berjalan. |
| Slider "Offset visual" (langkah 2) | -300 sampai +300 ms, langkah 1. Kristal pada jalur langsung bergeser. |
| Tombol "Simpan" | Menyimpan `audio.audioOffsetMs` dan `audio.visualOffsetMs`. |
| Tombol "Batal" | Keluar tanpa menyimpan. Nilai lama tetap. |

### Teks di layar kalibrasi

| Elemen | Teks |
| --- | --- |
| Judul | Kalibrasi |
| Langkah | {n} dari 2 |
| Petunjuk sebelum mulai | Pakai speaker atau headset yang biasa kamu pakai bermain. Ketuk mengikuti bunyi klik. Abaikan 4 klik pertama. |
| Tombol | Mulai |
| Progres | Ketukan {n} dari 16 |
| Nilai sementara | Offset sementara {nilai} ms |
| Area ketuk | Ketuk |
| Hasil | Offset audio: {nilai} ms |
| Petunjuk langkah 2 | Geser sampai kristal menyentuh gerbang tepat saat klik terdengar. |
| Label slider | Offset visual |
| Tombol | Lanjut ke langkah 2, Kembali ke langkah 1, Simpan, Batal, Ulangi |
| Galat audio | pesan `audio-terkunci` dan tombol "Coba lagi" |

Kalibrasi tidak memakai kilatan area besar. Kristal dan gerbang menyala hanya di lajurnya.

## 13. Spotify

Layar Spotify terdiri dari tiga bagian yang masing-masing bisa dibuka sendiri: Sambungkan, Pilih perangkat (dialog), dan Persiapan ketukan.

### Sambungkan

| Hal | Isi |
| --- | --- |
| Tujuan | Login Spotify dengan PKCE setelah pemain membaca catatan risiko. |
| Masuk | Tab Spotify saat belum tersambung, tombol "Sambungkan Spotify" di Pengaturan. |
| Keluar | Login berhasil: kembali ke tab Spotify (tersambung). Batal: kembali ke layar asal. |

```text
Potret                                Lanskap dan desktop
+------------------------------+      +--------------------------------------------+
| < Pustaka   Spotify          |      | < Pustaka   Spotify                        |
| Main dengan lagu Spotify-mu  |      |  Main dengan lagu Spotify-mu               |
| Butuh akun Spotify Premium   |      |  isi dan catatan risiko dalam panel 560px  |
| dan email yang sudah         |      |                                            |
| didaftarkan pemilik aplikasi.|      |  [Saya mengerti, sambungkan Spotify]       |
|                              |      |                                            |
| Tentang risiko Spotify       |      +--------------------------------------------+
| paragraf 1, paragraf 2       |
|                              |
| [Saya mengerti, sambungkan   |
|  Spotify]                    |
+------------------------------+
```

| Elemen | Teks atau perilaku |
| --- | --- |
| Judul | Main dengan lagu Spotify-mu |
| Isi | Butuh akun Spotify Premium dan email yang sudah didaftarkan pemilik aplikasi. Lagu diputar oleh Spotify, dan nada mengikuti ketukan yang kamu ketuk sendiri di layar persiapan. |
| Catatan risiko | Sama persis dengan catatan risiko di Pengaturan > Akun dan Koneksi. |
| Tombol "Saya mengerti, sambungkan Spotify" | `spotify.connect()`: redirect di web, Custom Tabs di Android, dan jendela login sistem (`ASWebAuthenticationSession`) di iOS. iOS menampilkan dialog sistem "Fantastic Beat ingin memakai spotify.com untuk masuk" sebelum halaman login. |
| Memuat (kembali dari redirect) | "Menyelesaikan login Spotify" |
| Galat | pesan `spotify-login` atau varian akun belum terdaftar, dengan tombol [Coba lagi]. Status Premium belum diketahui di sini; galat `spotify-premium` baru muncul saat lagu pertama diputar. |

### Pilih perangkat (dialog)

| Elemen | Teks atau perilaku |
| --- | --- |
| Judul | Putar di mana? |
| Baris "Browser ini" | Hanya bila `canUseBrowserPlayer()`. Keterangan: "Spotify diputar langsung di tab ini." |
| Baris perangkat | `spotify.devices()`: nama, jenis, "Aktif" bila sedang aktif. Perangkat `isRestricted` tampil redup dengan "Tidak bisa dikendalikan". |
| Tombol "Muat ulang" | Membaca ulang daftar perangkat. |
| Tombol "Buka Spotify" | `spotify.openSpotifyApp()`. Bila aplikasi Spotify tidak terpasang, label menjadi "Pasang Spotify" dan tombol membuka `https://open.spotify.com/` di browser sistem ([05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md) bagian 2.21). |
| Kosong | Tidak ada perangkat Spotify yang aktif. Buka aplikasi Spotify, putar lagu apa saja sebentar, lalu ketuk Muat ulang. |
| Memuat | Mencari perangkat Spotify |
| Galat | pesan dari tabel galat, [Coba lagi] |

Pilihan perangkat diingat sampai aplikasi ditutup.

### Persiapan ketukan

| Hal | Isi |
| --- | --- |
| Tujuan | Mendapatkan BPM dan ketukan pertama dari ketukan pemain, tanpa menganalisis audio Spotify. |
| Masuk | Dari Main atau "Siapkan ketukan" di Detail lagu Spotify. |
| Keluar | "Simpan" ke Detail lagu dengan status siap. "Batal" ke Detail lagu tanpa perubahan. |

```text
Potret                                Lanskap dan desktop
+------------------------------+      +--------------------------------------------+
| < Detail   Persiapan ketukan |      | < Detail   Persiapan ketukan               |
| {judul} . di {perangkat}     |      | {judul} . di {perangkat}                   |
| Ketukan per birama [4] [3]   |      | Ketukan 23        | +--------------------+ |
|                              |      | BPM 118,2         | |                    | |
| Ketukan 23   BPM 118,2       |      | Stabil            | |   area ketuk       | |
| Stabil                       |      | Perkiraan geser   | |   Ketuk            | |
| Perkiraan geser di akhir     |      | 0,4 s             | |                    | |
| lagu: 0,4 s                  |      |                   | +--------------------+ |
| +--------------------------+ |      | [Ulangi] [Simpan] [Batal]                  |
| |                          | |      | Cara lain: berkas lokal . paket chart .   |
| |     area ketuk besar     | |      |  BPM sendiri                               |
| |         Ketuk            | |      +--------------------------------------------+
| +--------------------------+ |
| [Ulangi] [Simpan]  [Batal]   |
| Cara lain                    |
+------------------------------+
```

| Kontrol | Perilaku |
| --- | --- |
| Pilihan "Ketukan per birama" | 4 (default) atau 3. Menjadi `beatsPerBar`. |
| Tombol "Putar dan mulai" | Memutar lagu dari awal di perangkat terpilih. Area ketuk aktif. |
| Area "Ketuk" | Ketukan, klik, Spasi, atau tombol lajur mana pun. Setiap ketukan memanggil `charts.estimateTempoFromTaps` dan memperbarui angka. Tanpa getar, sesuai aturan getar di [02-DESAIN-GAME.md](02-DESAIN-GAME.md) bagian 16.1. |
| Angka | Ketukan, BPM (satu desimal), Stabil atau Belum stabil (`stabilityMs` di bawah 30), perkiraan geser di akhir lagu (rumus di [06-PIPELINE-BEATMAP.md](06-PIPELINE-BEATMAP.md) bagian 8.2). |
| Tombol "Ulangi" | Menghapus ketukan, memutar ulang lagu dari awal. |
| Tombol "Simpan" | Aktif setelah 8 ketukan. Bila belum stabil, konfirmasi dulu. Menyimpan `SpotifyPrep` dengan `source: 'ketuk'` dan menghentikan lagu. |
| Tombol "Batal" | Menghentikan lagu, tidak menyimpan. |
| "Cara lain": "Pakai berkas lokal lagu yang sama" | Pilih berkas, analisis seperti lagu lokal, lalu 8 ketukan untuk menyamakan awal lagu (`source: 'pasangan-lokal'`). Bila durasi berkas berbeda lebih dari 2 detik dari lagu Spotify, atau BPM hasil ketukan berbeda lebih dari 1% dari BPM analisis, tampil peringatan versi berbeda ([06-PIPELINE-BEATMAP.md](06-PIPELINE-BEATMAP.md) bagian 8.4). |
| "Cara lain": "Impor paket chart" | Pilih berkas `.fbpack.json`, lalu 8 ketukan untuk menyamakan awal lagu (`source: 'impor'`). |
| "Cara lain": "Masukkan BPM sendiri" | Isian BPM (40 sampai 250, satu desimal), lalu minimal 4 ketukan untuk menentukan ketukan pertama (`source: 'manual'`). |

| Elemen | Teks |
| --- | --- |
| Judul | Persiapan ketukan |
| Petunjuk sebelum mulai | Lagu diputar dari awal di {perangkat}. Ketuk setiap ketukan, mulai dari hitungan pertama birama. Minimal 8 ketukan. Sekitar 32 ketukan membuat nada tetap pas sampai akhir lagu. |
| Tombol | Putar dan mulai |
| Angka | Ketukan {n}, BPM {bpm}, Perkiraan geser di akhir lagu: {detik} s |
| Status | Stabil / Belum stabil |
| Konfirmasi belum stabil | Ketukanmu belum stabil, jadi nada bisa bergeser dari lagu. Tetap simpan? [Simpan] [Ketuk lagi] |
| Catatan | Nada untuk lagu Spotify mengikuti ketukan, bukan melodi atau bass lagu. |
| Peringatan versi berbeda (pasangan berkas lokal) | Berkas ini mungkin versi lain dari lagu di Spotify, karena durasi atau temponya berbeda. Nada bisa bergeser dari lagu. Tetap pakai berkas ini? [Tetap pakai] [Pilih berkas lain] |
| Galat | pesan dari tabel galat; `spotify-tanpa-perangkat` membuka dialog Pilih perangkat. |

Bila Simpan ditekan sebelum 8 ketukan, tombol masih nonaktif dan keterangan di bawahnya: "Butuh {8 - n} ketukan lagi."

## 14. Muat permainan

| Hal | Isi |
| --- | --- |
| Tujuan | Melanjutkan permainan dari slot Otomatis atau slot 1 sampai 3. |
| Masuk | Dari "Lanjutkan permainan tersimpan" di Menu utama, dari "Muat permainan" di menu jeda. |
| Keluar | Muat ke Persiapan lagu (lalu Permainan dengan hitung mundur). Kembali ke layar asal. |

```text
Potret                                Lanskap dan desktop
+------------------------------+      +--------------------------------------------+
| < Menu   Muat permainan      |      | < Menu   Muat permainan                    |
| Otomatis                     |      |  Otomatis   Orbit Neon . Sedang . 4 lajur  |
| Orbit Neon . Sedang . 4 lajur|      |             1.12 dari 1.50 . 5 menit lalu  |
| 1.12 dari 1.50 . 5 menit lalu|      |                          [Muat]  [Hapus]   |
| [Muat]              [Hapus]  |      |  Slot 1     Kosong                         |
| Slot 1                       |      |  Slot 2     Badai Listrik . Sulit . 5 lajur|
| Kosong                       |      |  Slot 3     Kosong                         |
| Slot 2 ...                   |      |  daftar maks 720px di tengah               |
+------------------------------+      +--------------------------------------------+
```

| Kontrol | Perilaku |
| --- | --- |
| Tombol "Muat" | Memeriksa sumber lagu: bawaan selalu ada; lokal harus masih tersimpan; Spotify harus tersambung dan persiapan ketukannya ada. Lalu `session.restore(snapshot)`, sesi ditandai dibantu. |
| Tombol "Hapus" (`aria-label="Hapus simpanan {slot}"`) | Konfirmasi "Hapus simpanan di {slot}? Simpanan ini tidak bisa dikembalikan." |

| Status | Teks |
| --- | --- |
| Kosong | Belum ada permainan tersimpan. Simpan dari menu jeda saat bermain. |
| Memuat | Memuat simpanan |
| Galat lagu lokal hilang | Lagu {judul} sudah tidak ada di perangkat ini. Simpanan ini tidak bisa dimuat. |
| Galat Spotify | Simpanan ini memakai lagu Spotify. Sambungkan Spotify dulu. [Sambungkan Spotify] |
| Galat simpanan rusak | Simpanan ini rusak dan tidak bisa dimuat. [Hapus] |

Slot Otomatis diisi checkpoint otomatis dan tidak bisa ditimpa manual.

## 15. Tentang dan kredit

| Hal | Isi |
| --- | --- |
| Tujuan | Versi, kredit, lisensi font dan pustaka, atribusi Spotify. |
| Masuk | Dari Menu utama. |
| Keluar | Kembali ke Menu utama. |

```text
Potret                                Lanskap dan desktop
+------------------------------+      +--------------------------------------------+
| < Menu   Tentang             |      | < Menu   Tentang                           |
| Fantastic Beat v0.1.0        |      |  teks satu kolom, lebar maks 640px         |
| "Pratinjau Pertama"          |      |                                            |
| paragraf                     |      |                                            |
| Lagu bawaan                  |      |                                            |
| Huruf                        |      |                                            |
| Spotify                      |      |                                            |
| Data dan privasi             |      |                                            |
| Pustaka sumber terbuka       |      |                                            |
| [Kode sumber di GitHub]      |      |                                            |
+------------------------------+      +--------------------------------------------+
```

| Elemen | Teks atau perilaku |
| --- | --- |
| Judul | Fantastic Beat v0.1.0 "Pratinjau Pertama" |
| Paragraf | Game ritme 3D buatan Ahmad untuk dimainkan bersama teman dekat. Kode berlisensi MIT. |
| Lagu bawaan | Lima lagu bawaan disusun dan disintesis oleh kode Fantastic Beat. Artis: Fantastic Beat. |
| Huruf | Chakra Petch oleh Cadson Demak dan Plus Jakarta Sans oleh Tokotype, keduanya berlisensi SIL Open Font License 1.1. |
| Spotify | Logo Spotify sesuai panduan merek Spotify, dan teks: "Lagu Spotify diputar oleh Spotify. Fantastic Beat tidak terafiliasi dengan Spotify." |
| Data dan privasi | Semua data Fantastic Beat tersimpan di perangkat ini. Bila Spotify tersambung, token login Spotify dan persiapan ketukan per lagu juga disimpan di sini. Hapus lewat Putuskan sambungan di Pengaturan > Akun dan Koneksi, atau Hapus semua data di Pengaturan > Data. |
| Pustaka sumber terbuka | Daftar nama dan lisensi dari build (Three.js, Preact, idb, Capacitor, dan lainnya), dibuat otomatis di T03 atau T18. |
| Tombol "Kode sumber di GitHub" | `platform.openExternal('https://github.com/ahmadngiliyun00/fantastic-beat')` |

Tidak ada status kosong, memuat, atau galat: semua isi statis.

## Tutorial

Tutorial dibangun di T15 dengan lagu Langkah Pertama, memakai HUD layar Permainan ditambah kotak petunjuk di atas jalur. Urutan langkah ada di [02-DESAIN-GAME.md](02-DESAIN-GAME.md). Teks petunjuknya:

| Langkah | Teks petunjuk |
| --- | --- |
| 1. Pengenalan | Ini jalur nada. Kristal datang dari kejauhan menuju gerbang. |
| 2. Demonstrasi | Ketuk saat kristal menyentuh gerbang. |
| 3. Coba sendiri | Giliranmu. Ketuk 8 kristal berikutnya. (setelah berhasil: Bagus, lanjutkan) |
| 4. Nada hold | Kristal berekor: tekan saat kepalanya sampai, tahan sampai ekornya habis. |
| 5. Pengali dan energi | Combo menaikkan pengali. Saat bola energi penuh, ketuk bola itu untuk memakai skill. |
| 6. Selesai | Kamu siap. Coba Orbit Neon di tingkat Mudah. |

Kontrol tutorial: tombol "Lewati tutorial" di kanan atas selama tutorial (konfirmasi "Lewati tutorial? Kamu bisa membukanya lagi dari menu."), serta dua tombol di langkah 6: "Main Orbit Neon" yang membuka Detail lagu Orbit Neon dengan tingkat Mudah terpilih, dan "Ke menu" yang membuka Menu utama. Petunjuk keyboard menyebut tombol yang sedang terpasang, contoh "Tekan D, F, J, atau K".

## Alur lengkap

### Pembukaan pertama

1. Aplikasi dibuka. Belum ada profil, jadi Peringatan fotosensitif tampil.
2. Pemain memilih "Matikan efek kilat dan lanjut" atau "Lanjut dengan efek kilat". Pilihan tersimpan.
3. Judul tampil. Ketukan pertama membuka kunci audio.
4. Profil baru: pemain mengisi nama dan menekan Simpan nama.
5. Tawaran tutorial. "Mulai tutorial" menjalankan enam langkah tutorial, lalu Detail lagu Orbit Neon atau Menu utama, sesuai tombol yang dipilih di langkah 6. "Lewati, ke menu" ke Menu utama.
6. Pembukaan berikutnya langsung ke Judul, lalu Menu utama.

### Main lagu bawaan

1. Menu utama, Main.
2. Pustaka, tab Bawaan, ketuk Planet Xylo.
3. Detail lagu: pilih Sedang dan 4 lajur, tekan Main.
4. Persiapan lagu: Membuat audio, Menyusun nada, Siap.
5. Permainan: "Siap?", lead-in, lalu nada pertama. Checkpoint otomatis tersimpan di setiap awal bagian.
6. Lagu selesai, Hasil. Rekor disimpan bila lebih tinggi.
7. "Main lagi" memakai audio dan chart yang sudah siap, atau "Ke pustaka".

### Impor lagu lokal

1. Pustaka, tab Lokal, "Tambah lagu".
2. Pemilih berkas sistem terbuka. Pemain memilih berkas MP3, M4A, atau WAV.
3. Dialog Info lagu: judul terisi nama berkas, artis opsional. "Analisis lagu".
4. Berkas didekode. Bila gagal: galat `audio-format` di dialog.
5. Persiapan lagu dengan tahap analisis. Hasil disimpan (`addLocalSong`, `putAnalysis`).
6. Detail lagu untuk lagu itu. Main berjalan seperti lagu bawaan, dan main berikutnya memakai analisis tersimpan.
7. Bila penyimpanan penuh di langkah 5: galat `penyimpanan-penuh` dengan tautan ke tab Lokal, tempat lagu lokal lama bisa dihapus.

### Sambungkan Spotify, persiapan ketukan, lalu main

1. Pustaka, tab Spotify. Bila Client ID belum ada: petunjuk pengaturan, alur berhenti.
2. Layar Sambungkan: pemain membaca catatan risiko, lalu "Saya mengerti, sambungkan Spotify".
3. Halaman login Spotify (web) atau browser sistem (Android, iOS). Setelah setuju, Spotify kembali ke Fantastic Beat lewat redirect atau `fantasticbeat://spotify-callback`.
4. "Menyelesaikan login Spotify". Akun belum terdaftar: varian `spotify-login` untuk akun belum terdaftar. Status Premium belum diketahui di tahap ini.
5. Tab Spotify tersambung. Pemain memilih lagu dari Lagu disukai, Playlist, atau Cari.
6. Detail lagu: "Persiapan ketukan: belum ada". Bila belum ada perangkat terpilih, dialog Pilih perangkat. Di HP, pemain membuka aplikasi Spotify dulu bila daftar kosong.
7. Persiapan ketukan: "Putar dan mulai", ketuk minimal 8 kali (lebih baik sekitar 32), "Simpan". Ini pemutaran pertama, jadi bila Spotify menolak memutar dari akun itu, galat `spotify-premium` pertama kali muncul di sini.
8. Kembali ke Detail lagu: "Persiapan ketukan: siap, {bpm} BPM dari {n} ketukan". Tekan Main.
9. Persiapan lagu: Menyambungkan pemutar, Memulai pemutaran, Menyusun nada. Bila Spotify menolak memutar (event SDK `account_error` atau 403 dari endpoint pemutar), tahap Memulai pemutaran ditandai gagal dengan galat `spotify-premium`.
10. Permainan dengan toleransi Santai dan efek suara mati. Bila pemutaran ditolak di tengah lagu, permainan dijeda dengan galat `spotify-premium`. "Menyamakan waktu dengan Spotify" selama 3 detik pertama. Sinkron adaptif berjalan bila menyala.
11. Hasil. Persiapan ketukan tersimpan, jadi main berikutnya melewati langkah 6 dan 7.

### Jeda, simpan, dan muat

1. Saat bermain, pemain menekan tombol jeda (atau Escape, P, Start).
2. Menu jeda: "Simpan permainan", pilih Slot 2. Slot berisi: konfirmasi Timpa.
3. "Tersimpan di slot 2." Pemain memilih "Keluar ke pustaka" dan mengonfirmasi.
4. Kemudian, di Menu utama tampil "Lanjutkan permainan tersimpan". Pemain membukanya.
5. Muat permainan: Slot 2, "Muat".
6. Persiapan lagu menyiapkan audio dan chart lagu itu.
7. Permainan dengan hitung mundur 3, 2, 1. Audio mulai 2 detik sebelum titik simpan. Hasil akhir ditandai "dibantu".

### Gagal lalu lanjut dari checkpoint

1. Daya Panggung habis di tengah bagian 4 (Tanpa gagal mati).
2. Permainan berhenti, lapisan "Panggung padam" tampil.
3. "Lanjut dari checkpoint": snapshot dari awal bagian 4 dipulihkan, termasuk Daya Panggung saat itu.
4. Hitung mundur 3, 2, 1, main dari awal bagian 4. Sesi ditandai dibantu.
5. Bila gagal lagi, pilihan sama muncul lagi. "Lihat hasil" ke Hasil dengan peringkat Gagal.

### Pengaturan dan kalibrasi

1. Menu utama, Pengaturan, Audio.
2. "Kalibrasi". Langkah 1: "Mulai", ketuk mengikuti klik sampai 16 ketukan tercatat. Hasil: "Offset audio: +38 ms".
3. "Lanjut ke langkah 2". Pemain menggeser Offset visual sampai kristal menyentuh gerbang tepat saat klik terdengar.
4. "Simpan". Kembali ke Pengaturan > Audio, nilai baru tampil di slider offset.
5. Pemain pindah ke Grafis, mematikan Efek kilat. Perubahan langsung tersimpan.
6. Saat bermain, Pengaturan cepat di menu jeda bisa menggeser Offset audio tanpa keluar dari lagu.
