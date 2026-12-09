# Ringkasan riset

Dokumen ini merangkum riset yang menopang dokumen perencanaan Fantastic Beat. Riset dikerjakan pada 9 dan 10 Desember 2026. Sumber utamanya sumber primer: dokumentasi dan ketentuan resmi, kode sumber, makalah, data registri paket, dan uji langsung di Mac pengembangan. Wiki komunitas, forum, dan berita dipakai bila sumber primer tidak ada, dan tingkat keyakinannya diturunkan.

Setiap butir temuan memuat satu fakta, sumbernya, tanggal atau versi sumber, dan tingkat keyakinan:

- tinggi: dokumen resmi, kode sumber, atau uji langsung yang dibaca sendiri;
- sedang: sumber resmi yang dibaca tidak langsung, sumber sekunder yang konsisten, atau dokumen resmi yang saling bertentangan;
- rendah: satu laporan forum, sumber tak resmi, atau dugaan yang belum diuji. Klaim yang belum bisa dipastikan ditulis "belum terverifikasi".

Bagian di bawah mengikuti dokumen yang ditopangnya: Spotify dan sumber musik untuk [05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md), platform untuk [04-ARSITEKTUR.md](04-ARSITEKTUR.md) dan [08-PANDUAN-INSTAL-DAN-RILIS.md](08-PANDUAN-INSTAL-DAN-RILIS.md), pipeline beatmap untuk [06-PIPELINE-BEATMAP.md](06-PIPELINE-BEATMAP.md), dan desain permainan untuk [02-DESAIN-GAME.md](02-DESAIN-GAME.md). Semua sumber digabung di [Daftar sumber](#daftar-sumber) di akhir dokumen, tanpa duplikat.

## Spotify dan sumber musik

Ringkasan ini menopang [05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md). Halaman dibaca pada 9 dan 10 Desember 2026. Tingkat keyakinan: tinggi untuk dokumentasi resmi yang dibaca langsung, sedang untuk sumber resmi yang dibaca tidak langsung atau laporan pihak ketiga yang konsisten, rendah untuk satu laporan forum atau sumber tak resmi.

### Temuan

Kebijakan dan ketentuan Spotify

- Kebijakan Developer Spotify melarang game: "Do not create a game, including trivia quizzes." Sumber: [Spotify Developer Policy](https://developer.spotify.com/policy), versi "Effective as of 7 January, 2027". Keyakinan tinggi.
- Larangan game, sinkronisasi dengan media visual, pencampuran audio, dan analisis konten sudah ada dengan kalimat yang sama di versi "Effective as of 15 May, 2025". Sumber: [arsip Wayback 2 Juni 2026](http://web.archive.org/web/20260602064432/https://developer.spotify.com/policy). Keyakinan tinggi.
- Kebijakan melarang "synchronize any sound recordings with any visual media". Sumber: [Spotify Developer Policy](https://developer.spotify.com/policy), 7 Januari 2027. Keyakinan tinggi.
- Kebijakan melarang "segue, mix, re-mix, or overlap any Spotify Content with any other audio content". Sumber: [Spotify Developer Policy](https://developer.spotify.com/policy), 7 Januari 2027. Keyakinan tinggi.
- Kebijakan melarang "analyze the Spotify Content or the Spotify Service for any purpose". Sumber: [Spotify Developer Policy](https://developer.spotify.com/policy), 7 Januari 2027. Keyakinan tinggi.
- Selama pemutaran, sampul, metadata, dan atribusi Spotify wajib tampil. Sumber: [Spotify Developer Policy](https://developer.spotify.com/policy) bagian II, 7 Januari 2027. Keyakinan tinggi.
- Aplikasi wajib menyediakan cara memutus akun Spotify dan menghapus data pribadi pengguna dalam lima hari setelah diputus. Sumber: [Spotify Developer Policy](https://developer.spotify.com/policy) bagian I, 7 Januari 2027. Keyakinan tinggi.
- Aplikasi harus bisa dibedakan secara visual dari Spotify dan tidak boleh memakai font Spotify Mix atau Spotify Circular. Sumber: [Spotify Developer Policy](https://developer.spotify.com/policy) bagian VI, 7 Januari 2027. Keyakinan tinggi.
- Developer lama terikat kebijakan dan ketentuan baru mulai 7 Januari 2027; developer baru sejak tanggal mendaftar. Sumber: [blog Updates to Spotify for Developers](https://developer.spotify.com/blog/2026-12-08-updates-to-spotify-for-developers), 8 Desember 2026. Keyakinan tinggi.
- Spotify bisa mencabut Security Code atau menonaktifkan aplikasi kapan saja, dengan atau tanpa pemberitahuan. Sumber: [Spotify Developer Terms](https://developer.spotify.com/terms), "Last Updated: December 8, 2026". Keyakinan tinggi.
- Izin yang tidak dipakai selama 90 hari dapat dihentikan. Sumber: [Spotify Developer Terms](https://developer.spotify.com/terms), 8 Desember 2026. Keyakinan tinggi.
- Web Playback SDK tidak boleh dipakai di proyek komersial tanpa izin tertulis Spotify. Sumber: [Web Playback SDK](https://developer.spotify.com/personal/documentation/web-playback-sdk), dibaca 9 Desember 2026. Keyakinan tinggi.

Akses, akun, dan token

- Aplikasi baru masuk tier Personal, untuk proyek pribadi nonkomersial. Sumber: [Access tiers](https://developer.spotify.com/personal/documentation/web-api/concepts/access-tiers), dibaca 9 Desember 2026. Keyakinan tinggi.
- Aplikasi Personal bisa dipakai pemilik ditambah paling banyak lima akun yang didaftarkan di User Management. Sumber: [User Management](https://developer.spotify.com/personal/documentation/web-api/concepts/user-management), dibaca 9 Desember 2026. Keyakinan tinggi.
- Pemilik aplikasi wajib Spotify Premium. Sumber: [Access tiers](https://developer.spotify.com/personal/documentation/web-api/concepts/access-tiers), dibaca 9 Desember 2026. Keyakinan tinggi.
- Akun yang didaftarkan tidak perlu berlangganan untuk akses API umum, menurut staf forum. Sumber: [utas pembaruan Februari 2026](https://community.spotify.com/t5/Spotify-for-Developers/February-2026-Spotify-for-Developers-update-thread/td-p/7330564), tanpa tanggal per komentar. Keyakinan sedang.
- Apakah Premium Student memenuhi syarat pemilik aplikasi tidak disebut di sumber mana pun yang dibaca. Keyakinan rendah (belum terverifikasi).
- Perintah pemutar hanya bekerja untuk akun Premium. Sumber: [Control Playback](https://developer.spotify.com/personal/documentation/web-api/tutorials/control-playback), dibaca 9 Desember 2026. Keyakinan tinggi.
- Web Playback SDK tidak bisa dipakai akun Premium khusus HP. Sumber: [Web Playback SDK](https://developer.spotify.com/personal/documentation/web-playback-sdk), dibaca 9 Desember 2026. Keyakinan tinggi.
- Satu akun developer bisa membuat hingga 25 aplikasi (naik dari 1 pada Juli 2026), dan kuota Personal dihitung per akun developer. Sumber: [Changelog Juli 2026](https://developer.spotify.com/personal/documentation/web-api/references/changes/july-2026). Keyakinan tinggi.
- Aplikasi Personal tidak menerima email, negara, atau jenis langganan pengguna; field `product` dihapus dari profil pada Februari 2026. Sumber: [Scopes](https://developer.spotify.com/personal/documentation/web-api/concepts/scopes) dan [Changelog Februari 2026](https://developer.spotify.com/personal/documentation/web-api/references/changes/february-2026). Keyakinan tinggi.
- Redirect URI wajib HTTPS, kecuali loopback dengan IP eksplisit dan port; `localhost` ditolak; aplikasi mobile boleh skema khusus. Sumber: [Redirect URIs](https://developer.spotify.com/personal/documentation/web-api/concepts/redirect_uri), dibaca 9 Desember 2026. Keyakinan tinggi.
- Pada permintaan PKCE, Spotify menerima port loopback apa pun asalkan path-nya cocok dengan URI loopback yang terdaftar. Sumber: [Redirect URIs](https://developer.spotify.com/personal/documentation/web-api/concepts/redirect_uri). Keyakinan tinggi.
- Implicit grant, redirect HTTP, dan alias localhost dihapus pada 27 November 2025. Sumber: [blog migrasi OAuth](https://developer.spotify.com/blog/2025-10-14-reminder-oauth-migration-27-nov-2025), 14 Oktober 2025. Keyakinan tinggi.
- Access token berlaku 1 jam. Sumber: [Refresh Tokens](https://developer.spotify.com/personal/documentation/web-api/concepts/refresh-tokens), dibaca 9 Desember 2026. Keyakinan tinggi.
- Refresh token berlaku 6 bulan (180 hari) sejak otorisasi dan tidak diperpanjang oleh refresh. Sumber: [Refresh Tokens](https://developer.spotify.com/personal/documentation/web-api/concepts/refresh-tokens) dan [blog 18 Juni 2026](https://developer.spotify.com/blog/2026-06-18-refresh-token-expiration). Keyakinan tinggi.
- Refresh token yang kedaluwarsa atau dicabut menghasilkan galat `invalid_grant`. Sumber: [Refresh Tokens](https://developer.spotify.com/personal/documentation/web-api/concepts/refresh-tokens). Keyakinan tinggi.
- Scope `streaming` khusus untuk Web Playback SDK dan butuh Premium. Sumber: [Scopes](https://developer.spotify.com/personal/documentation/web-api/concepts/scopes). Keyakinan tinggi.

Endpoint dan batas laju

- `GET /playlists/{id}/tracks` diganti `GET /playlists/{id}/items`, dan isi playlist hanya dikirim untuk playlist milik pengguna. Sumber: [Changelog Februari 2026](https://developer.spotify.com/personal/documentation/web-api/references/changes/february-2026). Keyakinan tinggi.
- Batas `limit` pada pencarian turun menjadi maksimal 10 dengan bawaan 5. Sumber: [Changelog Februari 2026](https://developer.spotify.com/personal/documentation/web-api/references/changes/february-2026). Keyakinan tinggi.
- Field `external_ids` (termasuk ISRC) pada lagu dikembalikan. Sumber: [Changelog Maret 2026](https://developer.spotify.com/personal/documentation/web-api/references/changes/march-2026). Keyakinan tinggi.
- Endpoint audio features dan audio analysis berstatus deprecated dan restricted, dan tidak ada di spesifikasi OpenAPI Personal. Sumber: [OpenAPI Personal](https://developer.spotify.com/reference/web-api/open-api-schema-personal.yaml) dan [OpenAPI Business](https://developer.spotify.com/reference/web-api/open-api-schema-business.yaml), diunduh 9 Desember 2026. Keyakinan tinggi.
- Kuota dan batas laju sama-sama mengembalikan 429 dengan `Retry-After`; kuota habis ditandai `"reason": "QUOTA_EXCEEDED"`. Angka batasnya tidak dipublikasikan. Sumber: [Quotas and Rate Limits](https://developer.spotify.com/personal/documentation/web-api/concepts/rate-limits-personal). Keyakinan tinggi.
- `404` dari endpoint pemutar berarti tidak ada perangkat aktif; `403` bisa berarti bukan Premium, scope kurang, perangkat menolak perintah, atau akun belum terdaftar. Sumber: [Control Playback](https://developer.spotify.com/personal/documentation/web-api/tutorials/control-playback). Keyakinan tinggi.
- Urutan eksekusi perintah pemutar tidak dijamin. Sumber: [Start/Resume Playback](https://developer.spotify.com/personal/documentation/web-api/reference/start-a-users-playback). Keyakinan tinggi.

Sinkronisasi dan pemutar

- Field `timestamp` pada state pemutar adalah waktu terakhir state berubah, bukan waktu data diambil. Sumber: [Get Playback State](https://developer.spotify.com/personal/documentation/web-api/reference/get-information-about-the-users-current-playback). Keyakinan tinggi.
- Perilaku `timestamp` yang tetap selama lagu berjalan sudah dilaporkan sejak 2018. Sumber: [spotify/web-api issue 1073](https://github.com/spotify/web-api/issues/1073), 28 Oktober 2018. Keyakinan sedang.
- Seorang developer melaporkan `progress_ms` tertunda acak 0,5 sampai 1,5 detik. Sumber: [forum Spotify](https://community.spotify.com/t5/Spotify-for-Developers/Web-API-precise-playback-progress/td-p/6130785), 12 Juni 2024. Keyakinan rendah.
- Aplikasi Spotify di iPhone dilaporkan hilang dari daftar perangkat aktif saat berjalan di latar belakang dan dijeda. Sumber: [forum Spotify](https://community.spotify.com/t5/Spotify-for-Developers/Spotify-Web-Api-Device-goes-inactive-after-5-seconds-of-pausing/td-p/6521535), 19 November 2024. Keyakinan rendah.
- `device_id` tidak dijamin tetap dan harus diambil ulang secara berkala; sebagian model perangkat tidak muncul di daftar. Sumber: [Get Available Devices](https://developer.spotify.com/personal/documentation/web-api/reference/get-a-users-available-devices). Keyakinan tinggi.
- Dokumentasi resmi menyatakan Web Playback SDK didukung Chrome, Firefox, Safari, dan Edge di desktop serta HP Android dan iOS. Sumber: [Web Playback SDK](https://developer.spotify.com/personal/documentation/web-playback-sdk). Keyakinan tinggi.
- Di iOS, pemutaran SDK tidak dimulai otomatis setelah transfer dan butuh interaksi pengguna (`activateElement`). Sumber: [Web Playback SDK](https://developer.spotify.com/personal/documentation/web-playback-sdk) dan [tutorial SDK](https://developer.spotify.com/personal/documentation/web-playback-sdk/tutorials/getting-started). Keyakinan tinggi.
- `initialization_error` SDK paling mungkin disebabkan browser tanpa dukungan EME. Sumber: [referensi SDK](https://developer.spotify.com/personal/documentation/web-playback-sdk/reference). Keyakinan tinggi.
- SDK di Android WebView gagal dengan `EMEError: No supported keysystem was found`, tanpa penyelesaian. Sumber: [forum Spotify](https://community.spotify.com/t5/Spotify-for-Developers/Webplayback-does-not-work-in-android-webview/td-p/5291412), 8 November 2021. Keyakinan sedang.
- SDK di WKWebView dilaporkan mengalami gangguan AVAudioSession dan notification center. Sumber: [forum Spotify](https://community.spotify.com/t5/Spotify-for-Developers/Web-Playback-SDK-behavior-inside-WKWebView-on-iOS/td-p/7456028), 1 Juni 2026. Keyakinan rendah.
- SDK di Chrome Android gagal pada perangkat yang turun ke Widevine L3 dan pulih setelah pembaruan sistem. Sumber: [forum Spotify](https://community.spotify.com/t5/Spotify-for-Developers/The-Web-Playback-SDK-seems-to-no-longer-work-on-Android/td-p/6640921), tanggal tidak tertera. Keyakinan rendah.
- Web player Spotify di Firefox perlu DRM diaktifkan. Sumber: [bantuan web player Spotify](https://support.spotify.com/us/article/web-player-help/), dibaca 9 Desember 2026. Keyakinan tinggi.
- Field `timestamp` pada `WebPlaybackState` tidak ada di referensi resmi; field itu hanya ada di paket tipe komunitas. Sumber: [referensi SDK](https://developer.spotify.com/personal/documentation/web-playback-sdk/reference) dan [@types/spotify-web-playback-sdk 0.1.19](https://www.npmjs.com/package/@types/spotify-web-playback-sdk), 7 November 2023. Keyakinan sedang.
- Plugin `@jacquesbeets/capacitor-spotify` versi 0.4.1 membungkus App Remote SDK iOS dan Android serta Web Playback SDK. Sumber: [npm](https://www.npmjs.com/package/@jacquesbeets/capacitor-spotify), 11 Agustus 2026. Keyakinan sedang.
- Spotify Soloist adalah klien headless resmi untuk Linux, Mac Apple Silicon, dan Windows x86_64, bukan untuk HP. Sumber: [Spotify Soloist](https://developer.spotify.com/personal/documentation/soloist), dibaca 9 Desember 2026. Keyakinan tinggi.

Branding dan tautan

- Metadata Spotify wajib disertai logo Spotify; logo minimal 70 px dan ikon minimal 21 px di layar. Sumber: [Design and Branding Guidelines](https://developer.spotify.com/personal/documentation/design), dibaca 9 Desember 2026. Keyakinan tinggi.
- Sampul tidak boleh dipotong, diberi lapisan, atau dianimasikan; sudut dibulatkan 4 px di perangkat kecil dan sedang, 8 px di perangkat besar. Sumber: [Design and Branding Guidelines](https://developer.spotify.com/personal/documentation/design). Keyakinan tinggi.
- Konten Spotify tidak boleh diletakkan berdampingan dengan konten layanan serupa, dan merek Spotify tidak boleh dipasangkan dengan merek lain. Sumber: [Design and Branding Guidelines](https://developer.spotify.com/personal/documentation/design). Keyakinan tinggi.
- Aplikasi Spotify Android memakai nama paket `com.spotify.music`; di iOS skema `spotify` harus dicantumkan di `LSApplicationQueriesSchemes`. Sumber: [content linking Android](https://developer.spotify.com/personal/documentation/android/tutorials/content-linking) dan [content linking iOS](https://developer.spotify.com/personal/documentation/ios/tutorials/content-linking). Keyakinan tinggi.
- `canOpenUrl` di Android 11 ke atas butuh deklarasi paket atau skema di `AndroidManifest.xml`. Sumber: [Capacitor App Launcher](https://capacitorjs.com/docs/apis/app-launcher), dokumentasi v9. Keyakinan tinggi.

Layanan tempo pihak ketiga

- Ketentuan Deezer melarang memakai rekaman suara untuk membuat game dan menggabungkan konten dengan gambar visual atau audiovisual. Sumber: [Terms of Use Deezer for Developers](https://developers.deezer.com/termsofuse), "Last updated: 27 October 2026". Keyakinan tinggi.
- Pada sampel 100 lagu chart Deezer, 85 ber-`bpm` 0, dan semua lagu rilisan 2023 sampai 2026 di sampel ber-`bpm` 0. Sumber: uji langsung `https://api.deezer.com/chart/0/tracks`, 9 Desember 2026. Keyakinan sedang.
- Metadata ReccoBeats berasal dari data Spotify. Sumber: [Terms of Service ReccoBeats](https://reccobeats.com/docs/documentation/terms-of-service), "Last Updated: May 25, 2026". Keyakinan tinggi.
- Endpoint analisis ReccoBeats membatasi berkas 5 MB dan 30 detik. Sumber: [audio features extraction](https://reccobeats.com/docs/documentation/Analysis/audio-features-extraction), dibaca 9 Desember 2026. Keyakinan tinggi.
- SoundStat berbayar, memakai kunci API di header `x-api-key`, dan mengembalikan ringkasan ketukan tanpa posisi. Sumber: [soundstat.info](https://soundstat.info/), [terms](https://soundstat.info/terms.html), [OpenAPI](https://soundstat.info/api/v1/openapi.json), dibaca 9 Desember 2026. Keyakinan tinggi.
- GetSongBPM gratis dengan backlink wajib, kunci API wajib, dan 3.000 permintaan per jam. Sumber: potongan [halaman API GetSongBPM](https://getsongbpm.com/api) di hasil pencarian; halaman menolak akses otomatis. Keyakinan sedang.
- AcousticBrainz berhenti mengumpulkan data pada 2022; datanya CC0 dan API masih bisa diakses. Sumber: [acousticbrainz.org](https://acousticbrainz.org/), statistik terakhir 6 Juli 2022. Keyakinan tinggi.
- Batas API AcousticBrainz sekitar 10 permintaan per 10 detik per IP. Sumber: [dokumentasi API AcousticBrainz](https://acousticbrainz.readthedocs.io/api.html). Keyakinan tinggi.
- Analisis Spotify di Cyanite berada di balik izin fitur sejak 18 Maret 2025. Sumber: [changelog Cyanite](https://api-docs.cyanite.ai/blog/2025/03/18/2025-03-18-changelog-). Keyakinan tinggi.

Musik berlisensi terbuka

- API Jamendo boleh dipakai bebas untuk penggunaan nonkomersial. Sumber: [Jamendo API Terms of Use](https://devportal.jamendo.com/api_terms_of_use), terakhir diubah 17 September 2013. Keyakinan sedang (dokumen lama).
- Izin unduh lagu Jamendo ditentukan artis per lagu lewat `audiodownload_allowed`. Sumber: [dokumentasi tracks Jamendo](https://developer.jamendo.com/v3.0/tracks). Keyakinan tinggi.
- API audio Openverse bisa dipakai tanpa akun dengan batas 100 permintaan per menit dan 1.000 per hari untuk anonim. Sumber: header respons `https://api.openverse.org/v1/audio/`, 9 Desember 2026. Keyakinan sedang.
- Menurut CC BY 4.0, rekaman yang disinkronkan dengan gambar bergerak selalu menghasilkan Adapted Material. Sumber: [legalcode CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode.en). Keyakinan tinggi. Penerapannya pada visual game belum terverifikasi.
- Free Music Archive melarang tautan langsung ke berkas audionya dan permintaan otomatis. Sumber: [terms of use FMA](https://freemusicarchive.org/terms_of_use), dibaca 9 Desember 2026. Keyakinan tinggi.
- API Pixabay hanya mencakup gambar dan video. Sumber: [dokumentasi API Pixabay](https://pixabay.com/api/docs/), dibaca 9 Desember 2026. Keyakinan tinggi.

YouTube

- Pemutar YouTube tersemat minimal 200 x 200 px; untuk 16:9 disarankan minimal 480 x 270. Sumber: [Required Minimum Functionality](https://developers.google.com/youtube/terms/required-minimum-functionality), "Last updated 2026-12-03 UTC". Keyakinan tinggi.
- Tidak boleh ada lapisan, bingkai, atau elemen visual di depan bagian mana pun dari pemutar YouTube. Sumber: [Required Minimum Functionality](https://developers.google.com/youtube/terms/required-minimum-functionality), 3 Desember 2026. Keyakinan tinggi.
- Putar otomatis hanya boleh setelah lebih dari separuh pemutar terlihat. Sumber: [Required Minimum Functionality](https://developers.google.com/youtube/terms/required-minimum-functionality), 3 Desember 2026. Keyakinan tinggi.
- Pemutar di WebView wajib mengirim identitas aplikasi lewat header Referer. Sumber: [Required Minimum Functionality](https://developers.google.com/youtube/terms/required-minimum-functionality), 3 Desember 2026. Keyakinan tinggi.
- Klien API YouTube dilarang memisahkan atau mengisolasi komponen audio atau video. Sumber: [Developer Policies](https://developers.google.com/youtube/terms/developer-policies), "Last updated 2026-11-06 UTC". Keyakinan tinggi.
- Klien API YouTube dilarang memutar konten dari pemutar yang tidak terlihat di layar. Sumber: [Developer Policies](https://developers.google.com/youtube/terms/developer-policies), 6 November 2026. Keyakinan tinggi.
- Klien API YouTube dilarang mengunduh, menyimpan, atau menyediakan konten untuk diputar offline. Sumber: [Developer Policies](https://developers.google.com/youtube/terms/developer-policies), 6 November 2026. Keyakinan tinggi.
- Klien API YouTube dilarang memberi insentif atau hadiah untuk menonton konten. Sumber: [Developer Policies](https://developers.google.com/youtube/terms/developer-policies), 6 November 2026. Keyakinan tinggi. Apakah skor game termasuk hadiah belum terverifikasi.
- Empat dokumen kebijakan YouTube yang dibaca tidak menyebut game secara khusus. Sumber: [Developer Policies](https://developers.google.com/youtube/terms/developer-policies), [panduan kebijakan](https://developers.google.com/youtube/terms/developer-policies-guide) (14 September 2026), [Terms of Service](https://developers.google.com/youtube/terms/api-services-terms-of-service) (6 November 2026), dan Required Minimum Functionality. Keyakinan sedang.
- `playlists.list` dengan `mine=true` mengembalikan playlist milik pengguna yang login; `maxResults` 0 sampai 50. Sumber: [playlists.list](https://developers.google.com/youtube/v3/docs/playlists/list), dibaca 10 Desember 2026. Keyakinan tinggi.
- `videos.list` dengan `myRating=like` mengembalikan video yang disukai pengguna dan butuh OAuth 2.0; `maxResults` 1 sampai 50. Sumber: [videos.list](https://developers.google.com/youtube/v3/docs/videos/list), dibaca 10 Desember 2026. Keyakinan tinggi.
- Akses playlist Liked Music khusus YouTube Music lewat Data API belum terverifikasi. Keyakinan rendah.
- Presisi `getCurrentTime()` pada IFrame Player API tidak didokumentasikan. Sumber: [IFrame Player API](https://developers.google.com/youtube/iframe_api_reference), "Last updated 2026-12-03 UTC". Keyakinan sedang.

## Platform, instalasi, dan rilis

Ringkasan ini menggabungkan riset dokumen platform dengan pemeriksaan dan uji build di Mac pengembangan pada 2026-12-09. Tingkat keyakinan: tinggi untuk dokumen resmi atau uji langsung, sedang untuk sumber sekunder atau dokumen resmi yang saling bertentangan, rendah untuk dugaan yang belum diuji.

### Temuan

Toolchain dan Capacitor 9:

- Capacitor CLI 9.1.1 (terbit 2026-12-07) mensyaratkan Node.js 24 ke atas lewat `engines: ">=24.0.0"`; Node 24 membawa npm 11. Sumber: [registry npm @capacitor/cli](https://registry.npmjs.org/@capacitor/cli), [Capacitor: Updating to 9.0](https://capacitorjs.com/docs/updating/9-0), v9. Keyakinan tinggi.
- Capacitor 9 butuh Xcode 27.0 ke atas dan target iOS minimum 16.0. Sumber: [Capacitor: Environment setup](https://capacitorjs.com/docs/getting-started/environment-setup), v9. Keyakinan tinggi.
- Capacitor 9 meminta Android Studio 2026.1.4 ke atas dan SDK platform API 26 ke atas. Sumber: [Capacitor: Environment setup](https://capacitorjs.com/docs/getting-started/environment-setup), v9. Keyakinan tinggi.
- Template Android Capacitor CLI 9.1.1 berisi `minSdkVersion = 26`, `compileSdkVersion = 37`, `targetSdkVersion = 37`, AGP 9.4.1, Gradle wrapper 9.8.2, dan Java 21 (`JavaVersion.VERSION_21`). Sumber: isi paket [@capacitor/cli 9.1.1](https://registry.npmjs.org/@capacitor/cli/-/cli-9.1.1.tgz) dan [@capacitor/android 9.1.1](https://registry.npmjs.org/@capacitor/android/-/android-9.1.1.tgz), diperiksa 2026-12-09. Keyakinan tinggi.
- AGP 9.4 mensyaratkan JDK minimum 17, Gradle minimum 9.6.0, dan mendukung API level hingga 37. Sumber: [AGP 9.4.0 release notes](https://developer.android.com/build/releases/agp-9-4-0-release-notes), September 2026. Keyakinan tinggi.
- Gradle 9.x berjalan di JVM 17 sampai 27; dukungan Java 27 mulai Gradle 9.8.0. Sumber: [Gradle compatibility matrix](https://docs.gradle.org/current/userguide/compatibility.html), halaman untuk Gradle 9.9.3. Keyakinan tinggi.
- Gradle yang dijalankan dari terminal memakai `JAVA_HOME`, sedangkan tombol di Android Studio memakai JDK di pengaturan IDE. Sumber: [Android Developers: Java versions in Android builds](https://developer.android.com/build/jdks). Keyakinan tinggi.
- Template iOS Capacitor 9 memakai Swift Package Manager secara bawaan (`npx cap add ios` tanpa opsi menghasilkan `App.xcodeproj` dan `CapApp-SPM/Package.swift`, tanpa `.xcworkspace`), dan Capacitor dibangun dari `node_modules/@capacitor/ios`. Sumber: [Capacitor: Updating to 9.0](https://capacitorjs.com/docs/updating/9-0) dan uji langsung 2026-12-09. Keyakinan tinggi.
- Di Capacitor 9, opsi `cap run` `-l`, `--host`, `--port`, dan `--https` diganti satu opsi `--url`. Sumber: [Capacitor: Updating to 9.0](https://capacitorjs.com/docs/updating/9-0). Keyakinan tinggi.
- Template proyek Xcode Capacitor 9 mengisi `CFBundleShortVersionString` dan `CFBundleVersion` dari build setting `MARKETING_VERSION` dan `CURRENT_PROJECT_VERSION`. Sumber: isi template `ios-spm-template.tar.gz` di @capacitor/cli 9.1.1. Keyakinan tinggi.
- Template `.gitignore` Android dari Capacitor 9.1.1 hanya memuat `*.jks` dan `*.keystore` sebagai baris komentar, jadi keystore tidak otomatis diabaikan git. Sumber: isi template Android @capacitor/cli 9.1.1. Keyakinan tinggi.

Uji langsung di Mac pengembangan (2026-12-09, Xcode 27.2, Node 24.22.3, halaman uji Vite, bukan game lengkap):

- `capacitor.config.ts` dibaca oleh Capacitor CLI 9.1.1 dengan TypeScript 6.0.3. Keyakinan tinggi.
- Build iOS simulator (`xcodebuild ... -sdk iphonesimulator`) lulus dalam sekitar 22 detik. Keyakinan tinggi.
- Build iOS perangkat tanpa tanda tangan (`CODE_SIGNING_ALLOWED=NO`, `-sdk iphoneos`) lulus; IPA hasil kemas 0,7 MB, `codesign` melaporkan "code object is not signed at all", bundle id `id.my.ngiliyun.fantasticbeat`, `MinimumOSVersion` 16.0. Keyakinan tinggi.
- `npx cap add android` menjalankan sinkronisasi Gradle sekitar 148 detik pada percobaan pertama. `./gradlew assembleDebug` dengan JetBrains Runtime 21.0.10 lulus dalam sekitar 65 detik, menghasilkan APK debug 4,6 MB, `minSdkVersion` 26, `targetSdkVersion` 37, sertifikat "Android Debug". Gradle memperingatkan fitur usang yang tidak kompatibel dengan Gradle 10. Android Studio terpasang versi 2026.1.2, di bawah minimum 2026.1.4, tetapi build terminal tidak terpengaruh. Keyakinan tinggi.
- Mesin ini punya OpenJDK 27 (Homebrew, bawaan `java_home`) dan JetBrains Runtime 21.0.10 (Android Studio), Android SDK platform 35 sampai 37, build-tools 34 sampai 37, AVD `Pixel_10_Pro`, runtime simulator iOS 26.5. Keyakinan tinggi.

Distribusi Android:

- Di Android 8.0 (API 26) ke atas, pemasangan aplikasi dari luar Play diizinkan per aplikasi sumber lewat layar "Install unknown apps"; Android 7.1.1 ke bawah memakai sakelar global "Unknown sources". Sumber: [Android Developers: Alternative distribution options](https://developer.android.com/distribute/marketing-tools/alternative-distribution#unknown-sources). Keyakinan tinggi.
- Verifikasi developer Android berlaku mulai 30 September 2026 di Brasil, Indonesia, Singapura, dan Thailand untuk perangkat bersertifikat Android 8 ke atas, dan meluas global pada 2027. Sumber: [developer.android.com/developer-verification](https://developer.android.com/developer-verification). Keyakinan tinggi.
- Cakupan verifikasi untuk APK yang dipasang langsung tidak seragam di dokumen resmi: FAQ menyebut aplikasi tak terdaftar tidak bisa dipasang "from participating stores", sedangkan halaman akun distribusi terbatas menyebut nama paket tak terdaftar "will no longer be installable on certified Android devices in those regions". Sumber: [FAQ](https://developer.android.com/developer-verification/guides/faq), [Limited distribution](https://developer.android.com/developer-verification/guides/limited-distribution). Keyakinan sedang.
- Pemasangan lewat ADB tetap bisa tanpa verifikasi. Sumber: [FAQ](https://developer.android.com/developer-verification/guides/faq), entri diperbarui 3 September 2025. Keyakinan tinggi.
- Akun distribusi terbatas gratis, tanpa identitas pemerintah, butuh akun Google dengan verifikasi 2 langkah dan profil pembayaran Google, dan bisa membagikan aplikasi ke paling banyak 50 perangkat lewat QR atau tautan. Blog Maret 2026 masih menyebut 20 perangkat. Sumber: [Limited distribution](https://developer.android.com/developer-verification/guides/limited-distribution), [blog 30 Maret 2026](https://android-developers.googleblog.com/2026/03/android-developer-verification-rolling-out-to-all-developers.html). Keyakinan sedang untuk angka perangkat.
- Advanced flow: nyalakan mode developer, mulai ulang, tunggu satu hari, verifikasi biometrik atau PIN, lalu izin berlaku 7 hari atau tanpa batas, dengan peringatan "Install Anyway". Sumber: [blog 19 Maret 2026](https://android-developers.googleblog.com/2026/03/android-developer-verification.html). Keyakinan sedang (rincian bisa berubah sejak blog).
- `assembleDebug` menghasilkan APK yang ditandatangani kunci debug dan sudah di-zipalign; contoh `keytool -genkey -v -keystore ... -keyalg RSA -keysize 2048 -validity 10000 -alias ...` membuat kunci berlaku 10.000 hari; dokumentasi memperingatkan bahwa kata sandi yang ditulis di `build.gradle` terlihat. Sumber: [Android Developers: Build your app from the command line](https://developer.android.com/build/building-cmdline). Keyakinan tinggi.

Distribusi iOS:

- Personal Team (Apple Account tanpa keanggotaan berbayar): paling banyak 10 App ID dan 3 perangkat, masing-masing kedaluwarsa setelah 7 hari; paling banyak 3 aplikasi per perangkat; profil pemasangan kedaluwarsa 7 hari sejak dibuat. Sumber: [Apple Developer: Compare memberships](https://developer.apple.com/support/compare-memberships/), diakses 2026-12-09. Keyakinan tinggi.
- Developer Mode dinyalakan di Privacy and Security, bagian Security; perangkat dimulai ulang, lalu dikonfirmasi dengan Enable dan kode sandi; sakelar hanya muncul setelah perangkat dipasangkan dengan Mac. Sumber: [Apple: Enabling Developer Mode on a device](https://developer.apple.com/documentation/xcode/enabling-developer-mode-on-a-device). Keyakinan tinggi.
- Aplikasi dari developer yang belum dipercaya dibuka setelah developer dipercaya di Settings > General > VPN and Device Management; artikel Apple membahas aplikasi enterprise, dan nama bagian untuk Personal Team belum terverifikasi. Sumber: [support.apple.com/118254](https://support.apple.com/118254). Keyakinan sedang.
- iPhone 12 termasuk perangkat yang mendapat iOS 27. Sumber: [MacRumors, 14 September 2026](https://www.macrumors.com/2026/09/14/ios-27-compatible-iphones/). Keyakinan sedang (sumber sekunder).
- Sideloadly menyatakan dukungan iOS 7 sampai iOS 27 ke atas, Apple ID gratis, masa berlaku 7 hari, dan penandatanganan ulang otomatis; versi v0.80.0. Halaman resmi tidak menyebut apakah IPA tanpa tanda tangan diterima. Sumber: [sideloadly.io](https://sideloadly.io/), diakses 2026-12-09. Keyakinan sedang.
- AltStore Classic memasang .ipa apa pun, aplikasi kedaluwarsa 7 hari, paling banyak 3 aplikasi aktif dan 10 App ID, dan butuh Developer Mode di iOS 16 ke atas. Sumber: [AltStore FAQ](https://faq.altstore.io/llms-full.txt). Keyakinan tinggi.

Web:

- URL bawaan situs proyek GitHub Pages adalah `http(s)://<owner>.github.io/<repositoryname>`, dengan satu situs per repositori. Sumber: [GitHub Docs: About GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/about-github-pages). Keyakinan tinggi.
- Penerbitan lewat workflow kustom dipilih di Settings > Pages > Build and deployment > Source > GitHub Actions. Sumber: [GitHub Docs: Configuring a publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site). Keyakinan tinggi.
- Di Safari iPhone, situs dijadikan app lewat Share > Add to Home Screen (bisa ditambah lewat Edit Actions) dengan sakelar Open as Web App. Sumber: [iPhone User Guide: Turn a website into an app in Safari](https://support.apple.com/en-us/guide/iphone/iphea86e5236/ios), edisi iOS 26 dan 27. Keyakinan tinggi.

API web dan WebView (dari data @mdn/browser-compat-data 8.1.12, terbit 2026-12-03, kecuali disebut lain):

- `navigator.audioSession` hanya ada di Safari dan WebView iOS 16.4 ke atas; tidak ada di Chrome, Chrome Android, maupun Android WebView. Keyakinan tinggi.
- Tipe sesi audio bawaan WebKit adalah `ambient`, sehingga audio web ikut bisu saat sakelar senyap iPhone aktif; sejak iOS 17 `navigator.audioSession.type = "playback"` mengatasinya. Sumber: [WebKit bug 237322](https://bugs.webkit.org/show_bug.cgi?id=237322), komentar Jean-Yves Avenard 2024-09-25. Keyakinan tinggi.
- Di kode WebKit, tipe `playback` dipetakan ke kategori MediaPlayback, sedangkan `ambient` dan `transient` dipetakan ke AmbientSound; proses GPU WebKit di iOS mengelola kategori sesi audio sendiri (`setShouldManageAudioSessionCategory(true)`). Sumber: [DOMAudioSession.cpp](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/Modules/audiosession/DOMAudioSession.cpp), [GPUProcess.cpp](https://github.com/WebKit/WebKit/blob/main/Source/WebKit/GPUProcess/GPUProcess.cpp), cabang main per 2026-12-09. Keyakinan tinggi untuk isi kode; dampak terhadap pengaturan AVAudioSession dari aplikasi Capacitor belum diuji (keyakinan rendah).
- Screen Wake Lock: Chrome dan Android WebView 84 ke atas; Safari iOS dan WebView iOS penuh sejak 18.4, parsial 16.4 sampai 18.3 (tidak bekerja di Home Screen Web App). Perbaikan untuk Home Screen Web App rilis di iOS 18.4. Sumber: data BCD dan [WebKit bug 254545](https://bugs.webkit.org/show_bug.cgi?id=254545). Keyakinan tinggi untuk browser; perilaku di WKWebView aplikasi Capacitor belum diuji (keyakinan sedang).
- `AudioContext.outputLatency`: Chrome dan Android WebView 102, Safari dan WebView iOS 18.4. Di kode WebKit, nilainya 0 selama konteks tidak sedang memutar. Sumber: BCD dan [AudioContext.cpp](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/Modules/webaudio/AudioContext.cpp). Keyakinan tinggi.
- `AudioContext.getOutputTimestamp` dan `baseLatency`: Chrome dan Android WebView 57 dan 58, Safari iOS dan WebView iOS 14.5. Keyakinan tinggi.
- WebGL2: Chrome Android dan Android WebView 58, Safari iOS dan WebView iOS 15. Keyakinan tinggi.
- `navigator.vibrate` tidak ada di Safari iOS maupun WebView iOS. Keyakinan tinggi.
- `ScreenOrientation.lock` tidak ada di Android WebView maupun iOS. Keyakinan tinggi.
- Fullscreen API di Safari iOS hanya untuk iPad, tidak untuk iPhone, dan tidak ada di WebView iOS. Keyakinan tinggi.
- Gamepad API di WKWebView hanya aktif bila WKWebView menjadi first responder; masalahnya diperbaiki di WebKit 279124@main (Mei 2024). Sumber: [WebKit bug 269292](https://bugs.webkit.org/show_bug.cgi?id=269292). Keyakinan sedang untuk perilaku di Capacitor.

Format audio untuk `decodeAudioData`:

- Safari 27.2 memperbaiki `decodeAudioData()` yang gagal dengan `EncodingError` pada berkas AAC/M4A yang valid. Sumber: [Safari 27.2 release notes](https://developer.apple.com/documentation/safari-release-notes/safari-27_2-release-notes). Keyakinan tinggi; versi iOS yang terdampak belum dipastikan.
- Safari menambah Ogg Opus dan Ogg Vorbis di iOS 18.4, dan Vorbis di iOS 17.4. Sumber: [Safari 18.4](https://developer.apple.com/documentation/safari-release-notes/safari-18_4-release-notes), [Safari 17.4](https://developer.apple.com/documentation/safari-release-notes/safari-17_4-release-notes). Keyakinan tinggi.
- Chromium mendukung FLAC, MP3, Opus, Vorbis, dan PCM/WAV; AAC tercatat sebagai codec proprietary "Limited to Google Chrome". Dukungan AAC di Android WebView tidak dijelaskan halaman itu. Sumber: [chromium.org/audio-video](https://www.chromium.org/audio-video/). Keyakinan sedang.

Plugin:

- `@capacitor-community/keep-awake` versi terbaru 8.0.1 (2026-04-16), peer `@capacitor/core >=8.0.0`, masih memakai AGP 8.13 dan pola `project.hasProperty` yang menurut panduan plugin Capacitor 9 memicu peringatan di Gradle 9; belum ada rilis khusus Capacitor 9. Sumber: [registry npm](https://registry.npmjs.org/@capacitor-community/keep-awake), [Capacitor: Updating plugins to 9.0](https://capacitorjs.com/docs/updating/plugins/9-0). Keyakinan tinggi untuk metadata; kompatibilitas nyata belum diuji (keyakinan rendah).
- Plugin resmi `@capacitor/app`, `browser`, `haptics`, `status-bar`, `splash-screen`, dan `screen-orientation` sudah versi 9.0.x (2026-11-30) dengan peer `@capacitor/core >=9.0.0`. Sumber: registry npm. Keyakinan tinggi.

## Pipeline beatmap dan analisis audio

Ringkasan riset untuk [06-PIPELINE-BEATMAP.md](06-PIPELINE-BEATMAP.md). Diperiksa 9 Desember 2026 dari ekstrak riset awal, berkas mentah yang diunduh (PDF makalah, kode sumber, README), dan verifikasi tambahan lewat kode sumber mir_eval, Crossref, arXiv, PubMed, Europe PMC, dan GitHub. Setiap butir memuat satu fakta, sumbernya, tanggal atau versi sumber, dan tingkat keyakinan.

### Temuan

#### Pembuatan chart otomatis

- Dance Dance Convolution membagi pembuatan chart menjadi step placement (kapan langkah diletakkan) dan step selection (langkah mana yang dipilih). Sumber: [Donahue, Lipton, dan McAuley, arXiv 1703.06891](https://arxiv.org/abs/1703.06891), v3 21 Juni 2017, terbit di ICML 2017 (PMLR 70). Keyakinan: tinggi.
- Sebuah penelitian 2026 memakai encoder transkripsi musik untuk membuat chart dengan alasan "most chart times are note onsets". Sumber: [An, Pruyne, Donahue, dan Jeong, arXiv 2610.14955](https://arxiv.org/abs/2610.14955), 10 Oktober 2026, pracetak. Keyakinan: tinggi untuk isi abstrak.
- GenéLive! memberi jaringannya "beat guide" bernilai 2 untuk ketukan pertama birama, 1 untuk ketukan lain, dan 0 untuk bingkai bukan ketukan, dihitung dari BPM dan birama. Sumber: [Takada dkk., arXiv 2202.12823](https://arxiv.org/abs/2202.12823), v2 20 Desember 2022, terbit di AAAI 2023 ([DOI](https://doi.org/10.1609/aaai.v37i4.25657)). Keyakinan: tinggi.
- GenéLive! melaporkan F1 mikro 0,8019 dibanding 0,7514 untuk Dance Dance Convolution pada data Love Live! All Stars, dengan nada dianggap benar bila dalam ±50 ms. Sumber: sama, versi HTML arXiv v2. Keyakinan: sedang (dibaca lewat ringkasan alat).
- Pada chart Love Live!, lebih dari 97% nada tingkat mudah juga muncul di tingkat yang lebih sulit. Sumber: sama. Keyakinan: sedang.
- Penerapan GenéLive! di KLab dilaporkan memangkas waktu pembuatan chart dari sekitar 40 menjadi sekitar 20 jam per lagu; angka ini klaim perusahaan sendiri. Sumber: sama. Keyakinan: sedang.
- TaikoNation mendefinisikan patterning sebagai penempatan objek permainan relatif satu sama lain sehingga membentuk pola yang selaras dengan peristiwa di lagu, dan menyebutnya penanda penting mutu chart. Sumber: [Halina dan Guzdial, arXiv 2107.12506](https://arxiv.org/abs/2107.12506), 26 Juli 2021, PCG Workshop 2021 ([DOI](https://doi.org/10.1145/3472538.3472589)). Keyakinan: tinggi.
- Liang, Li, dan Ikeda melatih pembuat chart osu! mode 4K dengan data dari sekitar 300 pembuat, 473 lagu, dan 1.655 beatmap. Sumber: [Liang dkk., LNCS 11863, hlm. 134–145](https://doi.org/10.1007/978-3-030-34644-7_11), 2019, PDF repositori JAIST. Keyakinan: tinggi.
- Liang dkk. mencatat bahwa tombol tahan dalam game ritme umumnya berpasangan dengan bunyi panjang, dan memakai ekstraksi melodi untuk menemukannya. Sumber: sama. Keyakinan: tinggi.
- STRUM melaporkan F1 drum 0,838, bass 0,694, gitar 0,651, dan vokal 0,539 pada 30 lagu dengan toleransi ±100 ms. Sumber: [Opria, arXiv 2605.12135](https://arxiv.org/abs/2605.12135), 12 Mei 2026, pracetak. Keyakinan: sedang (belum ditelaah sejawat).
- STRUM memproses gitar dan bass dengan detektor onset neural ditambah pelacakan pitch satu nada. Sumber: sama. Keyakinan: sedang.

#### Deteksi onset

- Ambang tetap cenderung melewatkan onset di bagian pelan dan mendeteksi berlebihan di bagian keras; ambang berbasis median setempat lebih tahan terhadap pencilan. Sumber: [Bello dkk., IEEE TSAP 13(5)](https://doi.org/10.1109/TSA.2005.851998), 2005. Keyakinan: tinggi.
- Bello dkk. menghitung deteksi benar bila onset berada dalam jendela 50 ms dari anotasi. Sumber: sama. Keyakinan: tinggi.
- Dixon memakai jendela 2.048 sampel (46 ms) pada 44,1 kHz dengan hop 441 sampel (10 ms). Sumber: [Dixon, DAFx-06, hlm. 133–137](https://dafx.de/paper-archive/details/_kscRgr98aSFW4l-j1YJuA), 2006. Keyakinan: tinggi.
- Dixon memilih puncak dengan maksimum setempat w = 3, rata-rata setempat berpengali m = 3, ambang δ, dan ambang eksponensial g_α. Sumber: sama. Keyakinan: tinggi.
- Pada data piano kompleks Dixon, spectral flux mencapai F-measure 0,964, sedangkan metode domain kompleks 0,966. Sumber: sama. Keyakinan: tinggi.
- Böck, Krebs, dan Schedl melaporkan magnitudo logaritmik dan adaptive whitening sama-sama mengungguli metode tanpa prapemrosesan. Sumber: [Böck dkk., ISMIR 2012](https://doi.org/10.5281/zenodo.1416036). Keyakinan: tinggi.
- Böck dkk. (2012) menemukan parameter kompresi magnitudo sangat memengaruhi kurva kinerja. Sumber: sama. Keyakinan: tinggi.
- Böck dkk. (2012) memakai bingkai 23 ms (2.048 sampel pada 44,1 kHz) dengan hop 10 ms. Sumber: sama. Keyakinan: tinggi.
- Parameter pemilihan puncak terbaik Böck dkk. (2012) adalah w1 = 3 dan w3 antara 4 dan 12 bingkai, ditambah w2 = 3, w4 = 1, w5 = 0 untuk mode offline. Sumber: sama. Keyakinan: tinggi.
- SuperFlux menurunkan deteksi palsu pada potongan musik berdawai dari 185 menjadi 118 (36%) dalam mode online. Sumber: [Böck dan Widmer, DAFx-13, hlm. 55–61](https://dafx.de/paper-archive/details/0oee-99Z88WL7pSo749gcA), 2013. Keyakinan: tinggi.
- Evaluasi SuperFlux memakai jendela ±25 ms dan menggabungkan onset rujukan yang berjarak kurang dari 30 ms. Sumber: sama. Keyakinan: tinggi.
- Makalah SuperFlux mencatat metode terbaik saat itu sudah melampaui F-measure 0,95 pada bunyi perkusif. Sumber: sama. Keyakinan: tinggi.
- Detektor onset CNN Schlüter dan Böck memakai spektrogram mel 80 pita dari 27,5 Hz sampai 16 kHz dengan jendela 23, 46, dan 93 ms dan hop 10 ms, pada data sekitar 100 menit dengan 26 ribu onset. Sumber: [Schlüter dan Böck, ICASSP 2014, hlm. 6979–6983](https://doi.org/10.1109/ICASSP.2014.6854953). Keyakinan: tinggi.
- Nilai bawaan pemilihan puncak `onset_detect` librosa adalah pre_max 30 ms, post_max 0 ms, pre_avg 100 ms, post_avg 100 ms, wait 30 ms, dan delta 0,07. Sumber: [librosa](https://github.com/librosa/librosa) `onset.py`, rilis 1.0.1 (12 November 2026). Keyakinan: tinggi.

#### Tempo dan ketukan

- Fungsi tujuan pelacak ketukan Ellis menjumlahkan kekuatan onset di setiap ketukan dan biaya transisi −(log(Δt/τp))² yang dibobot α. Sumber: [Ellis, JNMR 36(1), 51–60](https://doi.org/10.1080/09298210701653344), 2007; salinan PDF di [halaman kuliah University of Rochester](https://hajim.rochester.edu/ece/sites/zduan/teaching/ece472/reading/Ellis_2007.pdf). Keyakinan: tinggi.
- Kode contoh Ellis mencari ketukan pendahulu dari 2 periode sampai 0,5 periode ke belakang. Sumber: sama. Keyakinan: tinggi.
- Bobot tempo Ellis adalah Gaussian di sumbu log2 dengan pusat 0,5 s (120 BPM) dan lebar 1,4 oktaf, disetel dari data ketukan 40 orang di data latih MIREX-06. Sumber: sama. Keyakinan: tinggi.
- α default Ellis adalah 400; nilai terbaik pada 20 contoh latih MIREX-06 adalah 680 (akurasi 58,8%), yang menurut Ellis bisa berlebihan untuk musik pada umumnya. Sumber: sama. Keyakinan: tinggi.
- Sistem Ellis umumnya bisa mengikuti perubahan tempo sekitar ±10% dari tempo sasaran. Sumber: sama. Keyakinan: tinggi.
- Amplop onset Ellis dibuat dari audio 8 kHz, STFT 32 ms dengan langkah 4 ms, 40 pita mel dalam dB, selisih setengah gelombang, filter lolos-tinggi sekitar 0,4 Hz, dan penghalusan Gaussian sekitar 20 ms. Sumber: sama. Keyakinan: tinggi.
- Nilai bawaan `beat_track` librosa adalah sr 22.050, hop 512, start_bpm 120, tightness 100, dan trim aktif. Sumber: [librosa](https://github.com/librosa/librosa) `beat.py`, rilis 1.0.1. Keyakinan: tinggi.
- Beat This! memakai spektrogram log-mel 22.050 Hz dengan n_fft 1.024, hop 441, dan 128 pita mel dari 30 sampai 11.000 Hz. Sumber: [CPJKU/beat_this](https://github.com/CPJKU/beat_this) `preprocessing.py`, diperiksa 9 Desember 2026. Keyakinan: tinggi.
- Pascaproses minimal Beat This! mengambil puncak prediksi per bingkai dan membuang puncak yang berdekatan; pascaproses DBN opsional memakai madmom dengan 3 atau 4 ketukan per birama dan rentang 55 sampai 215 BPM. Sumber: sama, `postprocessor.py`. Keyakinan: tinggi.
- README Beat This! menyatakan kode dan bobot yang dipublikasikan berlisensi MIT, dan mengingatkan bahwa sebagian data latihnya berhak cipta penuh atau berlisensi Creative Commons terbatas. Sumber: sama, README. Keyakinan: tinggi.
- Ukuran checkpoint Beat This! sekitar 78 MB untuk final0 dan sekitar 8,1 MB untuk small0. Sumber: sama, README. Keyakinan: tinggi.
- Ekspor ONNX komunitas untuk checkpoint final0 tersedia di shiwano/beat-this-onnx (MIT): fp32, opset 17, masukan [1, frames, 128], keluaran logit ketukan dan downbeat per bingkai 20 ms. Sumber: [shiwano/beat-this-onnx](https://github.com/shiwano/beat-this-onnx), diperbarui 5 Oktober 2026. Keyakinan: tinggi untuk isi README; mutu ekspor belum diuji.
- Penelitian pelacakan ketukan dan downbeat bersama dengan jaringan saraf berulang tersedia dari Böck, Krebs, dan Widmer. Sumber: [ISMIR 2016](https://doi.org/10.5281/zenodo.1415836). Keyakinan: tinggi untuk metadata; isi tidak dibaca.
- Kode madmom berlisensi gaya BSD; lisensi berkas model dan datanya belum terverifikasi. Sumber: [CPJKU/madmom](https://github.com/CPJKU/madmom) `LICENSE`. Keyakinan: sedang.

#### Pitch dan garis bass

- YIN adalah penaksir frekuensi dasar untuk ucapan dan musik yang memakai fungsi selisih ternormalisasi dan ambang mutlak. Sumber: [de Cheveigné dan Kawahara, JASA 111(4), 1917–1930](https://doi.org/10.1121/1.1458024), 2002. Keyakinan: tinggi untuk metadata dan garis besar algoritme; angka evaluasi makalah tidak dibaca.
- PYIN menambahkan distribusi ambang probabilistik pada YIN. Sumber: [Mauch dan Dixon, ICASSP 2014, hlm. 659–663](https://doi.org/10.1109/ICASSP.2014.6853678). Keyakinan: tinggi.
- librosa merekomendasikan fmin C2 (sekitar 65 Hz) dan fmax C7 (sekitar 2.093 Hz) untuk `pyin`, dengan bingkai bawaan 2.048 sampel (sekitar 93 ms pada 22.050 Hz). Sumber: [librosa](https://github.com/librosa/librosa) `pitch.py`, rilis 1.0.1. Keyakinan: tinggi.
- librosa memperingatkan bila kurang dari dua periode fmin muat di dalam bingkai YIN atau PYIN. Sumber: sama. Keyakinan: tinggi.
- CREPE (MIT) bekerja pada 16 kHz dengan langkah bawaan 10 ms dan 360 bin pitch selebar 20 sen, dengan kapasitas model tiny sampai full. Sumber: [marl/crepe](https://github.com/marl/crepe) README; [Kim dkk., ICASSP 2018, hlm. 161–165](https://doi.org/10.1109/ICASSP.2018.8461329). Keyakinan: tinggi.
- Model demo TF.js CREPE di cabang gh-pages berukuran total sekitar 2 MB (jumlah shard). Sumber: [marl/crepe](https://github.com/marl/crepe) cabang gh-pages. Keyakinan: tinggi.
- Basic Pitch versi TypeScript mensyaratkan audio mono 22.050 Hz dan memakai hop FFT 256 (86 bingkai per detik). Sumber: [spotify/basic-pitch-ts](https://github.com/spotify/basic-pitch-ts) `src/inference.ts`. Keyakinan: tinggi.
- Paket npm @spotify/basic-pitch 1.0.1 (Apache-2.0) terbit 5 Agustus 2022 dan memuat berkas model sekitar 0,74 MB dan 0,18 MB. Sumber: [npm](https://www.npmjs.com/package/@spotify/basic-pitch), data registri 9 Desember 2026. Keyakinan: tinggi.
- Pada uji makalah Basic Pitch, berkas 7 menit 45 detik diproses dalam 24 detik dengan memori puncak 951 MB di MacBook Pro 2017. Sumber: [Bittner dkk., ICASSP 2022, hlm. 781–785](https://doi.org/10.1109/ICASSP43922.2022.9746549); [arXiv 2203.09893](https://arxiv.org/abs/2203.09893). Keyakinan: tinggi.
- Model Basic Pitch tidak dilatih pada campuran banyak instrumen; makalahnya berfokus pada rekaman polifonik satu kelas instrumen. Sumber: sama. Keyakinan: tinggi.
- Transkripsi melodi, garis bass, dan akor dari musik polifonik sudah diteliti sejak setidaknya 2008. Sumber: [Ryynänen dan Klapuri, Computer Music Journal 32(3), 72–86](https://doi.org/10.1162/comj.2008.32.3.72). Keyakinan: tinggi untuk metadata; isi tidak dibaca.
- Transkripsi rekaman bass solo diteliti oleh Abeßer dan Schuller. Sumber: [IEEE/ACM TASLP 25(9), 1741–1750](https://doi.org/10.1109/TASLP.2017.2702384), 2017. Keyakinan: tinggi untuk metadata; isi tidak dibaca.
- Transkripsi drum otomatis memiliki ulasan tersendiri, sehingga klasifikasi kick, snare, dan hi-hat dari rekaman campuran tidak sepele. Sumber: [Wu dkk., IEEE/ACM TASLP 26(9), 1457–1483](https://doi.org/10.1109/TASLP.2018.2830113), 2018. Keyakinan: tinggi untuk metadata; isi tidak dibaca.

#### Pemisahan sumber

- Repo facebookresearch/demucs sudah diarsipkan, sedangkan adefossez/demucs (MIT) adalah versi resmi yang masih dirawat. Sumber: [GitHub facebookresearch/demucs](https://github.com/facebookresearch/demucs) dan [adefossez/demucs](https://github.com/adefossez/demucs), diperiksa 9 Desember 2026. Keyakinan: tinggi.
- README Demucs menyatakan lisensi bobotnya tidak jelas: MusDB berisi data yang hanya boleh dipakai untuk riset, dan htdemucs_6s dilatih hanya dengan data internal Meta. Sumber: [adefossez/demucs](https://github.com/adefossez/demucs) README. Keyakinan: tinggi.
- Bobot float16 htdemucs berukuran 81 MB dan htdemucs_6s 53 MB. Sumber: [sevagh/free-music-demixer](https://github.com/sevagh/free-music-demixer) README (repo diarsipkan). Keyakinan: tinggi.
- Demo pemisahan Demucs v4 di browser (WebAssembly) memerlukan sekitar 41 menit untuk lagu sekitar 7 menit. Sumber: sama. Keyakinan: tinggi.
- Modul WASM dan JavaScript free-music-demixer berlisensi MIT, tetapi bobot model dan aset situsnya tidak tercakup lisensi itu dan tidak disertakan di repo. Sumber: sama. Keyakinan: tinggi.
- Hybrid Transformer Demucs terbit di ICASSP 2023. Sumber: [Rouard, Massa, dan Défossez](https://doi.org/10.1109/ICASSP49357.2023.10096956); [arXiv 2211.08553](https://arxiv.org/abs/2211.08553). Keyakinan: tinggi.

#### Lisensi dan versi pustaka JavaScript

- essentia.js versi terakhir 0.1.3 terbit 24 Juni 2021 dengan lisensi AGPL-3.0. Sumber: [npm essentia.js](https://www.npmjs.com/package/essentia.js) dan [MTG/essentia.js](https://github.com/MTG/essentia.js). Keyakinan: tinggi.
- Halaman lisensi Essentia menyebut pustakanya tersedia di bawah Affero GPLv3 untuk aplikasi nonkomersial dan menawarkan lisensi komersial. Sumber: [Essentia, Licensing information](https://essentia.upf.edu/licensing_information.html), diakses 9 Desember 2026. Keyakinan: tinggi.
- Model terlatih Essentia berlisensi CC BY-NC-SA 4.0 untuk penggunaan nonkomersial dan tersedia dengan lisensi proprietary atas permintaan. Sumber: sama. Keyakinan: tinggi.
- Pasal 5(c) AGPL-3.0 mewajibkan seluruh karya dilisensikan secara keseluruhan di bawah AGPL kepada siapa pun yang menerima salinannya. Sumber: [GNU AGPL versi 3](https://www.gnu.org/licenses/agpl-3.0.html) (teks SPDX `AGPL-3.0-only`). Keyakinan: tinggi.
- Pasal 13 AGPL-3.0 mewajibkan versi yang dimodifikasi menawarkan kode sumbernya kepada pengguna yang berinteraksi lewat jaringan. Sumber: sama. Keyakinan: tinggi.
- aubio berlisensi GPL-3.0. Sumber: [aubio/aubio](https://github.com/aubio/aubio), diperiksa 9 Desember 2026. Keyakinan: tinggi.
- aubiojs 0.2.1 (8 November 2022) tidak mengisi kolom lisensi di npm, repo GitHub-nya berlisensi MIT, dan ia mengompilasi aubio dengan Emscripten. Sumber: [qiuxiang/aubiojs](https://github.com/qiuxiang/aubiojs). Keyakinan: tinggi.
- pitchfinder 2.3.4 (16 Desember 2025) mencantumkan lisensi "GNU v3" di package.json. Sumber: [peterkhayes/pitchfinder](https://github.com/peterkhayes/pitchfinder). Keyakinan: tinggi.
- meyda 5.6.3 (21 April 2024) berlisensi MIT dan memiliki ekstraktor spectral flux. Sumber: [npm meyda](https://www.npmjs.com/package/meyda); [meyda/meyda](https://github.com/meyda/meyda). Keyakinan: tinggi.
- pitchy 4.1.0 (4 Januari 2024) berlisensi MIT. Sumber: [npm pitchy](https://www.npmjs.com/package/pitchy). Keyakinan: tinggi.
- web-audio-beat-detector 8.2.39 (26 Agustus 2026) berlisensi MIT, dan README-nya menjelaskan `analyze()` yang mengembalikan tempo dari sebuah AudioBuffer. Sumber: [npm web-audio-beat-detector](https://www.npmjs.com/package/web-audio-beat-detector). Keyakinan: tinggi.
- realtime-bpm-analyzer 6.3.1 (27 November 2026) berlisensi Apache-2.0. Sumber: [npm realtime-bpm-analyzer](https://www.npmjs.com/package/realtime-bpm-analyzer). Keyakinan: tinggi.
- onnxruntime-web 1.31.1 (26 Oktober 2026) berlisensi MIT, dengan berkas WASM 14,85 MB (simd-threaded) sampai 29,52 MB (jsep). Sumber: [npm onnxruntime-web](https://www.npmjs.com/package/onnxruntime-web) dan daftar berkas jsDelivr. Keyakinan: tinggi.
- @tensorflow/tfjs 4.22.0 (21 Oktober 2024) berlisensi Apache-2.0. Sumber: [npm @tensorflow/tfjs](https://www.npmjs.com/package/@tensorflow/tfjs). Keyakinan: tinggi.
- BeatNet berlisensi CC-BY-4.0. Sumber: [mjhydri/BeatNet](https://github.com/mjhydri/BeatNet), diperiksa 9 Desember 2026. Keyakinan: tinggi.

#### Evaluasi

- mir_eval rilis terakhir 0.8.2 (25 Februari 2025) dan berlisensi MIT. Sumber: [mir-evaluation/mir_eval](https://github.com/mir-evaluation/mir_eval); [Raffel dkk., ISMIR 2014](https://doi.org/10.5281/zenodo.1416528). Keyakinan: tinggi.
- `mir_eval.onset.f_measure` memakai jendela bawaan 0,05 s (±50 ms). Sumber: kode `mir_eval/onset.py`, cabang utama 9 Desember 2026. Keyakinan: tinggi.
- `mir_eval.beat.f_measure` memakai jendela bawaan 0,07 s (±70 ms). Sumber: kode `mir_eval/beat.py`. Keyakinan: tinggi.
- `mir_eval.beat.evaluate` membuang ketukan sebelum detik ke-5 (`trim_beats`, `min_beat_time=5.0`). Sumber: sama. Keyakinan: tinggi.
- Nilai bawaan metrik ketukan lain: Cemgil σ = 0,04 s; Goto ambang 0,35, μ 0,2, σ 0,2; P-score 0,2; continuity ambang fase dan periode 0,175; information gain 41 bin. Sumber: sama. Keyakinan: tinggi.
- Metrik AML pada `mir_eval.beat.continuity` juga menerima variasi offbeat, dua kali tempo, dan setengah tempo. Sumber: sama. Keyakinan: tinggi.
- `mir_eval.tempo.detection` memakai toleransi relatif bawaan 0,08 (8%) terhadap dua tempo rujukan berbobot. Sumber: kode `mir_eval/tempo.py`. Keyakinan: tinggi.
- `mir_eval.transcription` memakai toleransi onset 0,05 s, toleransi pitch 50 sen, rasio ujung 0,2, dan toleransi ujung minimal 0,05 s. Sumber: kode `mir_eval/transcription.py`. Keyakinan: tinggi.

#### Spotify

- Kebijakan Developer Spotify yang berlaku mulai 7 Januari 2027 memuat larangan "Do not analyze the Spotify Content or the Spotify Service for any purpose" (III.13). Sumber: [Spotify Developer Policy](https://developer.spotify.com/policy), diakses 9 Desember 2026. Keyakinan: tinggi.
- Kebijakan yang sama melarang membuat game (III.2) dan menyinkronkan rekaman suara dengan media visual (III.6). Sumber: sama. Keyakinan: tinggi.
- Larangan III.2, III.6, dan III.13 sudah ada di versi kebijakan yang berlaku 15 Mei 2025. Sumber: [arsip Wayback 25 Mei 2025](https://web.archive.org/web/20250525103509/https://developer.spotify.com/policy). Keyakinan: tinggi.
- Sejak 27 November 2024, aplikasi baru dan aplikasi mode pengembangan tanpa permintaan perpanjangan tidak bisa memakai Audio Features dan Audio Analysis. Sumber: [Spotify for Developers, Introducing some changes to our Web API](https://developer.spotify.com/blog/2024-11-27-changes-to-the-web-api), 27 November 2024. Keyakinan: tinggi.
- Ketentuan Developer Spotify (Last Updated 8 Desember 2026) melarang memakai Platform atau Konten Spotify untuk melatih atau menyempurnakan model pembelajaran mesin (IV.2.1.1). Sumber: [Spotify Developer Terms](https://developer.spotify.com/terms), diakses 9 Desember 2026. Keyakinan: tinggi (dibaca lewat ringkasan alat).

#### Ketukan manusia dan asinkroni negatif

- Saat mengetuk mengikuti klik yang teratur, ketukan biasanya mendahului klik beberapa puluh milidetik ("Taps usually precede clicks by several tens of milliseconds"). Sumber: [Aschersleben, Brain and Cognition 48(1), 66–79](https://doi.org/10.1006/brcg.2001.1304), 2002, abstrak PubMed. Keyakinan: tinggi.
- Besar asinkroni berbeda antarkondisi dan antarkelompok, dengan perbedaan antarindividu yang biasanya besar, walaupun tindakan umumnya mendahului bunyi. Sumber: [van der Steen dan Keller, Frontiers in Human Neuroscience 7, 253](https://doi.org/10.3389/fnhum.2013.00253), 2013, teks lengkap Europe PMC. Keyakinan: tinggi.
- Pemusik ansambel terlatih biasanya menunjukkan asinkroni sekitar 30 sampai 50 ms antara nada yang menurut partitur seharusnya serempak. Sumber: sama. Keyakinan: tinggi.
- Ulasan Repp tentang literatur ketukan sinkron membahas asinkroni negatif rata-rata sebagai salah satu dari delapan bagiannya. Sumber: [Repp, Psychonomic Bulletin and Review 12(6), 969–992](https://doi.org/10.3758/BF03206433), 2005, abstrak PubMed. Keyakinan: tinggi.
- Repp dan Su melanjutkan ulasan itu untuk penelitian 2006 sampai 2012. Sumber: [Repp dan Su, Psychonomic Bulletin and Review 20(3), 403–452](https://doi.org/10.3758/s13423-012-0371-2), 2013. Keyakinan: tinggi.
- Sebuah pracetak lintas budaya menyatakan bahwa asinkroni negatif rata-rata tidak universal pada manusia. Sumber: [Lagarde, arXiv 2107.03971](https://arxiv.org/abs/2107.03971), 8 Juli 2021. Keyakinan: rendah (hanya judul dan metadata yang dibaca).
- Rentang asinkroni negatif yang sering disebut (sekitar 20 sampai 80 ms) dan klaim bahwa pemusik menunjukkan asinkroni lebih kecil belum terverifikasi dari sumber primer. Sumber: pencarian 9 Desember 2026 tidak menemukan kutipannya. Keyakinan: rendah.

#### Konvensi pembuatan chart di genre ini

- Dokumentasi Rock Band Network meminta jarak minimal 1/32 not antara ujung sustain dan nada berikutnya, dengan 1/16 not sebagai standar. Sumber: [Guitar and bass authoring, arsip Wayback 5 Desember 2026](https://web.archive.org/web/20261205062549/http://docs.c3universe.com/rbndocs/index.php?title=Guitar_and_Bass_Authoring). Keyakinan: sedang (salinan komunitas, tanpa tanggal terbit).
- Dokumen yang sama menyatakan nada yang lebih panjang dari 1/16 not mendapat ekor sustain dan tidak ada nada yang lebih pendek dari 1/64 not. Sumber: sama. Keyakinan: sedang.
- Dokumen yang sama meminta nada dan akor yang sama diwakili lajur yang sama sepanjang lagu bila memungkinkan, dan gerak akor mengikuti tinggi nada. Sumber: sama. Keyakinan: sedang.
- Dokumen yang sama meminta setiap lajur yang dipakai di tingkat tertinggi muncul minimal sekali di semua tingkat lain. Sumber: sama. Keyakinan: sedang.
- Tutorial komunitas menurunkan tingkat termudah ke tiga tombol tanpa akor dan tingkat menengah ke empat tombol. Sumber: [mariteaux, Authoring lower difficulties](https://mariteaux.somnolescent.net/modding/guitar-hero/tutorials/authoring-lower-difficulties/), tanpa tanggal, berlabel draf. Keyakinan: sedang.
- Tutorial yang sama mengubah sustain yang terlalu pendek setelah diberi celah menjadi nada biasa. Sumber: sama. Keyakinan: sedang.
- Tutorial yang sama menyusun tingkat tersulit lebih dulu lalu menyederhanakannya, dan nada yang tidak ada di tingkat lebih tinggi tidak boleh muncul di tingkat lebih rendah. Sumber: sama. Keyakinan: sedang.

#### Perhitungan dokumen ini

- Untuk N ketukan berurutan dengan getaran σ, galat baku periode hasil regresi adalah σ / sqrt(N(N² − 1)/12); dengan σ = 20 ms pada 120 BPM, 16 ketukan memberi galat sekitar 0,26 BPM tetapi geser sekitar 0,39 s setelah 3 menit. Sumber: perhitungan sendiri di 06-PIPELINE-BEATMAP.md bagian 8.2; σ = 20 ms diambil dari kriteria uji T05. Keyakinan: tinggi untuk matematika, bergantung pada asumsi getaran.
- BPM bilangan bulat yang meleset 0,5 BPM pada 120 BPM menggeser grid sekitar 0,75 s dalam 3 menit. Sumber: perhitungan sendiri. Keyakinan: tinggi.

## Desain permainan, aksesibilitas, dan orisinalitas

Riset untuk [02-DESAIN-GAME.md](02-DESAIN-GAME.md). Sumber dibaca 2026-12-09 sampai 2026-12-10. Kode sumber dibaca lewat GitHub API pada commit yang disebut. Tingkat keyakinan: tinggi untuk dokumen resmi dan kode sumber, sedang untuk wiki komunitas yang konsisten atau ringkasan sekunder, rendah untuk sumber yang saling bertentangan atau berupa perkiraan.

### Temuan

#### Jendela penilaian

- osu!mania menetapkan PERFECT ±16 ms tetap, lalu GREAT, GOOD, OK, MEH, dan MISS sebesar 64, 97, 127, 151, dan 188 dikurangi 3 × OD; hasilnya untuk OD 5 adalah 16, 49, 82, 112, 136, 173 ms. Sumber: [osu! wiki, Judgement osu!mania](https://osu.ppy.sh/wiki/en/Gameplay/Judgement/osu!mania), tanpa tanggal. Keyakinan tinggi.
- Quaver mode tombol memakai jendela default Marvelous 18, Perfect 43, Great 76, Good 106, Okay 127, Miss 164 ms. Sumber: [ScoreProcessorKeys.cs](https://github.com/Quaver/Quaver.API/blob/HEAD/Quaver.API/Maps/Processors/Scoring/ScoreProcessorKeys.cs), commit 3fee82e5b0, 2026-11-11; nilai sama di [JudgementWindows.cs](https://github.com/Quaver/Quaver.API/blob/HEAD/Quaver.API/Maps/Processors/Scoring/JudgementWindows.cs), commit 2025-07-03. Keyakinan tinggi.
- Tema Simply Love untuk ITGmania, mode ITG, memakai jendela W1 sampai W5 sebesar 21,5, 43, 102, 135, 180 ms dengan tambahan 1,5 ms. Sumber: [SL_Init.lua](https://github.com/Simply-Love/Simply-Love-SM5/blob/HEAD/Scripts/SL_Init.lua), commit 3b5dbf82c8, 2026-06-28. Keyakinan tinggi.
- YARG gitar 5 fret preset Default memakai satu jendela kena atau meleset selebar 0,14 detik dengan rasio depan-belakang 1, artinya ±70 ms. Sumber: [EnginePreset.Instruments.cs](https://github.com/YARC-Official/YARG.Core/blob/HEAD/YARG.Core/Game/Presets/EnginePreset.Instruments.cs), commit 7d30937793, 2026-12-05; rumus setengah lebar di [HitWindowSettings.cs](https://github.com/YARC-Official/YARG.Core/blob/HEAD/YARG.Core/Engine/HitWindowSettings.cs). Keyakinan tinggi.
- YARG preset Precision untuk gitar memakai jendela dinamis selebar 0,04 sampai 0,12 detik (±20 sampai ±60 ms). Sumber: [EnginePreset.Defaults.cs](https://github.com/YARC-Official/YARG.Core/blob/HEAD/YARG.Core/Game/Presets/EnginePreset.Defaults.cs), commit c216f00995, 2026-09-04. Keyakinan tinggi.
- Arcaea memakai PURE ±25 ms (nilai maksimal), PURE ±50 ms, FAR ±100 ms, dan LOST di luar itu. Sumber: [wikiwiki.jp, Arcaea](https://wikiwiki.jp/rhythmgame/Arcaea), wiki komunitas tanpa tanggal. Keyakinan sedang.
- Phigros memakai Perfect ±80 ms, Good ±160 ms, Bad ±180 ms menurut satu wiki, sedangkan wiki lain menulis Good ±80 sampai 180 ms. Sumber: [wikiwiki.jp, Phigros](https://wikiwiki.jp/rhythmgame/Phigros), [Moegirl, Phigros](https://zh.moegirl.org.cn/en/Phigros). Keyakinan rendah.
- Jendela DDR "diyakini" sekitar 16,7 ms (Marvelous), 33,3 ms (Perfect), 92 ms (Great), dan 142 ms (Good), tanpa keterangan apakah nilai itu ± atau lebar penuh. Sumber: [DDR Guide, Glossary](https://ddrguide.com/glossary/), tanpa tanggal. Keyakinan rendah.
- DDR menyediakan penanda cepat atau lambat untuk tekanan non-Marvelous, mati secara default. Sumber: [DDR Guide, Glossary](https://ddrguide.com/glossary/). Keyakinan sedang.

#### Skor, combo, nyawa, peringkat

- Clone Hero menaikkan pengali tiap 10 nada beruntun dari x1 sampai x4, dan Star Power menggandakan pengali. Sumber: [Clone Hero wiki, How to Play](https://wiki.clonehero.net/books/clone-hero-manual/page/how-to-play), tanpa tanggal. Keyakinan tinggi.
- YARG menghitung pengali sebagai `Math.Min((Combo / 10) + 1, MaxMultiplier)` dengan maksimum default 4 (bass 6). Sumber: [BaseEngine.cs](https://github.com/YARC-Official/YARG.Core/blob/HEAD/YARG.Core/Engine/BaseEngine.cs), commit 316375ff08, 2026-12-01; [EnginePreset.Instruments.cs](https://github.com/YARC-Official/YARG.Core/blob/HEAD/YARG.Core/Game/Presets/EnginePreset.Instruments.cs). Keyakinan tinggi.
- Clone Hero mensyaratkan meter Star Power minimal setengah penuh untuk diaktifkan. Sumber: [Clone Hero wiki, Dictionary](https://wiki.clonehero.net/books/general-info/page/dictionary). Keyakinan tinggi.
- Meter nyawa YARG mulai dari 0,833, berkurang 1/42 per meleset, dan bertambah seperempatnya per nada kena. Sumber: [EngineManager.FailMeter.cs](https://github.com/YARC-Official/YARG.Core/blob/HEAD/YARG.Core/Engine/EngineManager.FailMeter.cs), commit bfa71b66ad, 2026-12-01; [RockMeterPreset.cs](https://github.com/YARC-Official/YARG.Core/blob/HEAD/YARG.Core/Game/Presets/RockMeterPreset.cs), commit 2026-07-25. Keyakinan tinggi.
- Quaver memberi bobot nyawa Marvelous +0,5, Perfect +0,4, Great +0,2, Good −3, Okay −4,5, Miss −6. Sumber: [ScoreProcessorKeys.cs](https://github.com/Quaver/Quaver.API/blob/HEAD/Quaver.API/Maps/Processors/Scoring/ScoreProcessorKeys.cs), 2026-11-11. Keyakinan tinggi.
- Peringkat osu!mania: SS 100%, S di atas 95%, A di atas 90%, B di atas 80%, C di atas 70%, D sisanya. Sumber: [osu! wiki, Grade](https://osu.ppy.sh/wiki/en/Gameplay/Grade). Keyakinan tinggi.
- osu! mengalikan skor 0,50 saat mod No Fail dipakai. Sumber: [osu! wiki, No Fail](https://osu.ppy.sh/wiki/en/Gameplay/Game_modifier/No_Fail). Keyakinan sedang (halaman tidak menyebut versi sistem skor).
- Clone Hero mengaktifkan No Fail secara default. Sumber: [Clone Hero wiki, How to Play](https://wiki.clonehero.net/books/clone-hero-manual/page/how-to-play). Keyakinan tinggi.

#### Jeda, latihan, kalibrasi

- osu! memakai hitung mundur 3 hitungan selama total 2 detik sebelum lanjut dari jeda. Sumber: [DelayedResumeOverlay.cs](https://github.com/ppy/osu/blob/HEAD/osu.Game/Screens/Play/DelayedResumeOverlay.cs), commit b8209b92f6, 2024-05-01. Keyakinan tinggi.
- osu! menahan jeda ulang selama 1.000 ms setelah aksi jeda terakhir. Sumber: [Player.cs](https://github.com/ppy/osu/blob/HEAD/osu.Game/Screens/Play/Player.cs), commit 4e11ab19fe, 2026-10-26. Keyakinan tinggi.
- Mode latihan Rock Band 4 memakai rentang bagian, kecepatan 100% sampai 70% dengan langkah 10%, dan tidak menyimpan Best %. Sumber: [Harmonix, 20 Mei 2016](https://www.harmonixmusic.com/blog/practice-makes-perfect-practice-mode-comes-to-rock-band-4). Keyakinan tinggi.
- Mode latihan Clone Hero memilih satu atau beberapa bagian dan mengubah kecepatan saat bermain. Sumber: [Clone Hero wiki, How to Play](https://wiki.clonehero.net/books/clone-hero-manual/page/how-to-play). Keyakinan tinggi.
- Clone Hero memisahkan offset audio dan offset video, dan menyebut offset video TV biasanya 30 sampai 100 ms atau lebih. Sumber: [Clone Hero wiki, Calibrating audio and video](https://wiki.clonehero.net/books/guides-and-tutorials/page/calibrating-audio-and-video), tanggal relatif "3 tahun lalu". Keyakinan sedang.
- Pengembang Rhythm Quest memakai 4 sampel ketukan untuk kalibrasi dan tidak membunyikan suara saat pemain mengetuk karena suara itu sendiri terlambat. Sumber: [Rhythm Quest devlog 10, 6 Agustus 2021](https://rhythmquestgame.com/devlog/10.html). Keyakinan tinggi.
- Pengukuran Stephen Coyle yang dilaporkan MacRumors: AirPods generasi pertama 274 ms, AirPods 2 178 ms, AirPods Pro 144 ms. Sumber: [MacRumors, 23 Desember 2019](https://www.macrumors.com/2019/12/23/airpods-pro-bluetooth-latency/). Keyakinan sedang (pengukuran satu orang).
- Seorang developer melaporkan latensi headset Bluetooth berubah dari 193 ms ke 260 ms dalam satu menit, dan nilai `outputLatency` iOS jauh lebih kecil dari latensi nyata. Sumber: [Apple Developer Forums, thread 126277](https://developer.apple.com/forums/thread/126277), November 2019. Keyakinan rendah.
- YARG menyimpan opsi `LeftyFlip` di profil pemain. Sumber: [YargProfile.cs](https://github.com/YARC-Official/YARG.Core/blob/HEAD/YARG.Core/Game/YargProfile.cs), commit 7d30937793, 2026-12-05. Keyakinan tinggi.

#### Input dan target sentuh

- Pemetaan standar Gamepad W3C: indeks 0 tombol bawah klaster kanan, 3 tombol atas klaster kanan, 4 dan 5 tombol depan atas kiri dan kanan, 6 dan 7 tombol depan bawah kiri dan kanan (umumnya pemicu), 9 tombol kanan klaster tengah. Sumber: [W3C Gamepad, Remapping](https://w3c.github.io/gamepad/#remapping), draf kerja tanpa tanggal. Keyakinan tinggi.
- WCAG 2.5.8 (AA) mensyaratkan target pointer minimal 24 × 24 px CSS, dan WCAG 2.5.5 (AAA) memakai 44 × 44 px CSS. Sumber: [W3C, Understanding 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html). Keyakinan tinggi.
- Apple menganjurkan kontrol game yang sering dipakai minimal 44 × 44 pt dan kontrol yang jarang dipakai minimal 28 × 28 pt. Sumber: [Apple HIG, Game controls](https://developer.apple.com/design/human-interface-guidelines/game-controls). Keyakinan tinggi.
- Google menganjurkan target sentuh minimal 48 × 48 dp, sekitar 9 mm secara fisik, dengan jarak antartarget minimal 8 dp. Sumber: [Android Accessibility Help, Touch target size](https://support.google.com/accessibility/android/answer/7101858). Keyakinan tinggi.
- Parhi, Karlson, dan Bederson merekomendasikan target 9,2 mm untuk ketukan tunggal dan 9,6 mm untuk ketukan beruntun dengan ibu jari satu tangan. Sumber: [MobileHCI 2006, doi:10.1145/1152215.1152260](https://doi.org/10.1145/1152215.1152260). Keyakinan sedang (dibaca dari ringkasan, bukan naskah penuh).
- iPhone 12 berlayar OLED 6,1 inci, 2532 × 1170 piksel pada 460 ppi, cip A14 Bionic, Bluetooth 5.0. Sumber: [Apple Support, iPhone 12 Tech Specs](https://support.apple.com/en-us/111876). Keyakinan tinggi.
- `navigator.vibrate` tidak didukung Safari maupun Safari iOS; Pointer Events didukung Safari 13 ke atas; Gamepad API didukung Safari 10.1 ke atas. Sumber: [MDN browser-compat-data](https://github.com/mdn/browser-compat-data), dibaca 2026-12-09. Keyakinan tinggi.
- Plugin `@capacitor/haptics` tidak melakukan apa-apa pada perangkat tanpa Taptic Engine atau vibrator. Sumber: [Capacitor Haptics](https://capacitorjs.com/docs/apis/haptics), dokumentasi Capacitor 9. Keyakinan tinggi.
- Apple menganjurkan getar yang dipakai konsisten dan selalu terhubung dengan sebab yang jelas. Sumber: [Apple HIG, Playing haptics](https://developer.apple.com/design/human-interface-guidelines/playing-haptics). Keyakinan tinggi.
- Batas sentuhan serentak iPhone disebut 5 jari di forum developer dan pelacak isu Unity, tanpa dokumen resmi Apple. Sumber: [Apple Developer Forums, thread 705871](https://developer.apple.com/forums/thread/705871). Keyakinan rendah (belum terverifikasi).

#### Aksesibilitas visual

- WCAG 2.3.1 (A): halaman web tidak boleh memuat sesuatu yang berkedip lebih dari tiga kali dalam satu detik, kecuali di bawah ambang kilatan umum dan kilatan merah. Sumber: [W3C, Understanding 2.3.1](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html). Keyakinan tinggi.
- Kilatan umum menurut WCAG adalah sepasang perubahan luminans relatif 10% atau lebih; ambang luasnya 0,006 steradian, setara 25% medan pandang 10 derajat, atau sekitar 341 × 256 piksel pada tampilan 1024 × 768. Sumber: [W3C, Understanding 2.3.1](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html). Keyakinan tinggi.
- Panduan Xbox XAG 118 menyebut sekitar 1 dari 4.000 orang bisa mengalami kejang akibat gambar tertentu, dan lebih mengutamakan penghapusan pemicu daripada layar peringatan. Sumber: [XAG 118](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/118), diperbarui 2026-12-02 (arsip; versi baru di docs.xbox.com). Keyakinan tinggi.
- XAG 117 meminta pemain bisa menghentikan konten yang bergerak atau berkedip dan mengatur gerak kamera. Sumber: [XAG 117](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/117), diperbarui 2026-12-02. Keyakinan tinggi.
- Apple menganjurkan game mengurangi animasi otomatis dan berulang (zoom, skala, gerak tepi) saat Reduce Motion aktif, dan mengganti transisi sumbu x, y, z dengan pudar. Sumber: [Apple HIG, Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility). Keyakinan tinggi.
- Apple menyebut pasangan merah-hijau dan biru-oranye sulit bagi sebagian penyandang buta warna dan menganjurkan penanda bentuk atau ikon. Sumber: [Apple HIG, Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility). Keyakinan tinggi.
- Game Accessibility Guidelines (Vision, Basic) meminta informasi penting tidak disampaikan dengan warna tetap saja, dan menyebut kesulitan merah-hijau dialami sekitar 8 sampai 10% laki-laki. Sumber: [gameaccessibilityguidelines.com](https://gameaccessibilityguidelines.com/ensure-no-essential-information-is-conveyed-by-a-fixed-colour-alone/), tanpa tanggal. Keyakinan tinggi untuk anjuran, sedang untuk angka prevalensi.
- `prefers-reduced-motion` didukung Chrome 74, Firefox 63, dan Safari 10.1 ke atas. Sumber: [MDN browser-compat-data, media.json](https://github.com/mdn/browser-compat-data/blob/HEAD/css/at-rules/media.json). Keyakinan tinggi.

#### Tutorial

- Apple menganjurkan onboarding yang interaktif, singkat, dan opsional; bila dilewati, jangan tampilkan lagi saat dibuka berikutnya tetapi tetap mudah ditemukan. Sumber: [Apple HIG, Onboarding](https://developer.apple.com/design/human-interface-guidelines/onboarding). Keyakinan tinggi.
- Studi dengan lebih dari 45.000 pemain menemukan tutorial menaikkan waktu bermain sampai 29% di game paling kompleks (Foldit) dan hampir tidak berpengaruh di dua game yang lebih sederhana. Sumber: [Andersen dkk., CHI 2012](https://grail.cs.washington.edu/projects/game-abtesting/chi2012/chi2012.pdf). Keyakinan tinggi.
- Studi yang sama menemukan instruksi yang diberikan tepat saat dibutuhkan menaikkan waktu bermain 16% di Foldit tetapi tidak berpengaruh di dua game lain. Sumber: [Andersen dkk., CHI 2012](https://grail.cs.washington.edu/projects/game-abtesting/chi2012/chi2012.pdf). Keyakinan tinggi.

#### Karakter dan skill di game lain

- Kartu Project Sekai punya tiga stat (performance, technique, stamina) dan skill seperti Scorer (tambahan skor 5 detik), Healer, dan Perfect Locker. Sumber: [Sekaipedia, Cards](https://www.sekaipedia.org/wiki/Cards), wiki komunitas. Keyakinan sedang.
- Beberapa karakter Muse Dash mengubah aturan, misalnya melindungi combo atau melonggarkan penilaian. Sumber: [wikiwiki.jp, Muse Dash](https://wikiwiki.jp/musedash/%E3%82%AD%E3%83%A3%E3%83%A9), wiki komunitas. Keyakinan sedang.
- Stat partner Arcaea (FRAG, STEP, OVER) memengaruhi perolehan fragmen dan langkah, bukan skor. Sumber: [wikiwiki.jp, Arcaea partner](https://wikiwiki.jp/arcaea/%E3%83%91%E3%83%BC%E3%83%88%E3%83%8A%E3%83%BC). Keyakinan sedang.

#### Orisinalitas dan hukum

- Pasal 41 huruf b UU 28 Tahun 2014: hak cipta tidak melindungi ide, prosedur, sistem, metode, konsep, prinsip, temuan, atau data walaupun telah diungkapkan dalam ciptaan. Sumber: [Wikisumber, UU 28/2014 halaman 20](https://id.wikisource.org/wiki/Halaman:UU_No._28_Tahun_2014.djvu/20), transkripsi. Keyakinan sedang (belum dicocokkan dengan Lembaran Negara).
- US Copyright Office: hak cipta tidak melindungi gagasan, metode, dan sistem; nama, judul, dan frasa pendek tidak bisa dilindungi hak cipta tetapi bisa dilindungi hukum merek. Sumber: [Circular 33, revisi 03/2021](https://www.copyright.gov/circs/circ33.pdf). Keyakinan tinggi.
- Tetris Holding v. Xio Interactive (D.N.J., 30 Mei 2012): aturan dasar Tetris tidak dilindungi, tetapi unsur tampilan spesifiknya dilindungi, dan Mino dinyatakan melanggar hak cipta dan trade dress. Sumber: [Wikipedia](https://en.wikipedia.org/wiki/Tetris_Holding,_LLC_v._Xio_Interactive,_Inc.). Keyakinan sedang (ringkasan sekunder, putusan asli tidak bisa diunduh).
- Merek GUITAR HERO milik Activision Publishing terdaftar dengan nomor 3299080 sejak 25 September 2007, status aktif dan diperpanjang. Sumber: [USPTO TSDR, serial 78613665](https://tsdr.uspto.gov/statusview/sn78613665), dibaca 2026-12-09. Keyakinan tinggi.
- Pada Maret 2007 Activision menyatakan nama "Piano Hero" melanggar merek, dan pengembangnya mengganti nama. Sumber: [Synthesia, riwayat](https://www.synthesiagame.com/support/history/cease). Keyakinan tinggi.
- Penelusuran tidak menemukan pendaftaran merek "Star Power" atas nama Activision; Guitar Hero Live mengganti nama fitur itu menjadi "Hero Powers". Sumber: [GameSpot](https://www.gamespot.com/articles/guitar-hero-live-sees-star-power-return-but-with-a/1100-6428694/). Keyakinan rendah untuk status merek (belum diperiksa langsung di USPTO), sedang untuk penggantian nama.
- Tombol fret gitar plastik umumnya berurutan hijau, merah, kuning, biru, oranye dari nada rendah ke tinggi; tingkat Easy hanya memakai tiga tombol pertama dan Medium menambah tombol keempat. Sumber: [Wikipedia, Guitar controller](https://en.wikipedia.org/wiki/Guitar_controller). Keyakinan sedang.
- Guitar Hero memakai Rock Meter untuk performa dan Star Power yang menggandakan pengali skor. Sumber: [Wikipedia, Guitar Hero (video game)](https://en.wikipedia.org/wiki/Guitar_Hero_(video_game)). Keyakinan tinggi.
- Clone Hero memakai aset GUI dari game Guitar Hero. Sumber: [Wikipedia, Clone Hero](https://en.wikipedia.org/wiki/Clone_Hero). Keyakinan sedang.
- Frets on Fire memakai warna fret default hijau, merah, kuning, biru, magenta dan pernah menyediakan pengimpor lagu dari cakram Guitar Hero. Sumber: [Theme.py](https://github.com/skyostil/fretsonfire/blob/HEAD/src/Theme.py), [readme.txt](https://github.com/skyostil/fretsonfire/blob/HEAD/readme.txt). Keyakinan tinggi.
- YARG berlisensi LGPL-3.0, rilis terbaru v0.15.0 (24 Juni 2026), dan menyatakan tidak memakai aset atau musik bajakan. Sumber: [YARC-Official/YARG](https://github.com/YARC-Official/YARG). Keyakinan tinggi.

## Daftar sumber

Diurutkan menurut abjad. Sumber yang dipakai lebih dari satu bagian hanya ditulis sekali.

- @jacquesbeets/capacitor-spotify. <https://www.npmjs.com/package/@jacquesbeets/capacitor-spotify>
- @types/spotify-web-playback-sdk. <https://www.npmjs.com/package/@types/spotify-web-playback-sdk>
- Abeßer, J., dan Schuller, G. (2017). Instrument-centered music transcription of solo bass guitar recordings. <https://doi.org/10.1109/TASLP.2017.2702384>
- AcousticBrainz. <https://acousticbrainz.org/>
- Alat sideload: AltStore FAQ. <https://faq.altstore.io/llms-full.txt>
- Alat sideload: sideloadly.io. <https://sideloadly.io/>
- An, S., Pruyne, N., Donahue, C., dan Jeong, D. (2026). Transfer learning for rhythm game chart generation from music transcription and across games. <https://arxiv.org/abs/2610.14955>
- Andersen, E., O'Rourke, E., Liu, Y.-E., dkk. (2012). The impact of tutorials on games of varying complexity. CHI 2012. <https://grail.cs.washington.edu/projects/game-abtesting/chi2012/chi2012.pdf>
- Android Accessibility Help. Touch target size. <https://support.google.com/accessibility/android/answer/7101858>
- Android Developers Blog: 19 Maret 2026. <https://android-developers.googleblog.com/2026/03/android-developer-verification.html>
- Android Developers Blog: 30 Maret 2026. <https://android-developers.googleblog.com/2026/03/android-developer-verification-rolling-out-to-all-developers.html>
- Android Developers: AGP 9.4.0 release notes. <https://developer.android.com/build/releases/agp-9-4-0-release-notes>
- Android Developers: Alternative distribution options. <https://developer.android.com/distribute/marketing-tools/alternative-distribution>
- Android Developers: Build your app from the command line. <https://developer.android.com/build/building-cmdline>
- Android Developers: Developer verification. <https://developer.android.com/developer-verification>
- Android Developers: FAQ. <https://developer.android.com/developer-verification/guides/faq>
- Android Developers: Java versions in Android builds. <https://developer.android.com/build/jdks>
- Android Developers: Limited distribution. <https://developer.android.com/developer-verification/guides/limited-distribution>
- Apple Developer Forums. Thread 126277 dan 705871. <https://developer.apple.com/forums/thread/126277>
- Apple Support. iPhone 12 Technical Specifications. <https://support.apple.com/en-us/111876>
- Apple. Human Interface Guidelines: Accessibility, Game controls, Onboarding, Playing haptics. <https://developer.apple.com/design/human-interface-guidelines/>
- Apple: Compare memberships. <https://developer.apple.com/support/compare-memberships/>
- Apple: Enabling Developer Mode on a device. <https://developer.apple.com/documentation/xcode/enabling-developer-mode-on-a-device>
- Apple: Install custom enterprise apps. <https://support.apple.com/118254>
- Apple: Safari 16.4 release notes. <https://developer.apple.com/documentation/safari-release-notes/safari-16_4-release-notes>
- Apple: Safari 17.4 release notes. <https://developer.apple.com/documentation/safari-release-notes/safari-17_4-release-notes>
- Apple: Safari 18.4 release notes. <https://developer.apple.com/documentation/safari-release-notes/safari-18_4-release-notes>
- Apple: Safari 27.2 release notes. <https://developer.apple.com/documentation/safari-release-notes/safari-27_2-release-notes>
- Apple: Turn a website into an app in Safari on iPhone. <https://support.apple.com/en-us/guide/iphone/iphea86e5236/ios>
- Aschersleben, G. (2002). Temporal control of movements in sensorimotor synchronization. <https://doi.org/10.1006/brcg.2001.1304>
- Bello, J. P., dkk. (2005). A tutorial on onset detection in music signals. <https://doi.org/10.1109/TSA.2005.851998>
- Berita: MacRumors, iOS 27 compatible iPhones. <https://www.macrumors.com/2026/09/14/ios-27-compatible-iphones/>
- Bittner, R. M., dkk. (2022). A lightweight instrument-agnostic model for polyphonic note transcription and multipitch estimation. <https://doi.org/10.1109/ICASSP43922.2022.9746549>
- Böck, S., dan Widmer, G. (2013). Maximum filter vibrato suppression for onset detection. <https://dafx.de/paper-archive/details/0oee-99Z88WL7pSo749gcA>
- Böck, S., Krebs, F., dan Schedl, M. (2012). Evaluating the online capabilities of onset detection methods. <https://doi.org/10.5281/zenodo.1416036>
- Böck, S., Krebs, F., dan Widmer, G. (2016). Joint beat and downbeat tracking with recurrent neural networks. <https://doi.org/10.5281/zenodo.1415836>
- Capacitor App Launcher. <https://capacitorjs.com/docs/apis/app-launcher>
- Capacitor Docs v9: CLI build. <https://capacitorjs.com/docs/cli/commands/build>
- Capacitor Docs v9: Environment setup. <https://capacitorjs.com/docs/getting-started/environment-setup>
- Capacitor Docs v9: Swift Package Manager. <https://capacitorjs.com/docs/ios/spm>
- Capacitor Docs v9: Updating plugins to 9.0. <https://capacitorjs.com/docs/updating/plugins/9-0>
- Capacitor Docs v9: Updating to 9.0. <https://capacitorjs.com/docs/updating/9-0>
- Capacitor. Haptics API. <https://capacitorjs.com/docs/apis/haptics>
- CC BY 4.0 legalcode. <https://creativecommons.org/licenses/by/4.0/legalcode.en>
- Changelog Cyanite 18 Maret 2025. <https://api-docs.cyanite.ai/blog/2025/03/18/2025-03-18-changelog->
- Chromium: Audio/Video. <https://www.chromium.org/audio-video/>
- Clone Hero wiki. How to Play; Dictionary; Calibrating audio and video. <https://wiki.clonehero.net/>
- DDR Guide. Glossary. <https://ddrguide.com/glossary/>
- de Cheveigné, A., dan Kawahara, H. (2002). YIN, a fundamental frequency estimator for speech and music. <https://doi.org/10.1121/1.1458024>
- Deezer Guidelines. <https://developers.deezer.com/guidelines>
- Deezer Terms of Use. <https://developers.deezer.com/termsofuse>
- Dixon, S. (2006). Onset detection revisited. <https://dafx.de/paper-archive/details/_kscRgr98aSFW4l-j1YJuA>
- Dokumentasi API AcousticBrainz. <https://acousticbrainz.readthedocs.io/api.html>
- Donahue, C., Lipton, Z. C., dan McAuley, J. (2017). Dance Dance Convolution. <https://arxiv.org/abs/1703.06891>
- Ellis, D. P. W. (2007). Beat tracking by dynamic programming. <https://doi.org/10.1080/09298210701653344>
- Foscarin, F., Schlüter, J., dan Widmer, G. (2024). Beat this! Accurate beat tracking without DBN postprocessing. <https://doi.org/10.5281/zenodo.14877490>
- Free Music Archive terms of use. <https://freemusicarchive.org/terms_of_use>
- Free Software Foundation (2007). GNU Affero General Public License versi 3. <https://www.gnu.org/licenses/agpl-3.0.html>
- Game Accessibility Guidelines. Ensure no essential information is conveyed by a fixed colour alone. <https://gameaccessibilityguidelines.com/ensure-no-essential-information-is-conveyed-by-a-fixed-colour-alone/>
- GameSpot. Guitar Hero Live sees Star Power return, but with a new name. <https://www.gamespot.com/articles/guitar-hero-live-sees-star-power-return-but-with-a/1100-6428694/>
- GetSongBPM API. <https://getsongbpm.com/api>
- GitHub Docs: About GitHub Pages. <https://docs.github.com/en/pages/getting-started-with-github-pages/about-github-pages>
- GitHub Docs: Configuring a publishing source. <https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site>
- Gradle: Compatibility matrix. <https://docs.gradle.org/current/userguide/compatibility.html>
- Guitar and bass authoring, RBN Docs, arsip 5 Desember 2026. <https://web.archive.org/web/20261205062549/http://docs.c3universe.com/rbndocs/index.php?title=Guitar_and_Bass_Authoring>
- Halina, E., dan Guzdial, M. (2021). TaikoNation: Patterning-focused chart generation for rhythm action games. <https://arxiv.org/abs/2107.12506>
- Harmonix (2016). Practice makes perfect: Practice Mode comes to Rock Band 4. <https://www.harmonixmusic.com/blog/practice-makes-perfect-practice-mode-comes-to-rock-band-4>
- Jamendo API Terms of Use. <https://devportal.jamendo.com/api_terms_of_use>
- Jamendo authentication. <https://developer.jamendo.com/v3.0/authentication>
- Jamendo tracks. <https://developer.jamendo.com/v3.0/tracks>
- Kim, J. W., dkk. (2018). CREPE: A convolutional representation for pitch estimation. <https://doi.org/10.1109/ICASSP.2018.8461329>
- Lagarde, J. (2021). The classical mean negative asynchrony in sensorimotor synchronization is not universal in humans. <https://arxiv.org/abs/2107.03971>
- Liang, Y., Li, W., dan Ikeda, K. (2019). Procedural content generation of rhythm games using deep learning methods. <https://doi.org/10.1007/978-3-030-34644-7_11>
- MacRumors (2019). AirPods Pro offer close to seamless audio experience. <https://www.macrumors.com/2019/12/23/airpods-pro-bluetooth-latency/>
- mariteaux. Authoring lower difficulties. <https://mariteaux.somnolescent.net/modding/guitar-hero/tutorials/authoring-lower-difficulties/>
- Mauch, M., dan Dixon, S. (2014). PYIN: A fundamental frequency estimator using probabilistic threshold distributions. <https://doi.org/10.1109/ICASSP.2014.6853678>
- MDN browser-compat-data. <https://github.com/mdn/browser-compat-data>
- Microsoft. Xbox Accessibility Guidelines 117 dan 118. <https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/118>
- Music Technology Group, Universitat Pompeu Fabra. Licensing information (Essentia). <https://essentia.upf.edu/licensing_information.html>
- Openverse audio API. <https://api.openverse.org/v1/audio/>
- Opria, J. (2026). STRUM: A spectral transcription and rhythm understanding model for end-to-end generation of playable rhythm-game charts. <https://arxiv.org/abs/2605.12135>
- osu! wiki. Judgement osu!mania; Grade; No Fail. <https://osu.ppy.sh/wiki/>
- Paket npm: @spotify/basic-pitch. <https://www.npmjs.com/package/@spotify/basic-pitch>
- Paket npm: @tensorflow/tfjs. <https://www.npmjs.com/package/@tensorflow/tfjs>
- Paket npm: essentia.js. <https://www.npmjs.com/package/essentia.js>
- Paket npm: meyda. <https://www.npmjs.com/package/meyda>
- Paket npm: onnxruntime-web. <https://www.npmjs.com/package/onnxruntime-web>
- Paket npm: pitchy. <https://www.npmjs.com/package/pitchy>
- Paket npm: realtime-bpm-analyzer. <https://www.npmjs.com/package/realtime-bpm-analyzer>
- Paket npm: web-audio-beat-detector. <https://www.npmjs.com/package/web-audio-beat-detector>
- Parhi, P., Karlson, A. K., Bederson, B. B. (2006). Target size study for one-handed thumb use on small touchscreen devices. MobileHCI 2006. <https://doi.org/10.1145/1152215.1152260>
- Pixabay API. <https://pixabay.com/api/docs/>
- ppy/osu. DelayedResumeOverlay.cs; Player.cs. <https://github.com/ppy/osu>
- Quaver/Quaver.API. ScoreProcessorKeys.cs; JudgementWindows.cs. <https://github.com/Quaver/Quaver.API>
- Raffel, C., dkk. (2014). mir_eval: A transparent implementation of common MIR metrics. <https://doi.org/10.5281/zenodo.1416528>
- ReccoBeats audio features extraction. <https://reccobeats.com/docs/documentation/Analysis/audio-features-extraction>
- ReccoBeats Terms of Service. <https://reccobeats.com/docs/documentation/terms-of-service>
- Registry npm: @capacitor-community/keep-awake. <https://registry.npmjs.org/@capacitor-community/keep-awake>
- Registry npm: @capacitor/android. <https://registry.npmjs.org/@capacitor/android>
- Registry npm: @capacitor/cli. <https://registry.npmjs.org/@capacitor/cli>
- Registry npm: @mdn/browser-compat-data 8.1.12. <https://registry.npmjs.org/@mdn/browser-compat-data>
- Repositori GitHub: adefossez/demucs. <https://github.com/adefossez/demucs>
- Repositori GitHub: aubio/aubio. <https://github.com/aubio/aubio>
- Repositori GitHub: CPJKU/beat_this. <https://github.com/CPJKU/beat_this>
- Repositori GitHub: CPJKU/madmom. <https://github.com/CPJKU/madmom>
- Repositori GitHub: facebookresearch/demucs. <https://github.com/facebookresearch/demucs>
- Repositori GitHub: librosa/librosa. <https://github.com/librosa/librosa>
- Repositori GitHub: marl/crepe. <https://github.com/marl/crepe>
- Repositori GitHub: mir-evaluation/mir_eval. <https://github.com/mir-evaluation/mir_eval>
- Repositori GitHub: mjhydri/BeatNet. <https://github.com/mjhydri/BeatNet>
- Repositori GitHub: MTG/essentia.js. <https://github.com/MTG/essentia.js>
- Repositori GitHub: peterkhayes/pitchfinder. <https://github.com/peterkhayes/pitchfinder>
- Repositori GitHub: qiuxiang/aubiojs. <https://github.com/qiuxiang/aubiojs>
- Repositori GitHub: sevagh/demucs.cpp. <https://github.com/sevagh/demucs.cpp>
- Repositori GitHub: sevagh/free-music-demixer. <https://github.com/sevagh/free-music-demixer>
- Repositori GitHub: shiwano/beat-this-onnx. <https://github.com/shiwano/beat-this-onnx>
- Repositori GitHub: spotify/basic-pitch-ts. <https://github.com/spotify/basic-pitch-ts>
- Repp, B. H. (2005). Sensorimotor synchronization: A review of the tapping literature. <https://doi.org/10.3758/BF03206433>
- Repp, B. H., dan Su, Y.-H. (2013). Sensorimotor synchronization: A review of recent research (2006–2012). <https://doi.org/10.3758/s13423-012-0371-2>
- RFC 7636. <https://www.rfc-editor.org/rfc/rfc7636>
- Rhythm Quest (2021). Devlog 10. <https://rhythmquestgame.com/devlog/10.html>
- Rouard, S., Massa, F., dan Défossez, A. (2023). Hybrid transformers for music source separation. <https://doi.org/10.1109/ICASSP49357.2023.10096956>
- Ryynänen, M. P., dan Klapuri, A. P. (2008). Automatic transcription of melody, bass line, and chords in polyphonic music. <https://doi.org/10.1162/comj.2008.32.3.72>
- Schlüter, J., dan Böck, S. (2014). Improved musical onset detection with convolutional neural networks. <https://doi.org/10.1109/ICASSP.2014.6854953>
- Sekaipedia. Cards. <https://www.sekaipedia.org/wiki/Cards>
- Simply-Love/Simply-Love-SM5. SL_Init.lua. <https://github.com/Simply-Love/Simply-Love-SM5>
- skyostil/fretsonfire. Theme.py; readme.txt. <https://github.com/skyostil/fretsonfire>
- Songstats llms.txt. <https://data.songstats.com/llms.txt>
- SoundStat. <https://soundstat.info/>
- SoundStat OpenAPI. <https://soundstat.info/api/v1/openapi.json>
- SoundStat terms. <https://soundstat.info/terms.html>
- Spotify (27 November 2024). Introducing some changes to our Web API. <https://developer.spotify.com/blog/2024-11-27-changes-to-the-web-api>
- Spotify Developer Policy. <https://developer.spotify.com/policy>
- Spotify Developer Terms. <https://developer.spotify.com/terms>
- Spotify Soloist. <https://developer.spotify.com/personal/documentation/soloist>
- spotify/web-api issue 1073. <https://github.com/spotify/web-api/issues/1073>
- Spotify: Access tiers. <https://developer.spotify.com/personal/documentation/web-api/concepts/access-tiers>
- Spotify: Apps. <https://developer.spotify.com/personal/documentation/web-api/concepts/apps>
- Spotify: Arsip Spotify Developer Policy 2 Juni 2026. <http://web.archive.org/web/20260602064432/https://developer.spotify.com/policy>
- Spotify: Bantuan web player Spotify. <https://support.spotify.com/us/article/web-player-help/>
- Spotify: Blog Introducing refresh token expiration, 18 Juni 2026. <https://developer.spotify.com/blog/2026-06-18-refresh-token-expiration>
- Spotify: Blog Reminder OAuth Migration, 14 Oktober 2025. <https://developer.spotify.com/blog/2025-10-14-reminder-oauth-migration-27-nov-2025>
- Spotify: Blog Update on Developer Access and Platform Security, 6 Februari 2026. <https://developer.spotify.com/blog/2026-02-06-update-on-developer-access-and-platform-security>
- Spotify: Blog Updates to Spotify for Developers, 8 Desember 2026. <https://developer.spotify.com/blog/2026-12-08-updates-to-spotify-for-developers>
- Spotify: Blog Web API quota updates, 23 Juli 2026. <https://developer.spotify.com/blog/2026-07-23-web-api-quota-updates>
- Spotify: Changelog Februari 2026. <https://developer.spotify.com/personal/documentation/web-api/references/changes/february-2026>
- Spotify: Changelog Juli 2026. <https://developer.spotify.com/personal/documentation/web-api/references/changes/july-2026>
- Spotify: Changelog Maret 2026. <https://developer.spotify.com/personal/documentation/web-api/references/changes/march-2026>
- Spotify: Content linking Android. <https://developer.spotify.com/personal/documentation/android/tutorials/content-linking>
- Spotify: Content linking iOS. <https://developer.spotify.com/personal/documentation/ios/tutorials/content-linking>
- Spotify: Control Playback. <https://developer.spotify.com/personal/documentation/web-api/tutorials/control-playback>
- Spotify: Design and Branding Guidelines. <https://developer.spotify.com/personal/documentation/design>
- Spotify: Forum, perangkat tidak aktif. <https://community.spotify.com/t5/Spotify-for-Developers/Spotify-Web-Api-Device-goes-inactive-after-5-seconds-of-pausing/td-p/6521535>
- Spotify: Forum, presisi progress. <https://community.spotify.com/t5/Spotify-for-Developers/Web-API-precise-playback-progress/td-p/6130785>
- Spotify: Forum, SDK di Android WebView. <https://community.spotify.com/t5/Spotify-for-Developers/Webplayback-does-not-work-in-android-webview/td-p/5291412>
- Spotify: Forum, SDK di Chrome Android. <https://community.spotify.com/t5/Spotify-for-Developers/The-Web-Playback-SDK-seems-to-no-longer-work-on-Android/td-p/6640921>
- Spotify: Forum, SDK di WKWebView. <https://community.spotify.com/t5/Spotify-for-Developers/Web-Playback-SDK-behavior-inside-WKWebView-on-iOS/td-p/7456028>
- Spotify: Forum, utas pembaruan Februari 2026. <https://community.spotify.com/t5/Spotify-for-Developers/February-2026-Spotify-for-Developers-update-thread/td-p/7330564>
- Spotify: Get Available Devices. <https://developer.spotify.com/personal/documentation/web-api/reference/get-a-users-available-devices>
- Spotify: Get Playback State. <https://developer.spotify.com/personal/documentation/web-api/reference/get-information-about-the-users-current-playback>
- Spotify: OpenAPI Business. <https://developer.spotify.com/reference/web-api/open-api-schema-business.yaml>
- Spotify: OpenAPI Personal. <https://developer.spotify.com/reference/web-api/open-api-schema-personal.yaml>
- Spotify: Quotas and Rate Limits. <https://developer.spotify.com/personal/documentation/web-api/concepts/rate-limits-personal>
- Spotify: Redirect URIs. <https://developer.spotify.com/personal/documentation/web-api/concepts/redirect_uri>
- Spotify: Referensi Web Playback SDK. <https://developer.spotify.com/personal/documentation/web-playback-sdk/reference>
- Spotify: Refresh Tokens. <https://developer.spotify.com/personal/documentation/web-api/concepts/refresh-tokens>
- Spotify: Scopes. <https://developer.spotify.com/personal/documentation/web-api/concepts/scopes>
- Spotify: Start/Resume Playback. <https://developer.spotify.com/personal/documentation/web-api/reference/start-a-users-playback>
- Spotify: Tutorial Web Playback SDK. <https://developer.spotify.com/personal/documentation/web-playback-sdk/tutorials/getting-started>
- Spotify: User Authorization with PKCE. <https://developer.spotify.com/personal/documentation/web-api/tutorials/user-authorization-with-pkce>
- Spotify: User Management. <https://developer.spotify.com/personal/documentation/web-api/concepts/user-management>
- Spotify: Web Playback SDK. <https://developer.spotify.com/personal/documentation/web-playback-sdk>
- Synthesia. History: cease. <https://www.synthesiagame.com/support/history/cease>
- Takada, A., dkk. (2023). GenéLive! Generating rhythm actions in Love Live! <https://doi.org/10.1609/aaai.v37i4.25657>
- US Copyright Office (2021). Circular 33: Works Not Protected by Copyright. <https://www.copyright.gov/circs/circ33.pdf>
- USPTO TSDR. Serial 78613665, GUITAR HERO. <https://tsdr.uspto.gov/statusview/sn78613665>
- UU Nomor 28 Tahun 2014 tentang Hak Cipta, Pasal 41 (transkripsi Wikisumber). <https://id.wikisource.org/wiki/Halaman:UU_No._28_Tahun_2014.djvu/20>
- van der Steen, M. C., dan Keller, P. E. (2013). The ADaptation and Anticipation Model (ADAM) of sensorimotor synchronization. <https://doi.org/10.3389/fnhum.2013.00253>
- W3C. Gamepad, Remapping. <https://w3c.github.io/gamepad/#remapping>
- W3C. Understanding SC 2.3.1 dan SC 2.5.8 (WCAG 2.2). <https://www.w3.org/WAI/WCAG22/Understanding/>
- WebKit: AudioContext.cpp. <https://github.com/WebKit/WebKit/blob/main/Source/WebCore/Modules/webaudio/AudioContext.cpp>
- WebKit: bug 237322. <https://bugs.webkit.org/show_bug.cgi?id=237322>
- WebKit: bug 254545. <https://bugs.webkit.org/show_bug.cgi?id=254545>
- WebKit: bug 269292. <https://bugs.webkit.org/show_bug.cgi?id=269292>
- WebKit: DOMAudioSession.cpp. <https://github.com/WebKit/WebKit/blob/main/Source/WebCore/Modules/audiosession/DOMAudioSession.cpp>
- Wikipedia. Clone Hero. <https://en.wikipedia.org/wiki/Clone_Hero>
- Wikipedia. Guitar controller. <https://en.wikipedia.org/wiki/Guitar_controller>
- Wikipedia. Guitar Hero (video game). <https://en.wikipedia.org/wiki/Guitar_Hero_(video_game)>
- Wikipedia. Tetris Holding, LLC v. Xio Interactive, Inc. <https://en.wikipedia.org/wiki/Tetris_Holding,_LLC_v._Xio_Interactive,_Inc.>
- wikiwiki.jp. Arcaea; Phigros; Arcaea partner; Muse Dash. <https://wikiwiki.jp/>
- Wu, C.-W., dkk. (2018). A review of automatic drum transcription. <https://doi.org/10.1109/TASLP.2018.2830113>
- YARC-Official/YARG dan YARG.Core. <https://github.com/YARC-Official/YARG.Core>
- YouTube API Services Terms of Service. <https://developers.google.com/youtube/terms/api-services-terms-of-service>
- YouTube Data API playlists.list. <https://developers.google.com/youtube/v3/docs/playlists/list>
- YouTube Data API videos.list. <https://developers.google.com/youtube/v3/docs/videos/list>
- YouTube Developer Policies. <https://developers.google.com/youtube/terms/developer-policies>
- YouTube Developer Policies Guide. <https://developers.google.com/youtube/terms/developer-policies-guide>
- YouTube IFrame Player API. <https://developers.google.com/youtube/iframe_api_reference>
- YouTube Required Minimum Functionality. <https://developers.google.com/youtube/terms/required-minimum-functionality>
