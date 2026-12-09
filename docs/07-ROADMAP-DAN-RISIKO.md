# Roadmap dan risiko

Dokumen ini berisi rencana setelah v0.1.0 dan daftar risiko proyek beserta mitigasinya. Lingkup v0.1 dan log keputusan pemilik ada di [01-VISI-DAN-LINGKUP.md](01-VISI-DAN-LINGKUP.md). Progres nyata dicatat di [STATUS.md](STATUS.md).

Roadmap ini arah kerja, bukan janji. Isi tiap versi diputuskan ulang oleh pemilik proyek sebelum dikerjakan, lalu dipecah menjadi tugas di [TUGAS.md](TUGAS.md) dengan aturan yang sama seperti v0.1: docs dulu, satu commit per tugas. Hal yang ditandai "belum terverifikasi" atau "belum diriset" harus diriset dulu sebelum tugasnya dimulai.

## 1. Ringkasan versi

| Versi | Tema | Isi utama | Syarat mulai |
| --- | --- | --- | --- |
| v0.1 | Pratinjau Pertama | Lagu bawaan, lagu lokal, Spotify, mode 4 dan 5 lajur, panggung 3D, web, APK, iOS | sedang dikerjakan ([TUGAS.md](TUGAS.md)) |
| v0.2 | Sumber musik dan akun | YouTube Music, login Google dan GitHub, simpanan awan, papan skor teman, Mode Musik Luar | v0.1.0 rilis; pemilik memutuskan soal aturan insentif YouTube dan layanan autentikasi |
| v0.3 | Membuat dan mengembangkan chart | Editor chart, impor MIDI dan tab gitar, peningkatan analisis, progres dan buka kunci | v0.2 rilis; format impor sudah diriset |
| v1.0 | Stabil untuk teman dekat | Semua kriteria di bagian 4 lulus | v0.3 rilis |

## 2. v0.2: sumber musik dan akun

### 2.1 YouTube Music

Tujuan: memainkan lagu dari YouTube Music dan memenuhi keinginan pemilik akan video kecil di layar. Rencana teknis dan kutipan aturannya ada di [05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md) bagian 4. Ringkasnya:

