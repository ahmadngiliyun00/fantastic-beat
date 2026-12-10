# Visi dan lingkup

Dokumen ini merangkum untuk siapa Fantastic Beat dibuat, apa yang masuk ke rilis pertama v0.1.0 "Pratinjau Pertama", apa yang ditunda, dan bagaimana keberhasilan v0.1 diuji. Sumbernya adalah brief keputusan pemilik proyek tanggal 2026-12-09. Aturan main ada di [02-DESAIN-GAME.md](02-DESAIN-GAME.md), arah visual di [../DESIGN.md](../DESIGN.md), dan rencana setelah v0.1 di [07-ROADMAP-DAN-RISIKO.md](07-ROADMAP-DAN-RISIKO.md). Fakta tentang layanan dan platform pihak ketiga diberi tautan sumber di dokumen rujukannya, dan ringkasan risetnya ada di [RISET.md](RISET.md).

## 1. Visi

Fantastic Beat adalah game ritme 3D orisinal bergenre jalur nada. Kristal nada meluncur di jalur bercahaya menuju gerbang, dan pemain mengetuk lajur yang sesuai tepat saat kristal tiba. Panggungnya luar angkasa elektrik: orbit dengan planet bercincin, planet asing berkristal dengan penonton alien, dan awan badai yang menyambar mengikuti ketukan.

Game ini dibuat untuk Ahmad dan teman dekatnya, terutama untuk dimainkan di HP. Lagunya berasal dari tiga tempat: lima lagu orisinal bawaan, lagu dari perangkat pemain sendiri, dan lagu dari akun Spotify. Kata "download" dalam visi awal Ahmad diterjemahkan sebagai persiapan lagu: lagu bawaan dirender, lagu lokal dianalisis, dan lagu Spotify disiapkan lewat ketukan pemain. Hasilnya disimpan agar permainan berikutnya langsung siap. Audio Spotify tidak pernah diunduh.

Referensi yang Ahmad kirim (tangkapan layar Guitar Hero 2 dan 3, game gitar mobile dengan target cincin neon, osu!mania 4K, game 7 tombol, dan lembar tab gitar) hanya dipakai untuk memahami mekanik genre. Nama, logo, karakter, urutan warna fret, meteran, dan tampilan game lain tidak ditiru. Rinciannya ada di [02-DESAIN-GAME.md](02-DESAIN-GAME.md) bagian 18 dan [../DESIGN.md](../DESIGN.md) bagian Orisinalitas.

## 2. Pemain

| Pemain | Yang diketahui | Akibat untuk desain |
| --- | --- | --- |
| Ahmad, pemilik proyek | Memakai iPhone 12 dan berlangganan Spotify Student Premium. Membangun aplikasi iOS di Mac dengan Xcode. | iPhone 12 menjadi perangkat acuan kinerja dan tata letak. Akun Spotify Ahmad menjadi pemilik aplikasi Spotify. |
| Teman dekat | Jumlah dan perangkatnya belum didata. Mereka bisa bermain lewat web, APK Android, atau iPhone yang dipasangi lewat Xcode. | Semua fitur inti harus jalan tanpa Spotify. Paling banyak lima teman bisa memakai Spotify (bagian 6.2). |

Pemain diperlakukan sebagai pemain kasual. Teks yang tampil ke pemain memakai sapaan "kamu", singkat, dan tanpa kata pemasaran ([../DESIGN.md](../DESIGN.md) bagian Suara teks).

## 3. Pilar desain

Setiap fitur baru diuji terhadap lima pilar ini. Fitur yang melanggar salah satunya perlu keputusan pemilik proyek.

| Pilar | Artinya | Contoh akibat |
| --- | --- | --- |
| HP dulu | Layar sentuh dan layar potret adalah kasus utama. Desktop dan keyboard tetap didukung penuh. | Zona sentuh lajur selebar kolom, target sentuh minimal 48 px, HUD potret punya tata letak sendiri. |
| Tepat terhadap bunyi | Tekanan dinilai terhadap waktu audio yang benar-benar terdengar, bukan terhadap frame. | Model waktu di [04-ARSITEKTUR.md](04-ARSITEKTUR.md) bagian 4, kalibrasi offset audio dan visual, sumber Spotify ditandai "perkiraan". |
| Lagu milik pemain | Pemain bisa memainkan lagu yang ia dengar sehari-hari, bukan hanya lagu bawaan. | Analisis lagu lokal di perangkat, persiapan ketukan untuk lagu Spotify, generator chart yang mengikuti pola bass. |
| Orisinal dan kosmik | Mekanik genre boleh dipakai, tampilan dan nama harus milik Fantastic Beat. | Kristal heksagon, warna lajur dingin ke hangat dengan simbol, Energi Fantastis dan Daya Panggung, panggung luar angkasa. |
| Jujur dan aman | Risiko dan batasan ditulis apa adanya, dan permainan aman untuk pemain yang peka kilatan. | Catatan risiko Spotify di Pengaturan, peringatan fotosensitif, kilatan area besar paling banyak 3 per detik. |

## 4. Lingkup v0.1

### 4.1 Yang masuk

| Area | Isi v0.1 | Rujukan |
| --- | --- | --- |
| Lagu bawaan | Lima lagu orisinal yang disintesis kode: Langkah Pertama, Orbit Neon, Planet Xylo, Badai Listrik, Hujan Meteor | [02-DESAIN-GAME.md](02-DESAIN-GAME.md) bagian 12 |
| Lagu lokal | Pilih berkas audio dari perangkat (MP3, M4A/AAC, WAV), analisis di Web Worker, simpan di IndexedDB | [05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md) bagian 5, [06-PIPELINE-BEATMAP.md](06-PIPELINE-BEATMAP.md) bagian 4 |
| Spotify | Login PKCE, pustaka lagu, persiapan ketukan, pemutar Web Playback SDK di browser desktop dan Spotify Connect di HP, catatan risiko di Pengaturan | [05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md) bagian 2 |
| Mode main | 4 lajur dan 5 lajur, empat tingkat (Mudah, Sedang, Sulit, Ahli), nada tap, hold, dan akor | [02-DESAIN-GAME.md](02-DESAIN-GAME.md) bagian 2, 3, 10 |
| Aturan main | Penilaian tiga toleransi, skor, combo, pengali sampai x4, akurasi, peringkat, Energi Fantastis, skill aktif, Daya Panggung, Tanpa gagal | [02-DESAIN-GAME.md](02-DESAIN-GAME.md) bagian 4 sampai 8 |
| Karakter dan gitar | Empat karakter dengan skill pasif dan aktif, empat gitar dengan stat, semuanya terbuka | [02-DESAIN-GAME.md](02-DESAIN-GAME.md) bagian 9 |
| Panggung 3D | Orbit Neon, Planet Xylo, Badai Listrik, dengan jalur dan latar 3D | [02-DESAIN-GAME.md](02-DESAIN-GAME.md) bagian 11 |
| Kontrol | Keyboard dengan pengaturan ulang tombol, sentuh multi-jari, gamepad, mode kidal | [02-DESAIN-GAME.md](02-DESAIN-GAME.md) bagian 2 |
| Alur permainan | Jeda, checkpoint otomatis, simpan dan muat 3 slot, latihan per bagian, jeda otomatis saat aplikasi ke latar belakang | [02-DESAIN-GAME.md](02-DESAIN-GAME.md) bagian 13 |
| Tutorial | Tutorial animasi enam langkah, ditawarkan pada pembukaan pertama setelah profil dibuat, bisa diulang dan dilewati | [02-DESAIN-GAME.md](02-DESAIN-GAME.md) bagian 14 |
| Layar | Lima belas layar dari peringatan fotosensitif sampai Tentang, HUD potret dan lanskap | [03-LAYAR-DAN-ALUR.md](03-LAYAR-DAN-ALUR.md) |
| Aksesibilitas | Peringatan fotosensitif, pembatas kilatan, simbol lajur untuk buta warna, kurangi gerakan, kalibrasi offset | [02-DESAIN-GAME.md](02-DESAIN-GAME.md) bagian 17 |
| Data | Rekor, profil, pengaturan, simpanan, ekspor dan impor cadangan, hapus semua data, semuanya di perangkat | [04-ARSITEKTUR.md](04-ARSITEKTUR.md) bagian 7 |
| Platform | Web di hosting milik pemilik (bisa dipasang ke layar utama dan main tanpa jaringan untuk lagu bawaan dan lokal), APK Android, aplikasi iOS lewat Xcode, IPA tanpa tanda tangan | [08-PANDUAN-INSTAL-DAN-RILIS.md](08-PANDUAN-INSTAL-DAN-RILIS.md) |