- Pemutar memakai YouTube IFrame Player API dan harus selalu terlihat, minimal 200 x 200 px, tanpa elemen apa pun di depannya ([Required Minimum Functionality](https://developers.google.com/youtube/terms/required-minimum-functionality)). Jalur nada dan HUD diletakkan di samping atau di bawah pemutar, tidak di atasnya.
- Audio video tidak dipisahkan, tidak dianalisis, tidak diputar di latar belakang, dan tidak diunduh ([Developer Policies](https://developers.google.com/youtube/terms/developer-policies)). Chart lagu YouTube dibuat dari grid ketukan pemain, sama seperti lagu Spotify ([06-PIPELINE-BEATMAP.md](06-PIPELINE-BEATMAP.md) bagian 8).
- Jam diperlakukan sebagai perkiraan karena presisi `getCurrentTime()` tidak didokumentasikan ([IFrame Player API](https://developers.google.com/youtube/iframe_api_reference)).
- Pustaka dari YouTube Data API: playlist milik pemain (`playlists.list` dengan `mine=true`) dan video yang disukai (`videos.list` dengan `myRating=like`).

Yang harus diputuskan atau diriset sebelum mulai:

| Hal | Status |
| --- | --- |
| Developer Policies YouTube melarang memberi insentif atau hadiah untuk menonton konten. Apakah skor game yang diperoleh sambil video diputar termasuk insentif. | belum terverifikasi; perlu keputusan pemilik |
| Akses playlist Liked Music khusus YouTube Music lewat Data API | belum terverifikasi |
| Biaya kuota per metode Data API dan syarat verifikasi aplikasi OAuth Google untuk scope YouTube | belum diriset |
| Aturan header Referer untuk aplikasi yang dipasang di luar toko aplikasi (APK langsung, Xcode) | belum terverifikasi |
| API publik khusus YouTube Music | riset tidak menemukannya; belum terverifikasi |

Empat dokumen kebijakan YouTube yang dibaca tidak menyebut game secara khusus ([05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md) bagian 4.1). Itu tidak sama dengan izin, jadi risikonya tetap dicatat di bagian 5 bila fitur ini dikerjakan.

### 2.2 Login Google dan GitHub

v0.1 tidak punya server, jadi tidak ada akun game. Login Google dan GitHub di v0.2 membutuhkan layanan autentikasi terkelola, misalnya Supabase, yang menyimpan identitas pemain dan menjadi dasar simpanan awan serta papan skor. Layanan mana yang dipakai belum diputuskan, dan harga, batas paket gratis, serta ketentuannya belum diriset.

Usulan rancangan, perlu disetujui pemilik:

- Akun game dan sambungan Spotify tetap terpisah. Spotify tetap tersambung lewat PKCE di perangkat seperti di v0.1. Aplikasi Spotify tier Personal tidak menerima email pengguna ([Scopes](https://developer.spotify.com/personal/documentation/web-api/concepts/scopes)), jadi Spotify kurang cocok sebagai identitas akun.
- Login Google untuk akun game dan izin YouTube untuk pustaka musik diminta terpisah, supaya pemain yang hanya ingin menyimpan ke awan tidak perlu memberi akses YouTube.
- Login bersifat opsional. Semua fitur v0.1 tetap jalan tanpa login.
- Redirect login di aplikasi native memakai skema `fantasticbeat://` yang sama dengan Spotify ([04-ARSITEKTUR.md](04-ARSITEKTUR.md) bagian 8).
- Token sesi layanan autentikasi diperlakukan sama dengan token Spotify: risiko utamanya XSS, jadi aturan keamanan di [04-ARSITEKTUR.md](04-ARSITEKTUR.md) bagian 10 tetap berlaku. Review keamanan dilakukan dengan skill security-audit.

### 2.3 Simpanan awan

Tujuan: profil, pengaturan, rekor, simpanan permainan, dan analisis lagu bisa dipakai di beberapa perangkat milik pemain yang sama.

Usulan cakupan dan aturan, perlu disetujui pemilik:

| Data | Ikut disinkron | Aturan bila bentrok |
| --- | --- | --- |
| Profil dan pengaturan | ya, kecuali offset audio dan visual | perubahan terbaru menang; offset tetap per perangkat karena latensi tiap perangkat berbeda |
| Rekor | ya | skor tertinggi per lagu, tingkat, dan jumlah lajur menang, sama dengan aturan rekor lokal |
| Simpanan permainan (3 slot) | ya | per slot, yang terbaru menang |
| Analisis lagu lokal | ya | analisis dikunci dengan ID lagu `lokal:<sha1>`, jadi berkas yang sama di perangkat lain langsung memakai analisis yang sama |
| Audio lagu lokal | tidak | audio lokal tidak pernah diunggah ([05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md) bagian 5.1) |
| Token Spotify | tidak | tetap di perangkat |
| Persiapan ketukan Spotify | belum diputuskan | lihat catatan di bawah |

Catatan Spotify: Kebijakan Developer Spotify bagian I mewajibkan aplikasi menghapus data pribadi pengguna dalam lima hari setelah sambungan diputus ([Spotify Developer Policy](https://developer.spotify.com/policy)). Bila persiapan ketukan disimpan di awan, penghapusannya saat sambungan diputus harus ikut dirancang. Apakah persiapan ketukan termasuk data pribadi menurut kebijakan itu belum dinilai.

Ekspor dan impor cadangan v0.1 (`storage.exportAll` dan `storage.importAll`) menjadi dasar format data awan, supaya migrasi skema cukup ditulis sekali.

### 2.4 Papan skor teman

Tujuan: Ahmad dan teman dekatnya bisa membandingkan rekor per lagu. Papan skor hanya berisi teman yang saling terhubung, bukan papan skor publik.

Usulan aturan, perlu disetujui pemilik:

- Lagu bawaan punya papan skor per lagu, tingkat, dan jumlah lajur.
- Lagu lokal punya papan skor bila ID-nya sama, artinya berkasnya identik. Chart tetap sama karena generator deterministik untuk seed yang sama ([06-PIPELINE-BEATMAP.md](06-PIPELINE-BEATMAP.md) bagian 5.6).
- Permainan yang ditandai "dibantu" (memakai muat atau checkpoint), permainan Tanpa gagal, dan latihan ditampilkan terpisah atau tidak masuk papan skor.
- Lagu Spotify tidak masuk papan skor di v0.2. Butir III.13 kebijakan Spotify melarang membuat metrik pendengar atau statistik penggunaan dari Konten Spotify. Apakah papan skor lagu Spotify termasuk larangan itu belum dinilai, jadi usulan awal memilih tidak memasukkannya.
- Anti-curang tidak menjadi prioritas karena pemainnya teman dekat. Server tetap menolak skor yang mustahil, misalnya melebihi skor maksimum chart.

### 2.5 Mode Musik Luar

Mode Musik Luar adalah alternatif patuh yang ditawarkan kepada pemilik pada 2026-12-09 dan tidak dipilih untuk v0.1 ([01-VISI-DAN-LINGKUP.md](01-VISI-DAN-LINGKUP.md) bagian 7, keputusan D3). Di mode ini game tidak memakai API Spotify atau layanan musik mana pun. Pemain memutar lagu di aplikasi musik apa saja, lalu mengetuk untuk menyinkronkan.

Kegunaan:

- Cadangan bila Client ID Spotify dinonaktifkan (risiko R1).
- Jalan untuk teman di luar batas lima akun Spotify atau tanpa Premium (risiko R8).
- Jalan untuk lagu dari aplikasi musik lain, termasuk aplikasi YouTube Music, tanpa menunggu integrasi API.

Rancangan awal:

1. Pemain memilih Mode Musik Luar, mengisi judul lagu (bebas), dan memutar lagu di aplikasi musiknya.
2. Game memakai alur persiapan ketukan yang sama dengan lagu Spotify: minimal 8 ketukan, lalu `charts.estimateTempoFromTaps` dan `charts.analysisFromGrid` ([06-PIPELINE-BEATMAP.md](06-PIPELINE-BEATMAP.md) bagian 8). Jalur grid ketukan itu tidak bergantung pada API Spotify.
3. Karena game tidak bisa membaca posisi pemutar luar, jam dimulai dari ketukan pemain. Sinkron adaptif menggeser jam internal game, bukan pemutar.
4. Toleransi otomatis Santai. Sesi audio memakai mode campur supaya audio aplikasi musik tidak terpotong ([04-ARSITEKTUR.md](04-ARSITEKTUR.md) bagian 8).

Keterbatasan yang perlu ditulis di layar: bila pemain menjeda atau menggeser lagu di aplikasi musik, sinkron hilang dan harus diulang dari ketukan. Lagu dengan tempo yang berubah akan makin meleset ke akhir lagu, sama seperti grid lagu Spotify.

## 3. v0.3: membuat dan mengembangkan chart

### 3.1 Editor chart

Tujuan: pemain bisa memperbaiki chart hasil generator atau membuat chart sendiri.

Usulan isi:

- Membuka chart hasil generator untuk lagu bawaan, lokal, atau grid ketukan.
- Menambah, menghapus, dan menggeser nada pada grid ketukan, termasuk hold dan akor.
- Validasi memakai aturan yang sama dengan generator ([06-PIPELINE-BEATMAP.md](06-PIPELINE-BEATMAP.md) bagian 7), jadi chart buatan pemain tidak bisa melanggar aturan main.
- Uji main langsung dari editor pada kecepatan 75% atau 100%.
- Ekspor dan impor sebagai paket chart `fantastic-beat-pack` ([06-PIPELINE-BEATMAP.md](06-PIPELINE-BEATMAP.md) bagian 9). Paket tidak memuat audio.

Editor dirancang untuk desktop dulu. Tata letak HP untuk editor diputuskan setelah versi desktop dicoba.

### 3.2 Impor MIDI dan tab gitar

Tujuan: membuat chart dari nada yang sudah tertulis, tanpa analisis audio. Format MIDI dan tab yang akan didukung belum diriset ([05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md) bagian 1.2).

Pertanyaan yang harus dijawab riset sebelum tugas dibuat:

- Format tab gitar mana yang menyimpan waktu atau durasi nada, dan mana yang hanya menyimpan urutan nada. Tab tanpa informasi waktu butuh grid ketukan dari pemain.
- Bagaimana memilih trek atau senar yang menjadi sumber nada, misalnya trek bass, supaya pemetaan lajur mengikuti pola bass ([06-PIPELINE-BEATMAP.md](06-PIPELINE-BEATMAP.md) bagian 6).
- Bagaimana menyelaraskan waktu MIDI dengan audio lagu yang diputar.

Batas orisinalitas: yang diimpor adalah berkas MIDI dan tab umum milik pemain. Pengimpor berkas chart atau lagu dari game lain tidak dibuat ([02-DESAIN-GAME.md](02-DESAIN-GAME.md) bagian 18.3).

### 3.3 Peningkatan analisis

Analisis v0.1 ditulis sendiri (spectral flux, pelacakan ketukan pemrograman dinamis, YIN). Kandidat peningkatan dan angkanya ada di [06-PIPELINE-BEATMAP.md](06-PIPELINE-BEATMAP.md) bagian 11.3. Ringkasan untuk perencanaan:

| Kandidat | Gunanya | Kendala yang sudah diketahui |
| --- | --- | --- |
| Basic Pitch ([@spotify/basic-pitch](https://www.npmjs.com/package/@spotify/basic-pitch), Apache-2.0) | peristiwa lead dan akor, pitch bass di campuran | Model tidak dilatih pada campuran banyak instrumen. Pada uji makalahnya, berkas 7 menit 45 detik butuh 24 detik dan memori puncak 951 MB di MacBook Pro 2017 ([Bittner dkk., 2022](https://doi.org/10.1109/ICASSP43922.2022.9746549)). |
| Demucs v4 ([adefossez/demucs](https://github.com/adefossez/demucs), kode MIT) | memisahkan bass dan drum sebelum analisis | Lisensi bobot tidak jelas. Bobot 81 MB atau 53 MB. Demo browser butuh sekitar 41 menit untuk lagu sekitar 7 menit ([free-music-demixer](https://github.com/sevagh/free-music-demixer)). |
| Beat This! ([CPJKU/beat_this](https://github.com/CPJKU/beat_this), MIT) | tempo, ketukan, dan downbeat | Checkpoint final0 sekitar 78 MB, small0 sekitar 8,1 MB. Kecepatannya di iPhone 12 belum diukur. |

Usulan arah, perlu disetujui pemilik:

- Peningkatan berbasis model hanya dijalankan bila pemain memintanya per lagu, tidak otomatis.
- Basic Pitch dicoba lebih dulu karena modelnya kecil dan masukannya (mono 22.050 Hz, hop 256) sama dengan analisis v0.1.
- Demucs tidak dijalankan di HP. Jalan yang masuk akal: pemain memilih berkas stem bass yang ia pisahkan sendiri di komputer, sementara audio yang diputar tetap lagu lengkap. Bobot Demucs tidak masuk repo atau rilis.
- Setiap peningkatan harus mengalahkan analisis v0.1 pada metrik mir_eval dan uji main di [06-PIPELINE-BEATMAP.md](06-PIPELINE-BEATMAP.md) bagian 10 sebelum dipakai.
- Peningkatan apa pun hanya untuk lagu lokal. Audio Spotify dan YouTube tetap tidak dianalisis.

### 3.4 Progres dan buka kunci

Di v0.1 semua karakter dan gitar sudah terbuka ([02-DESAIN-GAME.md](02-DESAIN-GAME.md) bagian 1.2). v0.3 menambah alasan untuk kembali bermain tanpa mengunci hal yang sudah dimiliki pemain.

Usulan, perlu disetujui pemilik:

- Progres dihitung dari lagu yang diselesaikan, peringkat, Full Combo, dan tutorial.
- Yang bisa dibuka adalah variasi tampilan (warna gitar, efek kena, variasi panggung) dan karakter atau gitar baru. Empat karakter dan empat gitar v0.1 tetap terbuka untuk semua profil, termasuk profil yang dibuat setelah v0.3.
- Gitar baru mengikuti aturan stat yang sama: total 9 poin ([02-DESAIN-GAME.md](02-DESAIN-GAME.md) bagian 9.2), supaya buka kunci tidak menjadi keunggulan skor.
- Tidak ada pembelian dalam aplikasi.

## 4. Kriteria v1.0

Kriteria ini usulan dan perlu disetujui pemilik sebelum v0.3 selesai. Setiap baris harus bisa diuji dan hasilnya dicatat di [STATUS.md](STATUS.md).

| No | Kriteria | Cara menguji |
| --- | --- | --- |
| V1 | Semua kriteria v0.1 ([01-VISI-DAN-LINGKUP.md](01-VISI-DAN-LINGKUP.md) bagian 5) masih lulus. | Ulangi pengujian K1 sampai K14. |
| V2 | Setiap sumber lagu yang ada di v1.0 (bawaan, lokal, Spotify bila masih aktif, YouTube Music bila jadi dibuat, Mode Musik Luar) bisa dimainkan dari pustaka sampai layar hasil di web, Android, dan iOS, atau batasannya per platform ditulis di docs. | Uji manual per sumber per platform, hasil dalam tabel di STATUS.md. |
| V3 | Galat jam rata-rata dan sebarannya untuk setiap sumber berjam perkiraan sudah diukur di iPhone 12 dan di Android, dan toleransi otomatisnya ditetapkan dari hasil itu. | Uji sinkron seperti di T12, untuk Spotify Connect, YouTube, dan Mode Musik Luar. |
| V4 | Data dari v0.1 terbawa utuh ke v1.0: rekor, simpanan, lagu lokal, dan analisis tidak hilang setelah pembaruan. | Pasang v0.1.0, isi data, perbarui ke v1.0, bandingkan ekspor cadangan sebelum dan sesudah. |
| V5 | Simpanan awan dan papan skor jalan di dua perangkat dengan akun yang sama, termasuk kasus bentrok di bagian 2.3. | Uji end-to-end dua perangkat. |
| V6 | Akurasi analisis lagu lokal diukur dengan mir_eval pada set uji lagu milik pemilik proyek, dan nilainya tidak lebih rendah dari v0.1. | Skrip evaluasi di [06-PIPELINE-BEATMAP.md](06-PIPELINE-BEATMAP.md) bagian 10. |
| V7 | Tidak ada temuan berprioritas tinggi yang masih terbuka di STATUS.md, termasuk dari review keamanan login. | Tinjauan STATUS.md sebelum rilis. |
| V8 | Tabel risiko di bagian 5 ditinjau ulang terhadap kebijakan Spotify, YouTube, Apple, dan Android yang berlaku saat rilis, dengan tanggal baca baru. | Baca ulang sumber, perbarui tanggal di dokumen ini dan di [RISET.md](RISET.md). |
| V9 | Panduan instal diuji ulang langkah demi langkah untuk web, APK, dan iPhone. | Ikuti [08-PANDUAN-INSTAL-DAN-RILIS.md](08-PANDUAN-INSTAL-DAN-RILIS.md) di perangkat bersih. |

## 5. Tabel risiko

Skala yang dipakai:

| Nilai | Kemungkinan | Dampak |
| --- | --- | --- |
| Tinggi | sudah terjadi, sudah berlaku, atau hampir pasti terjadi selama v0.1 | fitur utama berhenti untuk sebagian atau semua pemain |
| Sedang | bisa terjadi, tetapi belum ada data untuk proyek ini | fitur tetap jalan dengan mutu turun atau butuh langkah tambahan dari pemain |
| Rendah | butuh beberapa syarat sekaligus | hanya menambah pekerjaan pengembang |

| Kode | Risiko | Kemungkinan | Dampak | Mitigasi | Tugas |
| --- | --- | --- | --- | --- | --- |
| R1 | Spotify menegakkan kebijakannya: Client ID dinonaktifkan atau akses developer dibatasi | Sedang | Sedang | Lagu bawaan dan lokal tidak bergantung pada Spotify. Kewajiban di [01-VISI-DAN-LINGKUP.md](01-VISI-DAN-LINGKUP.md) bagian 6.1 dijalankan. Mode Musik Luar di v0.2. | T12, T14 |
| R2 | Latensi audio iOS membuat penilaian bergeser, terutama dengan headset Bluetooth | Tinggi | Sedang | Model waktu dengan `getOutputTimestamp`, kalibrasi offset, sesi audio `playback`, uji di iPhone 12. | T06, T13, T14, T16 |
| R3 | Kinerja WebGL di HP lama di bawah target | Sedang | Sedang | Tingkat kualitas dan mode otomatis, InstancedMesh, anggaran draw call, pengukuran di T16. | T08, T16 |
| R4 | Analisis lagu lokal menghasilkan tempo, ketukan, atau pola yang salah | Tinggi | Sedang | Tes sinyal sintetis, evaluasi mir_eval, uji main, peningkatan di v0.3. | T07, T05, T16 |
| R5 | Sinkron Spotify Connect kurang akurat | Tinggi | Sedang | Estimator median, sinkron adaptif, toleransi Santai, pengukuran galat di T12. | T12 |
| R6 | Aplikasi iOS dari Apple ID gratis berhenti terbuka setelah 7 hari | Tinggi | Sedang | Panduan bangun ulang, Sideloadly atau AltStore, versi web di layar utama. | T13, T17 |
| R7 | Migrasi ke Preact 11 merusak UI | Rendah | Rendah | Tetap di Preact 10.29 untuk v0.1, migrasi sebagai tugas sendiri setelah uji end-to-end ada. | T14, T16 |
| R8 | Batas 5 akun Spotify dan syarat Premium membuat sebagian teman tidak bisa memakai Spotify | Tinggi | Rendah | Semua fitur inti jalan tanpa Spotify. Mode Musik Luar di v0.2. | T12 |
| R9 | APK tidak bisa dipasang di HP Android bersertifikat di Indonesia karena verifikasi developer | Sedang | Tinggi | Daftarkan nama paket lewat akun distribusi terbatas, ADB, advanced flow, versi web. | T17, T18 |

## 6. Rincian risiko

### 6.1 R1: penegakan kebijakan Spotify

Kebijakan Developer Spotify melarang game (III.2) dan sinkronisasi rekaman suara dengan media visual (III.6), dan Fantastic Beat termasuk dalam cakupan keduanya. Menurut [Spotify Developer Terms](https://developer.spotify.com/terms) ("Last Updated: December 8, 2026"), Spotify bisa mengambil tindakan kapan saja, dengan atau tanpa pemberitahuan, termasuk mencabut kode keamanan, menonaktifkan aplikasi, dan membatasi akses developer ke platform. Izin yang tidak dipakai selama 90 hari juga bisa dihentikan.

Kemungkinan dinilai Sedang karena larangannya tertulis jelas, tetapi riset ini tidak menemukan data tentang seberapa sering Spotify menegakkannya pada aplikasi pribadi dengan enam pengguna. Dampak dinilai Sedang karena lagu bawaan dan lokal tetap jalan. Bagi pemain yang terutama memakai Spotify, dampaknya lebih besar.

Mitigasi:

- Kewajiban dari keputusan pemilik dijalankan: tidak mengunduh atau menganalisis audio Spotify, efek suara mati selama lagu Spotify diputar, catatan risiko di Pengaturan, tidak diiklankan ([05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md) bagian 2.1).
- Galat Spotify dipetakan ke pesan tetap, jadi pemain tahu tab Spotify berhenti karena akses dicabut, bukan karena game rusak.
- Mode Musik Luar di v0.2 memakai jalur grid ketukan yang sudah ada.
- Teman diberi tahu risikonya sebelum emailnya didaftarkan.

Yang bukan mitigasi: membuat aplikasi Spotify baru setelah Client ID dinonaktifkan. Itu menghindari penegakan, dan Developer Terms memungkinkan Spotify membatasi akses developer, bukan hanya satu aplikasi. Apakah tindakan bisa menyentuh akun pendengar belum terverifikasi ([05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md) bagian 2.3).

### 6.2 R2: latensi audio iOS

Fakta yang relevan, dari riset platform dan desain:

- `AudioContext.getOutputTimestamp` tersedia di Safari iOS dan WebView iOS sejak 14.5, sedangkan `outputLatency` baru sejak 18.4, dan di kode WebKit nilainya 0 selama konteks tidak sedang memutar ([AudioContext.cpp](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/Modules/webaudio/AudioContext.cpp)).
- Tipe sesi audio bawaan WebKit adalah `ambient`, sehingga audio web ikut bisu saat sakelar senyap aktif. Sejak iOS 17, `navigator.audioSession.type = "playback"` mengatasinya ([WebKit bug 237322](https://bugs.webkit.org/show_bug.cgi?id=237322)). Dampaknya terhadap pengaturan `AVAudioSession` di aplikasi Capacitor belum diuji.
- Satu pengukuran yang dilaporkan MacRumors mencatat latensi AirPods generasi pertama 274 ms, AirPods 2 178 ms, dan AirPods Pro 144 ms ([MacRumors, 2019](https://www.macrumors.com/2019/12/23/airpods-pro-bluetooth-latency/)). Seorang developer melaporkan latensi Bluetooth berubah dalam satu menit dan nilai `outputLatency` iOS jauh lebih kecil dari latensi nyata ([Apple Developer Forums](https://developer.apple.com/forums/thread/126277); keyakinan rendah).

Kemungkinan dinilai Tinggi karena latensi keluaran selalu ada dan bertambah besar dengan headset Bluetooth. Dampak dinilai Sedang karena kalibrasi bisa menutup selisih yang tetap, tetapi tidak selisih yang berubah selama bermain.

Mitigasi: model waktu di [04-ARSITEKTUR.md](04-ARSITEKTUR.md) bagian 4 menilai terhadap waktu yang terdengar; layar kalibrasi offset audio dan visual ([03-LAYAR-DAN-ALUR.md](03-LAYAR-DAN-ALUR.md) bagian 12); sesi audio diatur ke `playback`; T16 mengukur selisih di iPhone 12 dengan speaker bawaan dan dengan headset Bluetooth, lalu mencatatnya di STATUS.md.

### 6.3 R3: kinerja WebGL di HP lama

WebGL2 tersedia di Safari iOS dan WebView iOS sejak 15, dan di Chrome Android serta Android WebView sejak 58 ([RISET.md](RISET.md) bagian platform). Target kinerja hanya ditetapkan untuk iPhone 12 dan desktop ([04-ARSITEKTUR.md](04-ARSITEKTUR.md) bagian 9). APK mendukung Android 8.0 ke atas, jadi rentang HP teman bisa jauh lebih lemah dari iPhone 12. Data HP teman belum ada.

Mitigasi: tingkat kualitas dan mode kualitas otomatis, nada dengan InstancedMesh, draw call di bawah 150 pada kualitas sedang, model karakter di bawah 40 mesh dan 3.000 segitiga pada kualitas rendah ([TUGAS.md](TUGAS.md) T08 dan T09). Emulator Android tidak mewakili HP lama, jadi T16 mencatat FPS dari HP fisik teman bila tersedia. Penilaian tidak bergantung pada FPS karena input dinilai langsung dari timestamp event ([04-ARSITEKTUR.md](04-ARSITEKTUR.md) bagian 5), sehingga FPS rendah mengganggu tampilan tetapi tidak mengubah skor.

### 6.4 R4: akurasi analisis lagu lokal

Kriteria uji T07 memakai sinyal sintetis (klik dan sinus), sedangkan lagu nyata punya perkusi lemah, tempo berubah, dan bass yang bertumpuk dengan instrumen lain. Pelacak ketukan Ellis, dasar pelacakan v0.1, umumnya bisa mengikuti perubahan tempo sekitar plus minus 10% dari tempo sasaran ([Ellis, 2007](https://doi.org/10.1080/09298210701653344)). Transkripsi drum dan garis bass dari rekaman campuran adalah masalah riset tersendiri ([06-PIPELINE-BEATMAP.md](06-PIPELINE-BEATMAP.md) bagian 4 dan 11).

Kemungkinan dinilai Tinggi untuk sebagian lagu. Dampak dinilai Sedang: lagu tetap bisa dimainkan, tetapi chart terasa tidak cocok.

Mitigasi: lagu bawaan dipakai sebagai kunci jawaban karena waktu peristiwanya diketahui pasti ([06-PIPELINE-BEATMAP.md](06-PIPELINE-BEATMAP.md) bagian 10.3); evaluasi mir_eval dan uji main; pesan `analisis-gagal` menyarankan berkas lain; peningkatan analisis di v0.3.

### 6.5 R5: akurasi sinkron Spotify Connect

Audio Spotify tidak bisa dibaca, jadi jam diperkirakan dari state pemutar. Yang sudah diketahui:

- Field `timestamp` pada state pemutar adalah waktu terakhir state berubah, bukan waktu data diambil ([Get Playback State](https://developer.spotify.com/personal/documentation/web-api/reference/get-information-about-the-users-current-playback)).
- Seorang developer melaporkan `progress_ms` tertunda acak 0,5 sampai 1,5 detik ([forum Spotify, 2024](https://community.spotify.com/t5/Spotify-for-Developers/Web-API-precise-playback-progress/td-p/6130785); keyakinan rendah).
- Aplikasi Spotify di iPhone dilaporkan hilang dari daftar perangkat saat berada di latar belakang dan dijeda ([forum Spotify, 2024](https://community.spotify.com/t5/Spotify-for-Developers/Spotify-Web-Api-Device-goes-inactive-after-5-seconds-of-pausing/td-p/6521535); keyakinan rendah).
- Urutan eksekusi perintah pemutar tidak dijamin, dan angka batas laju tidak dipublikasikan ([05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md) bagian 2.11 dan 2.15).

Kemungkinan dinilai Tinggi. Dampak dinilai Sedang karena mode Spotify sudah memakai toleransi Santai dan tidak dijanjikan setepat lagu bawaan.

Mitigasi: estimator jam dengan median 7 sampel, membuang sampel yang lambat atau melompat, dan sinkron adaptif ([04-ARSITEKTUR.md](04-ARSITEKTUR.md) bagian 4); toleransi Santai otomatis; pemain desktop bisa memakai Web Playback SDK yang posisinya dibaca lokal. T12 mengukur galat rata-rata dan sebarannya di iPhone 12 dan emulator Android. Bila galatnya melampaui jendela Oke toleransi Santai (170 ms), hasil itu dilaporkan ke pemilik sebelum T14 dimulai.

### 6.6 R6: provisioning Apple gratis 7 hari

Dengan Apple ID tanpa keanggotaan berbayar, profil pemasangan kedaluwarsa 7 hari sejak dibuat, paling banyak 3 perangkat dan 10 App ID terdaftar (masing-masing kedaluwarsa 7 hari), dan paling banyak 3 aplikasi per perangkat ([Compare memberships](https://developer.apple.com/support/compare-memberships/)). Ini sudah pasti berlaku, jadi kemungkinan Tinggi. Dampak Sedang: aplikasi berhenti terbuka sampai dibangun dan dipasang ulang. Apakah data permainan tetap ada setelah pemasangan ulang belum terverifikasi.

Mitigasi:

- Panduan bangun ulang lewat Xcode ([08-PANDUAN-INSTAL-DAN-RILIS.md](08-PANDUAN-INSTAL-DAN-RILIS.md) bagian 4).
- IPA tanpa tanda tangan untuk dipasang ulang lewat Sideloadly atau AltStore. Sideloadly menyatakan mendukung penandatanganan ulang otomatis, dan AltStore Classic juga memakai masa berlaku 7 hari ([08-PANDUAN-INSTAL-DAN-RILIS.md](08-PANDUAN-INSTAL-DAN-RILIS.md) bagian 5).
- Versi web yang ditambahkan ke Layar Utama tidak terikat profil pemasangan, sehingga bisa menjadi jalan utama untuk teman pemakai iPhone.
- Ekspor cadangan dari Pengaturan > Data sebelum memasang ulang.
- Keanggotaan Apple Developer Program berbayar menghapus batas 7 hari. Biayanya tidak diriset di proyek ini, dan pilihan itu sepenuhnya keputusan pemilik.

### 6.7 R7: migrasi Preact 11

Proyek memakai Preact 10.29 dan menunda Preact 11 ([04-ARSITEKTUR.md](04-ARSITEKTUR.md) bagian 2). Registri npm mencatat Preact 11.0.0 terbit 30 September 2026 dan 11.3.0 pada 5 Desember 2026 ([registri npm preact](https://registry.npmjs.org/preact)). [Panduan upgrade dari Preact 10](https://preactjs.com/guide/v11/upgrade-guide/) menyebut beberapa perubahan yang bisa memengaruhi proyek ini:

- Distribusi hanya ES module, dan TypeScript minimum 5.1.
- Mulai 11.1.0, `@preact/signals` minimal 2.11.4.
- Penambahan `px` otomatis untuk nilai style berupa angka dipindahkan ke `preact/compat`.
- Cleanup `useEffect` saat unmount berjalan setelah browser menggambar, tidak lagi sinkron.
- `ref` diteruskan sebagai prop biasa di komponen fungsi.

Kemungkinan dan dampak dinilai Rendah selama migrasi dikerjakan sebagai tugas sendiri. Mitigasi:

- Kode UI v0.1 menulis satuan style secara eksplisit (misalnya `'12px'`, bukan `12`), supaya perubahan `px` tidak berdampak.
- Kode yang bergantung pada urutan cleanup memakai `useLayoutEffect` bila cleanup harus sinkron.
- Migrasi dilakukan setelah uji end-to-end T16 ada, dalam commit tersendiri. `@preact/signals` diperbarui bersamaan, dan kecocokan `@preact/preset-vite` diperiksa dulu karena panduan upgrade tidak membahasnya.

### 6.8 R8: batas 5 akun Spotify dan Premium

Aplikasi tier Personal hanya bisa dipakai pemilik ditambah paling banyak lima akun di User Management, pemiliknya wajib Premium, dan perintah pemutar hanya bekerja untuk akun Premium ([05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md) bagian 2.5). Satu akun developer bisa membuat hingga 25 aplikasi, tetapi kuota Personal dihitung per akun developer ([Changelog Juli 2026](https://developer.spotify.com/personal/documentation/web-api/references/changes/july-2026)), jadi membuat aplikasi tambahan tidak menambah jumlah pengguna.

Ada dua hal yang belum terverifikasi: apakah Premium Student milik Ahmad memenuhi syarat pemilik aplikasi, dan apakah teman dengan Premium khusus HP bisa memutar lewat Spotify Connect.

Kemungkinan dinilai Tinggi bila teman dekat yang ingin memakai Spotify lebih dari lima. Dampak dinilai Rendah karena semua fitur inti jalan tanpa Spotify.

Mitigasi: Ahmad memilih lima akun yang didaftarkan dan mengatur ulang daftar di User Management bila perlu; layar Spotify menjelaskan galat 403 sebagai kemungkinan akun belum terdaftar atau bukan Premium; Mode Musik Luar di v0.2. Akibatnya bila Premium Student ternyata tidak memenuhi syarat belum terverifikasi; T12 mencatat respons nyata dengan akun Ahmad di STATUS.md, dan bila akses tertutup, keputusan D3 perlu ditinjau ulang oleh pemilik.

### 6.9 R9: pemasangan APK di HP bersertifikat

Google menerapkan verifikasi developer di Indonesia sejak 30 September 2026 untuk perangkat bersertifikat dengan Android 8 ke atas ([Developer verification](https://developer.android.com/developer-verification)). Sumber resmi tidak seragam: FAQ menyebut aplikasi tak terdaftar tidak bisa dipasang dari toko yang ikut serta, sedangkan halaman distribusi terbatas menyebut nama paket tak terdaftar tidak lagi bisa dipasang di perangkat bersertifikat di wilayah itu ([08-PANDUAN-INSTAL-DAN-RILIS.md](08-PANDUAN-INSTAL-DAN-RILIS.md) bagian 3.1). Pemasangan lewat ADB tetap bisa tanpa verifikasi.

Kemungkinan dinilai Sedang karena perilaku untuk APK yang diunduh langsung dari GitHub belum diuji. Dampak dinilai Tinggi karena teman pemakai Android tidak bisa memasang aplikasi tanpa komputer.

Mitigasi, berurutan:

1. Pemilik mendaftarkan nama paket `id.my.ngiliyun.fantasticbeat` lewat akun distribusi terbatas. Akun ini gratis, tanpa identitas pemerintah, dan bisa membagikan aplikasi ke paling banyak 50 perangkat menurut halaman panduan (blog Maret 2026 menyebut 20) ([Limited distribution](https://developer.android.com/developer-verification/guides/limited-distribution)).
2. Bila pemasangan biasa ditolak, pasang lewat ADB.
3. Advanced flow di pengaturan Android, dengan masa tunggu satu hari, hanya bila dua cara di atas tidak bisa.
4. Versi web di Chrome Android tidak memerlukan pemasangan APK.

T17 menguji pemasangan APK dari halaman rilis dan mencatat hasilnya di [08-PANDUAN-INSTAL-DAN-RILIS.md](08-PANDUAN-INSTAL-DAN-RILIS.md) bagian 3.1.

## 7. Memperbarui dokumen ini

- Setiap tugas yang mengubah kemungkinan atau dampak sebuah risiko memperbarui tabel di bagian 5 dan rinciannya di commit yang sama.
- Risiko baru diberi kode berikutnya (R10 dan seterusnya). Kode lama tidak dipakai ulang.
- Keputusan pemilik yang mengubah roadmap dicatat di log keputusan [01-VISI-DAN-LINGKUP.md](01-VISI-DAN-LINGKUP.md) bagian 7.
- Kebijakan pihak ketiga dibaca ulang sebelum setiap rilis versi minor, dan tanggal bacanya diperbarui di [RISET.md](RISET.md).