### 4.2 Yang tidak masuk

| Hal | Rencana | Alasan ditunda atau ditolak |
| --- | --- | --- |
| YouTube Music | v0.2 | Butuh pemutar video yang selalu terlihat dan keputusan pemilik soal aturan insentif YouTube ([05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md) bagian 4). Di v0.1 tab-nya hanya berlabel "Segera hadir". |
| Login Google dan GitHub | v0.2 | v0.1 tidak punya server. Login akun game butuh layanan autentikasi. |
| Simpanan awan dan papan skor teman | v0.2 | Bergantung pada login dan layanan data. |
| Mode Musik Luar | v0.2 | Alternatif patuh kebijakan yang ditawarkan untuk Spotify dan tidak dipilih untuk v0.1 (bagian 7). |
| Editor chart, impor MIDI dan tab gitar | v0.3 | Format impor belum diriset. |
| Analisis berbasis model (Basic Pitch, Demucs, Beat This!) | v0.3 | Berat untuk HP, dan lisensi bobot Demucs tidak jelas ([06-PIPELINE-BEATMAP.md](06-PIPELINE-BEATMAP.md) bagian 11.3). |
| Progres dan buka kunci | v0.3 | Semua karakter dan gitar terbuka di v0.1. |
| Musik berlisensi Creative Commons | setelah v0.2 | Catatan awal ada di [05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md) bagian 1.3. |
| Saran BPM dari layanan pihak ketiga | tidak direncanakan | Tidak ada layanan yang boleh dipakai untuk game, memberi fase ketukan, dan bisa dipanggil tanpa server ([05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md) bagian 3). |
| Analisis audio Spotify dalam bentuk apa pun | tidak akan dibuat | Dilarang Kebijakan Developer Spotify butir III.13. |
| Mode terang | tidak direncanakan | Latar luar angkasa dan kontras nada ([../DESIGN.md](../DESIGN.md) bagian Alasan keputusan besar). |
| Distribusi lewat Google Play atau App Store | tidak direncanakan untuk v0.1 | Rilis berupa APK dan build iOS untuk pemakaian pribadi. |

## 5. Kriteria berhasil v0.1

v0.1.0 dianggap berhasil bila semua kriteria di bawah lulus. Hasil ukurnya dicatat di [STATUS.md](STATUS.md) bagian Bukti verifikasi. Angka yang belum diukur ditulis "belum diukur", tidak diisi perkiraan.

| No | Kriteria | Cara menguji | Tugas |
| --- | --- | --- | --- |
| K1 | Kelima lagu bawaan bisa dimainkan sampai layar hasil di 4 tingkat dan 2 mode lajur (40 kombinasi). | Uji end-to-end Playwright memainkan tiap kombinasi dengan input otomatis, ditambah satu permainan manual per lagu di iPhone 12. | T14, T16 |
| K2 | Permainan di iPhone 12 berjalan 60 FPS pada kualitas sedang. | Ukur FPS rata-rata dan persentil rendah selama satu lagu penuh di Badai Listrik, catat di STATUS.md. | T08, T16 |
| K3 | Render satu lagu bawaan di bawah 4 detik di iPhone 12 dan di bawah 3 detik di desktop. | Ukur waktu persiapan lagu terlama (Badai Listrik) tiga kali, catat nilai tertinggi. | T06, T16 |
| K4 | Analisis lagu lokal 4 menit di bawah 15 detik di iPhone 12 dan di bawah 10 detik di desktop. | Impor satu berkas MP3 4 menit milik pemilik proyek, ukur dari pilih berkas sampai analisis tersimpan. | T07, T16 |
| K5 | Tes sinyal sintetis analisis lulus: klik 128 BPM terdeteksi 128 plus minus 1 BPM, F-measure onset minimal 0,95 dalam jendela 50 ms. | `npm test` | T07 |
| K6 | Alur Spotify lengkap jalan dengan akun Ahmad: sambungkan, pilih lagu, persiapan ketukan, main sampai hasil, lalu putuskan sambungan dan token terhapus. | Uji manual di browser desktop (Web Playback SDK) dan di iPhone 12 (Spotify Connect). Galat jam rata-rata mode Connect dicatat. | T12, T16 |
| K7 | Tutorial bisa diselesaikan dengan keyboard dan dengan sentuh, bisa dilewati, dan ditawarkan hanya pada pembukaan pertama setelah profil dibuat. | Uji end-to-end desktop dan emulasi iPhone 12. | T15, T16 |
| K8 | Simpan di tengah lagu, tutup aplikasi, buka lagi, lalu muat menghasilkan skor, combo, dan posisi yang sama dengan saat disimpan. | Tes snapshot dan restore di `npm test`, ditambah uji manual di iPhone 12. | T04, T11, T14 |
| K9 | Kilatan area besar paling banyak 3 per detik, dan opsi kurangi gerakan mematikan denyut kamera serta kilat. | Rekam layar Hujan Meteor (150 BPM) di panggung Badai Listrik, hitung kilatan per detik. | T08 |
| K10 | APK rilis bertanda tangan terpasang dan berjalan di emulator Android. | Pasang lewat langkah di [08-PANDUAN-INSTAL-DAN-RILIS.md](08-PANDUAN-INSTAL-DAN-RILIS.md) bagian 3. Bila ada HP Android fisik di Indonesia, hasil pemasangannya juga dicatat karena aturan verifikasi developer sudah berlaku (bagian 6.3). | T17, T18 |
| K11 | Build iOS berjalan di simulator dan terpasang di iPhone 12 lewat Xcode dengan Apple ID gratis. | Ikuti [08-PANDUAN-INSTAL-DAN-RILIS.md](08-PANDUAN-INSTAL-DAN-RILIS.md) bagian 4. | T13, T18 |
| K12 | Versi web terbuka di hosting pemilik, bisa dipasang ke layar utama, dan lagu bawaan bisa dimainkan tanpa jaringan setelah dibuka sekali. | Buka di Safari iPhone dan Chrome Android, matikan jaringan, mainkan Orbit Neon. | T13, T17 |
| K13 | `npm run typecheck`, `npm test`, dan `npm run build` lulus, dan cakupan baris logika permainan inti minimal 90%. | CI di GitHub Actions dan laporan cakupan Vitest. | T04, T16, T17 |
| K14 | Tidak ada em dash atau ampersand di prosa docs, komentar, dan teks UI. | Perintah pemeriksaan di `CLAUDE.md`. | semua |

## 6. Batasan

### 6.1 Kebijakan Spotify

[Kebijakan Developer Spotify](https://developer.spotify.com/policy) versi "Effective as of 7 January, 2027" melarang membuat game (butir III.2) dan menyinkronkan rekaman suara dengan media visual (III.6). Kebijakan yang sama melarang mencampur Konten Spotify dengan audio lain (III.7) dan menganalisis Konten Spotify (III.13). Larangan ini sudah ada dengan kalimat yang sama di versi 15 Mei 2025. Integrasi Spotify di Fantastic Beat termasuk dalam cakupan III.2 dan III.6, apa pun cara teknisnya.

Pemilik proyek memutuskan tetap memakai integrasi Spotify penuh untuk pemakaian pribadi (bagian 7, keputusan D3). Menurut [Spotify Developer Terms](https://developer.spotify.com/terms), Spotify bisa mencabut kode keamanan atau menonaktifkan aplikasi kapan saja, dengan atau tanpa pemberitahuan. Keputusan ini membawa kewajiban berikut, yang berlaku untuk semua tugas:

- Audio Spotify tidak pernah diunduh, direkam, disimpan, atau dianalisis.
- Efek suara game mati selama lagu Spotify diputar.
- Catatan risiko tampil di Pengaturan > Akun dan Koneksi dan di docs.
- Integrasi tidak diiklankan sebagai fitur publik di README atau halaman rilis.
- Pemain bisa memutus sambungan kapan saja. Token login dan profil Spotify dihapus seketika, dan persiapan ketukan ikut dihapus bila pemain mencentang pilihannya di dialog konfirmasi ([03-LAYAR-DAN-ALUR.md](03-LAYAR-DAN-ALUR.md) bagian 11).

Kutipan kebijakan, tabel risiko, dan teks catatan risiko ada di [05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md) bagian 2.1 sampai 2.4. Risiko penegakan dibahas di [07-ROADMAP-DAN-RISIKO.md](07-ROADMAP-DAN-RISIKO.md).

### 6.2 Batas akun dan Premium

| Batas | Ketentuan | Sumber |
| --- | --- | --- |
| Jumlah pengguna Spotify | Pemilik aplikasi ditambah paling banyak lima akun yang didaftarkan di User Management | [Access tiers](https://developer.spotify.com/personal/documentation/web-api/concepts/access-tiers), [User Management](https://developer.spotify.com/personal/documentation/web-api/concepts/user-management) |
| Premium pemilik aplikasi | Wajib | [Access tiers](https://developer.spotify.com/personal/documentation/web-api/concepts/access-tiers) |
| Premium untuk memutar | Perintah pemutar hanya bekerja untuk akun Premium. Web Playback SDK tidak bisa dipakai paket Premium khusus HP. | [Control Playback](https://developer.spotify.com/personal/documentation/web-api/tutorials/control-playback), [Web Playback SDK](https://developer.spotify.com/personal/documentation/web-playback-sdk) |
| Premium Student | Apakah memenuhi syarat pemilik aplikasi belum dinyatakan di dokumentasi mana pun yang dibaca. Belum terverifikasi. | [05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md) bagian 2.5 |
| Data profil | Aplikasi tier Personal tidak menerima email, negara, atau jenis langganan, sehingga status Premium baru diketahui saat pemutaran gagal | [Scopes](https://developer.spotify.com/personal/documentation/web-api/concepts/scopes) |

Akibatnya, teman yang tidak didaftarkan, teman tanpa Premium, dan semua pemain bila aplikasi Spotify dinonaktifkan tetap bisa memainkan lagu bawaan dan lagu lokal.

### 6.3 Platform

| Platform | Batasan | Sumber |
| --- | --- | --- |
| Semua | Tidak ada server di v0.1. Web dihosting statis di hosting pemilik, aplikasi native membungkus build web yang sama dengan Capacitor 9. | [04-ARSITEKTUR.md](04-ARSITEKTUR.md) bagian 1 |
| Android | Minimal Android 8.0 (API 26), batas minimum template Capacitor 9. | [08-PANDUAN-INSTAL-DAN-RILIS.md](08-PANDUAN-INSTAL-DAN-RILIS.md) bagian 3 |
| Android di Indonesia | Verifikasi developer berlaku sejak 30 September 2026 untuk perangkat bersertifikat Android 8 ke atas. Dokumen resmi tidak seragam soal cakupannya untuk APK yang dipasang langsung. Pemasangan lewat ADB tetap bisa. | [Developer verification](https://developer.android.com/developer-verification), [08-PANDUAN-INSTAL-DAN-RILIS.md](08-PANDUAN-INSTAL-DAN-RILIS.md) bagian 3.1 |
| iOS | Target minimum iOS 16 (Capacitor 9). Dengan Apple ID gratis, profil pemasangan kedaluwarsa 7 hari, paling banyak 3 perangkat dan 3 aplikasi per perangkat. | [Capacitor: Environment setup](https://capacitorjs.com/docs/getting-started/environment-setup), [Compare memberships](https://developer.apple.com/support/compare-memberships/) |
| iOS web dan WebView | Tidak ada `navigator.vibrate`, Fullscreen API tidak tersedia di iPhone, dan audio web ikut bisu saat sakelar senyap aktif kecuali sesi audio diatur ke `playback`. | [RISET.md](RISET.md) bagian platform |
| Spotify di HP dan aplikasi native | Aplikasi native memakai Spotify Connect karena Web Playback SDK dilaporkan gagal di Android WebView (forum, 2021). Browser HP juga memakai Connect sesuai keputusan brief, walau dokumentasi resmi menyatakan SDK didukung di browser Android dan iOS. | [05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md) bagian 2.12 |

### 6.4 Lisensi dan orisinalitas

- Repo berlisensi MIT. Pustaka berlisensi AGPL atau GPL tidak dibundel, sehingga analisis audio v0.1 ditulis sendiri ([06-PIPELINE-BEATMAP.md](06-PIPELINE-BEATMAP.md) bagian 11).
- Semua aset (model 3D, ikon, lagu, efek suara) dibuat sendiri. Font Chakra Petch dan Plus Jakarta Sans berlisensi OFL.
- Mekanik genre boleh dipakai. Nama, logo, karakter, urutan warna fret, meteran, dan tampilan game lain tidak boleh ditiru ([02-DESAIN-GAME.md](02-DESAIN-GAME.md) bagian 18).

## 7. Log keputusan pemilik proyek

Keputusan di bawah diambil Ahmad pada 2026-12-09 dan mengikat semua tugas. Perubahan keputusan dicatat sebagai baris baru dengan tanggalnya, tanpa menghapus baris lama.

| Kode | Tanggal | Keputusan | Akibat yang mengikat | Rujukan |
| --- | --- | --- | --- | --- |
| D1 | 2026-12-09 | Skill antislop dipakai dalam mode DURING. | Antislop beserta antislop-ui, antislop-layoutmobile, dan antislop-copywriting dipakai saat mengerjakan UI dan teks pemain, dan Delivery Gate menjadi syarat selesai T14. | `CLAUDE.md`, [TUGAS.md](TUGAS.md) T14 |
| D2 | 2026-12-09 | Logo dan ikon berupa kristal nada heksagon dengan retakan kilat listrik di tengahnya, di atas langit kosmik biru tua. | Ikon aplikasi, splash, dan logo layar judul memakai konsep ini. Retakan kilat hanya muncul di logo dan efek naik pengali. | [../DESIGN.md](../DESIGN.md) bagian Ikon aplikasi dan logo |
| D3 | 2026-12-09 | Integrasi Spotify penuh untuk pemakaian pribadi, diambil setelah Ahmad diberi tahu bahwa Kebijakan Developer Spotify melarang game (III.2) dan sinkronisasi rekaman dengan visual (III.6). Alternatif patuh, Mode Musik Luar, ditawarkan dan tidak dipilih untuk v0.1. | Kewajiban di bagian 6.1. Mode Musik Luar dicatat di roadmap v0.2 sebagai cadangan. | [05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md) bagian 2.1, [07-ROADMAP-DAN-RISIKO.md](07-ROADMAP-DAN-RISIKO.md) |
| D4 | 2026-12-09 | Docs ditulis dulu, lalu kode dikerjakan dengan mengacu ke docs. | Docs adalah sumber kebenaran. Bila kode dan docs berbeda, salah satunya diperbaiki di commit yang sama dan alasannya dicatat di STATUS.md. | `CLAUDE.md`, [STATUS.md](STATUS.md) |
| D5 | 2026-12-09 | Satu commit per tugas. Push ke GitHub dilakukan setelah semua tugas selesai. | Pesan commit diawali kode tugas, dan setiap commit memperbarui STATUS.md. | [TUGAS.md](TUGAS.md) |
| D6 | 2026-12-09 | Rilis v0.1.0 berisi APK Android dan build iOS. | Rilis memuat APK bertanda tangan (keystore di luar repo), IPA tanpa tanda tangan, zip web, checksum, dan catatan rilis. | [TUGAS.md](TUGAS.md) T18, [08-PANDUAN-INSTAL-DAN-RILIS.md](08-PANDUAN-INSTAL-DAN-RILIS.md) bagian 8 |
