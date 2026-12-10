# Sumber musik dan Spotify

Dokumen ini menjelaskan dari mana lagu di Fantastic Beat berasal, bagaimana integrasi Spotify bekerja beserta batasan dan risikonya, dan apa yang direncanakan untuk YouTube Music serta musik berlisensi terbuka. Model waktu dan kontrak modul yang dirujuk ada di [04-ARSITEKTUR.md](04-ARSITEKTUR.md). Ringkasan riset dan daftar sumber lengkap ada di [RISET.md](RISET.md).

Semua fakta tentang layanan pihak ketiga di dokumen ini diambil dari halaman yang dibaca antara 9 dan 10 Desember 2026. Tautan sumber diletakkan di dekat klaimnya. Hal yang belum bisa dipastikan ditulis "belum terverifikasi".

## 1. Ringkasan sumber lagu

### 1.1 Sumber di v0.1

| Sumber | Asal audio | Asal chart | Ketepatan waktu | Catatan |
| --- | --- | --- | --- | --- |
| Bawaan | disintesis kode saat persiapan lagu (OfflineAudioContext, stereo 44,1 kHz) | peristiwa komposisi yang waktunya diketahui pasti | tepat | lima lagu orisinal, artis "Fantastic Beat", bisa dimainkan tanpa internet |
| Lokal | berkas audio milik pemain dari perangkat | analisis berkas di Web Worker | tepat | format aman MP3, M4A/AAC, WAV; disimpan di IndexedDB |
| Spotify | diputar oleh Spotify (Web Playback SDK atau aplikasi Spotify lewat Spotify Connect) | grid ketukan dari ketukan pemain, berkas lokal yang dipasangkan, atau paket chart | perkiraan | butuh Premium, maksimal pemilik ditambah 5 akun, risiko kebijakan di bagian 2 |

Lagu bawaan v0.1:

| id | Judul | BPM | Panggung | Durasi |
| --- | --- | --- | --- | --- |
| `langkah-pertama` | Langkah Pertama | 92 | orbit-neon | sekitar 60 s, lagu tutorial |
| `orbit-neon` | Orbit Neon | 118 | orbit-neon | sekitar 110 s |
| `planet-xylo` | Planet Xylo | 104 | planet-xylo | sekitar 110 s |
| `badai-listrik` | Badai Listrik | 128 | badai-listrik | sekitar 115 s |
| `hujan-meteor` | Hujan Meteor | 150 | badai-listrik | sekitar 110 s |

Kata "download" dalam visi pemilik proyek diterjemahkan sebagai persiapan lagu: render lagu bawaan, analisis lagu lokal, atau persiapan ketukan lagu Spotify. Hasilnya disimpan supaya permainan berikutnya langsung siap. Audio Spotify tidak pernah diunduh.

### 1.2 Sumber yang menyusul

| Sumber | Rencana | Status |
| --- | --- | --- |
| YouTube Music | v0.2, pemutar video YouTube yang terlihat di layar dan pustaka dari YouTube Data API (bagian 4) | tab tampil dengan label "Segera hadir" |
| Musik berlisensi Creative Commons | pustaka lagu dari Jamendo, Internet Archive (netlabels), atau Openverse, dengan atribusi per lagu (bagian 1.3) | setelah v0.2 |
| Impor MIDI atau tab | chart dari nada yang sudah tertulis, tanpa analisis audio | setelah v0.2, format belum diriset di dokumen ini |
| Mode Musik Luar | alternatif yang patuh kebijakan: game tidak memakai API Spotify sama sekali; pemain memutar lagu di aplikasi musik apa pun, lalu mengetuk untuk sinkron | ditawarkan kepada pemilik dan tidak dipilih untuk v0.1; dicatat di [07-ROADMAP-DAN-RISIKO.md](07-ROADMAP-DAN-RISIKO.md) sebagai cadangan bila Client ID Spotify dinonaktifkan |

### 1.3 Catatan awal musik berlisensi terbuka

Bagian ini bahan untuk versi setelah v0.2, belum untuk dikerjakan.

- Jamendo: setiap aplikasi butuh `client_id` dari portal developer ([autentikasi Jamendo](https://developer.jamendo.com/v3.0/authentication)). Ketentuan API (terakhir diubah 17 September 2013) menyatakan "The API may be used freely for non-commercial uses." ([api_terms_of_use](https://devportal.jamendo.com/api_terms_of_use)). Izin unduh ditentukan artis per lagu lewat field `audiodownload_allowed` ([dokumentasi tracks](https://developer.jamendo.com/v3.0/tracks)).
- Internet Archive: koleksi `netlabels` bisa dicari lewat `advancedsearch.php` dan berkasnya bisa diambil dengan CORS terbuka (uji langsung 9 Desember 2026). Lisensi berbeda per item dan banyak yang BY-NC-ND. Teks ketentuan penggunaan Internet Archive saat ini belum terverifikasi.
- Openverse: endpoint `https://api.openverse.org/v1/audio/` bisa dipakai tanpa akun; header respons uji 9 Desember 2026 menunjukkan batas anonim 100 permintaan per menit dan 1.000 per hari. Sumber audionya Jamendo, Wikimedia, dan Freesound.
- Lisensi: definisi Adapted Material di CC BY 4.0 menyebut "Adapted Material is always produced where the Licensed Material is synched in timed relation with a moving image." ([legalcode CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode.en)). Apakah visual game yang mengikuti lagu termasuk "moving image" belum terverifikasi. Pilihan yang aman: hanya memakai lagu CC0, BY, atau BY-SA (NC boleh selama proyek tetap nonkomersial) dan menghindari lisensi ND.
- Tidak dipakai: Free Music Archive melarang tautan langsung ke berkas mp3 dan permintaan otomatis ([terms of use FMA](https://freemusicarchive.org/terms_of_use)); API Pixabay hanya mencakup gambar dan video ([dokumentasi API Pixabay](https://pixabay.com/api/docs/)); unduhan ccMixter ditolak (403) tanpa header Referer dari situsnya sendiri (uji 9 Desember 2026).

## 2. Spotify

### 2.1 Keputusan pemilik proyek

Pada 9 Desember 2026, Ahmad memutuskan memakai integrasi Spotify penuh untuk pemakaian pribadi. Keputusan itu diambil setelah ia diberi tahu bahwa Kebijakan Developer Spotify melarang pembuatan game dan sinkronisasi rekaman suara dengan media visual. Alternatif yang patuh (Mode Musik Luar) sudah ditawarkan dan tidak dipilih untuk v0.1.

Kewajiban yang mengikuti keputusan itu:

1. Docs dan layar Pengaturan > Akun dan Koneksi menampilkan catatan risiko apa adanya (bagian 2.4).
2. Audio Spotify tidak pernah diunduh, direkam, disimpan, atau dianalisis.
3. Efek suara game mati selama lagu Spotify diputar, sehingga tidak ada audio lain yang bertumpuk dengan audio Spotify.
4. Integrasi Spotify tidak diiklankan sebagai fitur publik. README dan halaman rilis tidak menjanjikannya.
5. Pemain bisa memutus sambungan Spotify kapan saja. Token login dan profil Spotify dihapus seketika, dan persiapan ketukan ikut dihapus bila pemain mencentang pilihannya di dialog konfirmasi (bagian 2.20).

### 2.2 Kutipan kebijakan yang relevan

Halaman [Spotify Developer Policy](https://developer.spotify.com/policy) yang dibaca pada 9 Desember 2026 bertanda "Effective as of 7 January, 2027". Versi sebelumnya, "Effective as of 15 May, 2025" ([arsip 2 Juni 2026](http://web.archive.org/web/20260602064432/https://developer.spotify.com/policy)), memuat larangan game, sinkronisasi, pencampuran, dan analisis dengan kalimat yang sama. Jadi larangan itu berlaku sebelum maupun sesudah 7 Januari 2027. Menurut [blog Spotify 8 Desember 2026](https://developer.spotify.com/blog/2026-12-08-updates-to-spotify-for-developers), developer lama terikat versi baru mulai 7 Januari 2027, sedangkan "New developers need to be compliant from the date you sign up."

Halaman kebijakan tidak menomori butirnya. Nomor di tabel adalah urutan butir di bagian III, dihitung dari atas.

| Butir | Kutipan persis | Artinya bagi Fantastic Beat |
| --- | --- | --- |
| III.2 | "Do not create a game, including trivia quizzes." | Fantastic Beat adalah game. Integrasi Spotify melanggar butir ini, apa pun cara teknisnya. |
| III.6 | "Do not synchronize any sound recordings with any visual media, including any advertising, film, television program, slideshow, video, or similar content." | Jalur nada dan panggung 3D bergerak mengikuti lagu. Ini sinkronisasi dengan media visual. |
| III.7 | "Do not permit any device or system to segue, mix, re-mix, or overlap any Spotify Content with any other audio content (including other Spotify Content)." | Efek suara ketukan dan metronom dimatikan selama lagu Spotify diputar. |
| III.13 | "Do not analyze the Spotify Content or the Spotify Service for any purpose, including without limitation, creating new or derived listenership metrics, benchmarking, functionality, usage statistics, user metrics, or building profiles of users, including for the purpose of targeting them with advertising or marketing." | Audio Spotify tidak dianalisis. Chart lagu Spotify berasal dari ketukan pemain, berkas lokal miliknya, atau paket chart. |
| III.5 | "Do not create any product or service which is integrated with streams or any other content from another service, including but not limited to song lyrics." | Daftar lagu Spotify tidak dicampur dengan sumber layanan lain dalam satu daftar atau satu sesi main. |
| II.5 | "there shall be no playback of Spotify Content without showing relevant cover art and metadata, and relevant Spotify attributions, in your SDA." | Selama lagu Spotify diputar, HUD menampilkan sampul, judul, artis, dan logo Spotify (bagian 2.20). |
| I | "you must provide all users with a working and easily accessible mechanism to disconnect their Spotify account from your SDA at any time" dan menghapus data pribadi pengguna "within five (5) days of disconnection" | Tombol Putuskan di Pengaturan > Akun dan Koneksi menghapus token dan profil Spotify seketika, dan persiapan ketukan ikut dihapus bila dicentang (bagian 2.20). |
| VI | "Your SDA must be visually distinguishable from the Spotify Service." | Tampilan Fantastic Beat (palet, font Chakra Petch dan Plus Jakarta Sans) tidak meniru Spotify. Font milik Spotify tidak dipakai. |

Kebijakan ini juga membatasi Web Playback SDK untuk pemakaian nonkomersial: "This SDK must not be used in commercial projects without Spotify's prior written approval." ([halaman Web Playback SDK](https://developer.spotify.com/personal/documentation/web-playback-sdk)).

### 2.3 Risiko

Ketentuan Developer Spotify ([Developer Terms](https://developer.spotify.com/terms), "Last Updated: December 8, 2026") memberi Spotify wewenang luas:

- "Any licenses contained in these Developer Terms will terminate automatically and without notice if we reasonably believe you have breached any of these Developer Terms."
- "We may take enforcement action at any time, including while we investigate your SDA. We may or may not notify you in advance. Enforcement can include revoking your Security Codes, disabling your SDA, restricting your, and your SDA's, access to the Spotify Platform (including its functionality)"
- "We may suspend or end your access to the Spotify Platform or individual permissions that your SDA has not used or accessed within a 90-day period with or without notice to you."
- Setelah pengakhiran, developer wajib "delete all Spotify Content (including Spotify Personal Data) obtained through use of the Spotify Platform".

Yang mungkin terjadi, dari yang paling mungkin:

| Kejadian | Dampak | Yang sudah disiapkan |
| --- | --- | --- |
| Client ID dinonaktifkan atau dicabut | Tab Spotify berhenti bekerja untuk semua akun | Lagu bawaan dan lokal tidak bergantung pada Spotify. Mode Musik Luar ada di roadmap sebagai cadangan. Pesan galat menjelaskan keadaannya. |
| Spotify mengubah endpoint atau ketentuan lagi | Fitur tertentu berhenti tanpa pemberitahuan | Klien API kecil dan terpisah di `src/integrations/spotify/`, galat dipetakan ke kode tetap. |
| Akses developer Ahmad dibatasi | Ia tidak bisa membuat aplikasi Spotify lain | Belum ada mitigasi. Ini bagian dari risiko yang diterima pemilik. |
| Tindakan terhadap akun pendengar | Belum diketahui | Ketentuan developer yang dibaca hanya menyebut tindakan terhadap aplikasi dan akses platform. Riset ini tidak menemukan ketentuan yang menyebut akun pendengar untuk kasus seperti ini; status itu belum terverifikasi. |

Risiko ini sama besarnya untuk Ahmad dan teman-temannya yang didaftarkan. Teman perlu diberi tahu sebelum emailnya didaftarkan.

### 2.4 Catatan risiko di Pengaturan > Akun dan Koneksi

Teks catatan risiko yang tampil ke pemain hanya ada di [03-LAYAR-DAN-ALUR.md](03-LAYAR-DAN-ALUR.md) bagian 11 (Akun dan Koneksi, tabel "Tentang risiko Spotify"). Teks yang sama dipakai di layar Sambungkan (03 bagian 13). Isinya menyebut butir III.2 dan III.6, batas pemilik ditambah paling banyak lima teman yang didaftarkan, kemungkinan Spotify menonaktifkan akses kapan saja, dan bahwa audio Spotify tidak pernah diunduh, direkam, atau dianalisis. Bila kebijakan berubah, perbarui teks di 03 dan bagian 2.2 dokumen ini bersamaan.

### 2.5 Batas akun dan syarat Premium

| Hal | Ketentuan | Sumber |
| --- | --- | --- |
| Tier aplikasi | Aplikasi baru masuk tier Personal: "Build for yourself. Add Spotify to a personal, non-commercial project." | [Access tiers](https://developer.spotify.com/personal/documentation/web-api/concepts/access-tiers) |
| Siapa yang bisa memakai | "The app owner and up to five other Spotify users you add in User Management." Pemilik tidak dihitung dalam batas lima. | [Access tiers](https://developer.spotify.com/personal/documentation/web-api/concepts/access-tiers), [User Management](https://developer.spotify.com/personal/documentation/web-api/concepts/user-management) |
| Premium pemilik aplikasi | "The app owner needs Spotify Premium." | [Access tiers](https://developer.spotify.com/personal/documentation/web-api/concepts/access-tiers) |
| Premium akun teman | Staf forum Spotify: "only the main account needs to be on Premium, the authorized accounts used for testing do not need to have a subscription." Ini untuk akses API umum. | [utas pembaruan Februari 2026](https://community.spotify.com/t5/Spotify-for-Developers/February-2026-Spotify-for-Developers-update-thread/td-p/7330564) |
| Premium untuk memutar | Perintah pemutar "only work for Premium accounts". Web Playback SDK "requires a Spotify Premium subscription (mobile only types of premium subscriptions are excluded)". | [Control Playback](https://developer.spotify.com/personal/documentation/web-api/tutorials/control-playback), [Web Playback SDK](https://developer.spotify.com/personal/documentation/web-playback-sdk) |
| Jenis Premium | Apakah Premium Student dihitung sebagai Premium untuk pemilik aplikasi belum dinyatakan di dokumentasi. Premium Student bukan paket khusus HP, jadi semestinya memenuhi, tetapi belum terverifikasi. Akibatnya bila tidak memenuhi juga belum terverifikasi; T12 mencatat respons nyata dengan akun Ahmad di STATUS.md. | utas forum di atas tidak membahasnya |
| Jumlah aplikasi | Hingga 25 aplikasi per akun developer (berubah dari 1 pada Juli 2026). | [Changelog Juli 2026](https://developer.spotify.com/personal/documentation/web-api/references/changes/july-2026) |
| Data profil | Aplikasi Personal tidak menerima email, negara, atau jenis langganan: "Personal apps never receive this data". | [Scopes](https://developer.spotify.com/personal/documentation/web-api/concepts/scopes) |

Akibat baris terakhir: game tidak bisa membaca apakah sebuah akun Premium dari profilnya. Status Premium baru diketahui saat pemutaran gagal (event `account_error` di SDK atau 403 dari endpoint pemutar). Field `SpotifyUser.product` di kontrak tidak bisa diisi; usulan menghapusnya atau menjadikannya opsional sudah dicatat di [STATUS.md](STATUS.md) bagian Kurang. Layar tidak menampilkan jenis langganan ([03-LAYAR-DAN-ALUR.md](03-LAYAR-DAN-ALUR.md) bagian 11).

Teman yang memakai paket Premium khusus HP tidak bisa memakai pemutar browser, tetapi mungkin masih bisa lewat Spotify Connect. Kemungkinan kedua ini belum terverifikasi.

### 2.6 Membuat aplikasi di Spotify Developer Dashboard

Langkah ini dikerjakan Ahmad sekali. Panduan instal lengkap ada di [08-PANDUAN-INSTAL-DAN-RILIS.md](08-PANDUAN-INSTAL-DAN-RILIS.md); bagian ini mencatat isian yang khusus Spotify. Sumber: [Apps](https://developer.spotify.com/personal/documentation/web-api/concepts/apps) dan [User Management](https://developer.spotify.com/personal/documentation/web-api/concepts/user-management).

1. Masuk ke [Developer Dashboard](https://developer.spotify.com/dashboard) dengan akun Spotify Premium milik Ahmad.
2. Pilih Create app, lalu isi:
   - App name: `Fantastic Beat`. Nama ini tidak memuat kata "Spotify", supaya aplikasi tetap terbedakan dari Spotify (Developer Policy bagian VI, bagian 2.2). Apakah pedoman merek melarang nama yang memuat "Spotify" secara tegas belum terverifikasi.
   - App description: kalimat singkat, misalnya "Game ritme pribadi". Deskripsi ini dilihat pengguna saat login.
   - Redirect URIs: tiga alamat di bagian 2.7, persis sama hurufnya.
   - Bila Dashboard menanyakan API yang dipakai, pilih Web API dan Web Playback SDK. Apakah formulir saat ini menanyakannya belum terverifikasi.
3. Setujui Developer Terms, lalu Save.
4. Di halaman ringkasan aplikasi, periksa Web API tier tertulis Personal dan catat Refresh token lifetime.
5. Salin Client ID. Isi ke `VITE_SPOTIFY_CLIENT_ID` (berkas `.env.local` untuk pengembangan dan variabel repositori GitHub Actions untuk build web), atau tempel di Pengaturan > Akun dan Koneksi. Client ID bukan rahasia. Client Secret tidak dipakai sama sekali karena alur PKCE tidak membutuhkannya; jangan menyalinnya ke mana pun.
6. Kolom Android packages dan iOS app bundles boleh diisi `id.my.ngiliyun.fantasticbeat`. Sidik jari SHA1 Android hanya diperlukan bila nanti memakai Android SDK Spotify, yang tidak dipakai di v0.1.
7. Daftarkan teman di tab User Management: isi Full name dan email akun Spotify mereka, lalu Add user. Email harus sama persis dengan email akun Spotify; bila tidak, teman itu mendapat 403 walau sudah ditambahkan. Halaman ini menunjukkan jumlah slot yang terpakai dari lima. Berapa lama perubahan berlaku belum terverifikasi; bila teman masih mendapat 403 tepat setelah ditambahkan, coba lagi beberapa saat kemudian.

Login yang berhasil tidak berarti akun sudah terdaftar. Spotify memeriksa daftar izin saat panggilan API, dan akun yang belum terdaftar mendapat pesan "Check settings on https://developer.spotify.com/dashboard, the user may not be registered." ([User Management](https://developer.spotify.com/personal/documentation/web-api/concepts/user-management)).

### 2.7 Redirect URI

Aturan Spotify ([Redirect URIs](https://developer.spotify.com/personal/documentation/web-api/concepts/redirect_uri)): HTTPS wajib; HTTP hanya boleh untuk alamat loopback dengan IP eksplisit dan port ("`localhost` is not allowed"); aplikasi mobile boleh memakai skema khusus. Implicit grant, redirect HTTP biasa, dan alias localhost dihapus sejak 27 November 2025 ([blog migrasi OAuth](https://developer.spotify.com/blog/2025-10-14-reminder-oauth-migration-27-nov-2025)).

| Lingkungan | Redirect URI yang didaftarkan | Catatan |
| --- | --- | --- |
| Web hosting sendiri | `https://<alamat-web-kamu>/` | alamat persis tempat web diunggah, dengan garis miring di akhir |
| Pengembangan | `http://127.0.0.1:5173/` | buka aplikasi di `http://127.0.0.1:5173`, bukan `localhost` |
| Android dan iOS | `fantasticbeat://spotify-callback` | skema `fantasticbeat` hanya dipakai aplikasi ini |

URI di permintaan otorisasi harus sama persis dengan yang terdaftar, termasuk garis miring di akhir: "`https://example.com/callback` and `https://example.com/callback/` are not the same." Pengecualiannya port loopback: "In a PKCE request, Spotify accepts any port on a loopback address, as long as the path matches a registered loopback URI". Jadi `http://127.0.0.1:4173/` dari `vite preview` juga diterima tanpa didaftarkan terpisah.

Di kode, URI web diberikan lewat `SpotifyDeps.webRedirectUri`. Native selalu memakai `fantasticbeat://spotify-callback`.

### 2.8 Scope

Game meminta enam scope berikut, tidak lebih. Deskripsi diambil dari halaman [Scopes](https://developer.spotify.com/personal/documentation/web-api/concepts/scopes).

| Scope | Dipakai untuk |
| --- | --- |
| `user-read-playback-state` | daftar perangkat (`GET /me/player/devices`) dan polling state pemutar (`GET /me/player`) |
| `user-modify-playback-state` | putar, jeda, pindahkan pemutaran ke perangkat, dan seek |
| `streaming` | Web Playback SDK di browser desktop ("This scope is currently available to the Web Playback SDK. The user must have a Spotify Premium account.") |
| `user-library-read` | daftar Lagu yang Disukai (`GET /me/tracks`) |
| `playlist-read-private` | daftar playlist milik pemain (`GET /me/playlists`) dan isi playlist privat (`GET /playlists/{id}/items`) |
| `playlist-read-collaborative` | menyertakan playlist kolaboratif di daftar playlist |

Tidak diminta: `user-read-private` dan `user-read-email`, karena aplikasi Personal tidak menerima data itu; `user-read-currently-playing`, karena `GET /me/player` sudah memakai `user-read-playback-state`.

Nilai parameter `scope`:

```
user-read-playback-state user-modify-playback-state streaming user-library-read playlist-read-private playlist-read-collaborative
```

### 2.9 Alur login PKCE

Login memakai Authorization Code dengan PKCE dari klien, tanpa server dan tanpa Client Secret, mengikuti [tutorial PKCE Spotify](https://developer.spotify.com/personal/documentation/web-api/tutorials/user-authorization-with-pkce) dan [RFC 7636](https://www.rfc-editor.org/rfc/rfc7636).

1. `connect()` membuat `code_verifier` acak (tutorial Spotify memakai 64 karakter; RFC 7636 mengizinkan 43 sampai 128) dan `state` acak, lalu menyimpan keduanya di localStorage `fb.spotify.pkce.v1`. localStorage dipilih, bukan sessionStorage seperti di tutorial, karena di aplikasi native login terjadi di browser sistem lalu kembali ke WebView lewat deep link.
2. `code_challenge` = SHA-256 dari verifier, dikodekan base64url.
3. Arahkan ke `https://accounts.spotify.com/authorize` dengan `client_id`, `response_type=code`, `redirect_uri`, `scope`, `state`, `code_challenge_method=S256`, dan `code_challenge`. Di web halaman berpindah; di Android dan iOS `platform.openExternal` membuka browser sistem.
4. Spotify kembali ke redirect URI dengan `?code=...&state=...`. Di web, `handleRedirect(location.href)` dipanggil saat aplikasi dimuat. Di native, `platform.onDeepLink` meneruskan URL `fantasticbeat://spotify-callback?...` ke `handleRedirect`.
5. Bila `state` tidak cocok dengan yang disimpan, berhenti dan tampilkan galat `spotify-login`. Kode tidak ditukar.
6. Tukar kode: `POST https://accounts.spotify.com/api/token` berbentuk form dengan `grant_type=authorization_code`, `code`, `redirect_uri`, `client_id`, dan `code_verifier`.
7. Hapus verifier dan state segera setelah dibaca. Simpan token di `fb.spotify.token.v1`.
8. Panggil `GET /me` untuk nama tampilan dan foto. Panggilan ini sekaligus menguji daftar izin; 403 dengan pesan "the user may not be registered" berarti email belum didaftarkan.

Token di localStorage bisa dibaca skrip apa pun di halaman. Mitigasinya ada di [04-ARSITEKTUR.md](04-ARSITEKTUR.md) bagian 10: Content Security Policy, tanpa `innerHTML` dari data luar, dan satu-satunya skrip pihak ketiga adalah `https://sdk.scdn.co/spotify-player.js` yang dimuat saat dibutuhkan.

### 2.10 Umur token dan refresh

| Token | Umur | Sumber |
| --- | --- | --- |
| Access token | 1 jam (`expires_in: 3600`) | [Refresh Tokens](https://developer.spotify.com/personal/documentation/web-api/concepts/refresh-tokens) |
| Refresh token | 6 bulan (180 hari) sejak pengguna memberi izin. Refresh tidak memperpanjangnya. | [Refresh Tokens](https://developer.spotify.com/personal/documentation/web-api/concepts/refresh-tokens), [blog 18 Juni 2026](https://developer.spotify.com/blog/2026-06-18-refresh-token-expiration) |

Aturan di klien:

- Segarkan token 60 detik sebelum kedaluwarsa, sesuai margin di tutorial PKCE. Body refresh: `grant_type=refresh_token`, `refresh_token`, `client_id`.
- Bila respons membawa `refresh_token` baru, simpan yang baru karena yang lama berhenti bekerja. Bila tidak, pakai yang lama.
- Bila panggilan API mengembalikan 401, segarkan sekali lalu ulangi sekali. Bila 401 lagi, minta login ulang.
- `invalid_grant` dari endpoint token berarti refresh token kedaluwarsa, dicabut, atau sudah diganti. Hapus token dan minta login ulang (`spotify-login`).
- `invalid_client` berarti Client ID salah. Jangan hapus token pengguna; tampilkan `spotify-belum-diatur`.
- Galat jaringan, 429, atau 5xx dari endpoint token tidak berarti token rusak. Simpan token dan coba lagi nanti.
- Hanya satu refresh berjalan pada satu waktu. Tutorial Spotify memakai `navigator.locks` untuk ini; bila API itu tidak ada, pakai satu Promise bersama di modul.

Web Playback SDK memanggil `getOAuthToken` setiap `connect()` dan setiap token kedaluwarsa, maksimal 60 menit ([referensi SDK](https://developer.spotify.com/personal/documentation/web-playback-sdk/reference)). Callback itu memakai fungsi token yang sama.

### 2.11 Endpoint yang dipakai

Basis API `https://api.spotify.com/v1`. Daftar ini mengikuti [changelog Februari 2026](https://developer.spotify.com/personal/documentation/web-api/references/changes/february-2026), yang menghapus atau mengganti banyak endpoint lama.

| Fungsi kontrak | Endpoint | Catatan |
| --- | --- | --- |
| `connect`, `handleRedirect` | `GET https://accounts.spotify.com/authorize`, `POST https://accounts.spotify.com/api/token` | bagian 2.9 |
| `user` | `GET /me` | tanpa email, negara, dan `product` |
| `likedTracks` | `GET /me/tracks` | `limit` maksimal 50 |
| `playlists` | `GET /me/playlists` | `limit` maksimal 50 |
| `playlistTracks` | `GET /playlists/{id}/items` | pengganti `/tracks`. Isi hanya dikirim untuk playlist milik pemain: "other playlists will only provide metadata". Playlist orang lain yang diikuti tampil tanpa isi. |
| `search` | `GET /search?type=track` | `limit` maksimal 10, bawaan 5, sejak Februari 2026 |
| `devices` | `GET /me/player/devices` | bagian 2.13 |
| `createPlayer` (Connect) | `PUT /me/player/play?device_id=...` dengan `uris` dan `position_ms`; `PUT /me/player/pause`; `GET /me/player` | "The order of execution is not guaranteed when you use this API with other Player API endpoints." ([Start/Resume Playback](https://developer.spotify.com/personal/documentation/web-api/reference/start-a-users-playback)) |
| `createPlayer` (browser) | SDK `Spotify.Player`, lalu `PUT /me/player` (transfer) atau `PUT /me/player/play?device_id=` ke perangkat SDK | posisi dibaca dari `player.getCurrentState()` secara lokal |
| detail lagu untuk paket chart | `GET /tracks/{id}` | `external_ids.isrc` kembali tersedia sejak [Maret 2026](https://developer.spotify.com/personal/documentation/web-api/references/changes/march-2026) |

Endpoint `audio-features` dan `audio-analysis` sudah deprecated dan dibatasi; di spesifikasi Business keduanya ditandai `deprecated: true` dan `x-spotify-restricted: true`, dan tidak ada di spesifikasi Personal. Spotify tidak menyediakan sumber tempo atau ketukan untuk aplikasi ini. Field `popularity` dan `available_markets` juga sudah dihapus dari objek lagu.

### 2.12 Dukungan Web Playback SDK

Halaman resmi menyatakan SDK "is supported by most web browsers (Chrome, Firefox, Safari and Microsoft Edge) in both mobile (Android and iOS) and Desktop (macOS, Windows and Linux)" ([Web Playback SDK](https://developer.spotify.com/personal/documentation/web-playback-sdk)). Laporan di forum menunjukkan gambaran yang lebih rumit di HP dan WebView.

| Lingkungan | Dokumentasi resmi | Laporan lain | Keputusan v0.1 |
| --- | --- | --- | --- |
| Browser desktop (Chrome, Edge, Firefox, Safari) | didukung | Firefox perlu DRM diaktifkan ([bantuan web player](https://support.spotify.com/us/article/web-player-help/)) | pemutar default di desktop |
| Safari iOS | didukung dengan batasan: "The playback does not start automatically after transfering playback. The user must interact with the SDK events to play audio." Volume tidak bisa diatur dari JavaScript di iOS. | `activateElement()` harus dipanggil dalam gesture pengguna ([tutorial SDK](https://developer.spotify.com/personal/documentation/web-playback-sdk/tutorials/getting-started)) | tidak ditawarkan; HP memakai Connect |
| WKWebView (Capacitor iOS) | tidak disebut | utas 1 Juni 2026 melaporkan gangguan AVAudioSession dan galat notification center ([forum](https://community.spotify.com/t5/Spotify-for-Developers/Web-Playback-SDK-behavior-inside-WKWebView-on-iOS/td-p/7456028)); satu balasan di utas lain menyebut iOS web-view berjalan | tidak dipakai |
| Chrome Android | didukung | `EMEError: Unable to set L1 security level` di Galaxy S22, selesai setelah pembaruan sistem karena perangkat turun ke Widevine L3 ([forum](https://community.spotify.com/t5/Spotify-for-Developers/The-Web-Playback-SDK-seems-to-no-longer-work-on-Android/td-p/6640921), tanggal tidak tertera) | tidak ditawarkan di v0.1; HP memakai Connect |
| Android WebView (Capacitor Android) | tidak disebut | `EMEError: No supported keysystem was found` di berbagai perangkat, tanpa penyelesaian ([forum, 8 November 2021](https://community.spotify.com/t5/Spotify-for-Developers/Webplayback-does-not-work-in-android-webview/td-p/5291412)) | tidak dipakai |

`canUseBrowserPlayer()` mengembalikan `true` hanya di web desktop. Bila SDK memancarkan `initialization_error` ("Most likely due to the browser not supporting EME protection"), game beralih ke Connect tanpa menampilkan galat. Pengaturan `spotify.preferredPlayer` (`otomatis`, `browser`, `connect`) memungkinkan pemain desktop memilih Connect secara manual.

Ada plugin pihak ketiga `@jacquesbeets/capacitor-spotify` (versi 0.4.1, Agustus 2026) yang membungkus App Remote SDK iOS dan Android. Plugin ini baru, belum punya pengguna yang terlihat, dan tidak dipakai di v0.1.

### 2.13 Spotify Connect dan perangkat yang hilang

Di HP dan aplikasi native, game mengendalikan aplikasi Spotify yang terpasang di perangkat yang sama lewat Web API. Perintah pemutar "go to the user's active Spotify device, such as the Spotify app or a speaker. They do not play audio in the browser." ([Control Playback](https://developer.spotify.com/personal/documentation/web-api/tutorials/control-playback)).

Yang perlu diperhitungkan:

- Perangkat harus terlihat di `GET /me/player/devices`. Dokumentasi menyebut "Some device models are not supported and will not be listed", dan `device_id` "is unique and persistent to some extent. However, this is not guaranteed and any cached device_id should periodically be cleared out and refetched" ([Get Available Devices](https://developer.spotify.com/personal/documentation/web-api/reference/get-a-users-available-devices)).
- Aplikasi Spotify di HP bisa hilang dari daftar saat berjalan di latar belakang dan sedang tidak memutar. Utas forum 19 November 2024 dari pengguna iPhone 12 mini melaporkan perangkat "gets disconnected when Spotify is running in the background", dengan judul "Device goes inactive after 5 seconds of pausing" ([forum](https://community.spotify.com/t5/Spotify-for-Developers/Spotify-Web-Api-Device-goes-inactive-after-5-seconds-of-pausing/td-p/6521535)). Angka 5 detik hanya ada di judul dan belum terverifikasi.
- `404` dari endpoint pemutar berarti tidak ada perangkat aktif. `403` bisa berarti akun bukan Premium, scope kurang, perangkat menolak perintah (`is_restricted`), atau akun belum terdaftar.
- `is_restricted: true` berarti "no Web API commands will be accepted by this device".

Alur di layar Spotify (T14):

1. Sebelum main, panggil `devices()`. Bila daftar kosong, tampilkan galat `spotify-tanpa-perangkat` dengan tombol Buka Spotify (bagian 2.21). Pemain memutar lagu apa saja sebentar di aplikasi Spotify, lalu kembali. Game memanggil `devices()` lagi saat aplikasi kembali ke depan.
2. Perangkat dengan `is_active: true` dipilih otomatis; bila ada beberapa, pemain memilih.
3. Saat main dimulai, kirim `PUT /me/player/play?device_id=...` dengan `uris: ["spotify:track:<id>"]` dan `position_ms`.
4. Saat game dijeda (menu jeda atau aplikasi ke latar belakang), kirim `PUT /me/player/pause`. Saat lanjut, kirim `play` dengan `device_id` dan `position_ms` dari 2 detik sebelum titik jeda. Bila hasilnya 404, kembali ke langkah 1.
5. Sesi audio game memakai mode `campur` (iOS: `AVAudioSession` playback dengan `mixWithOthers`) supaya game tidak memotong audio aplikasi Spotify ([04-ARSITEKTUR.md](04-ARSITEKTUR.md) bagian 8).

### 2.14 Makna `timestamp` dan `progress_ms`

Respons `GET /me/player` ([Get Playback State](https://developer.spotify.com/personal/documentation/web-api/reference/get-information-about-the-users-current-playback)):

- `progress_ms`: "Progress into the currently playing track or episode. Can be null."
- `timestamp`: "Unix Millisecond Timestamp when playback state was last changed (play, pause, skip, scrub, new song, etc.)."

`timestamp` bukan waktu saat data diambil dan tidak berubah selama lagu berjalan normal. Ini cocok dengan laporan lama di [spotify/web-api issue 1073](https://github.com/spotify/web-api/issues/1073) (2018). Selain itu, `timestamp` berasal dari jam server, sehingga tidak bisa dibandingkan langsung dengan `performance.now()`. Karena itu estimator jam tidak memakai `timestamp`; ia memakai waktu kirim dan terima di perangkat sendiri (bagian 2.16).

Seorang developer melaporkan bahwa "Progress_ms is always randomly delayed by 0.5-1.5s" walau aplikasi dan pemutar ada di mesin yang sama ([forum, 12 Juni 2024](https://community.spotify.com/t5/Spotify-for-Developers/Web-API-precise-playback-progress/td-p/6130785)). Laporan ini belum diukur sendiri. Bila benar, satu sampel saja tidak cukup, dan median beberapa sampel ditambah sinkron adaptif menjadi wajib.

Di mode browser, posisi dibaca dari `WebPlaybackState.position` lewat `getCurrentState()` tanpa panggilan jaringan. Referensi resmi tidak mendokumentasikan field `timestamp` di objek ini; field itu hanya ada di paket tipe komunitas `@types/spotify-web-playback-sdk` versi 0.1.19 (November 2023), jadi tidak diandalkan.

### 2.15 Batas laju dan rencana polling

Aplikasi Personal kena dua batas ([Quotas and Rate Limits](https://developer.spotify.com/personal/documentation/web-api/concepts/rate-limits-personal)):

- Kuota per akun developer, dibagi ke semua aplikasi Personal milik Ahmad dan semua penggunanya. "The specific bucket groupings and their limits are not published and are subject to change."
- Batas laju jangka pendek: "A sudden burst of requests can be rate limited even when your app's overall traffic is low."

Keduanya mengembalikan 429 dengan header `Retry-After`. Bedanya ada di body: kuota habis membawa `"reason": "QUOTA_EXCEEDED"`, batas laju tidak membawa `reason`.

Penanganan di klien API (T12):

- Batas laju: tunggu `Retry-After` (1 detik bila tidak ada), ulangi paling banyak 3 kali, lalu anggap gagal dengan `spotify-batas-permintaan`.
- Kuota habis: hentikan permintaan ke endpoint itu, jangan ulangi otomatis, tampilkan pesan bahwa fitur Spotify sementara tidak tersedia. Lagu bawaan dan lokal tetap bisa dimainkan.
- Simpan hasil pustaka (lagu disukai, playlist) di memori selama sesi aplikasi supaya membuka tab berulang kali tidak memanggil API lagi.

Rencana polling saat main mengikuti [04-ARSITEKTUR.md](04-ARSITEKTUR.md) bagian 4: tiap 250 ms selama 3 detik pertama, lalu tiap 2 detik.

| Mode | Sumber posisi | Permintaan Web API per lagu 3 menit |
| --- | --- | --- |
| Browser (SDK) | `getCurrentState()` lokal | hanya perintah putar dan jeda, sekitar 2 sampai 4 |
| Connect | `GET /me/player` | 12 permintaan dalam 3 detik pertama, lalu sekitar 89, total sekitar 100 |

Karena batas angkanya tidak dipublikasikan, 12 permintaan dalam 3 detik di mode Connect belum diketahui aman atau tidak. T12 wajib mencatat jumlah permintaan nyata dan setiap 429 yang muncul selama uji di STATUS.md. Bila 429 muncul pada fase awal, polling awal Connect diubah ke 500 ms (6 permintaan dalam 3 detik); perubahan itu dicatat di 04-ARSITEKTUR.md. Selama menunggu `Retry-After`, jam tetap berjalan dengan jangkar terakhir.

### 2.16 Estimasi jam dan sinkron adaptif

Audio Spotify tidak bisa dibaca game, jadi waktu-lagu diperkirakan dari state pemutar. Rumus resminya ada di [04-ARSITEKTUR.md](04-ARSITEKTUR.md) bagian 4 dan diulang di sini sebagai rujukan:

```
tiap polling: kirim di s, terima di r, posisi p (ms)
  sampel: tengah = (s + r) / 2, selisih = p/1000 - tengah/1000
  buang sampel bila r - s > 600 ms atau melompat lebih dari 500 ms (seek atau jeda)
jangkar = median 7 selisih terakhir
toSongTime(perfMs) = perfMs/1000 + jangkar - offsetAudio - nudge/1000
```

`s` dan `r` dalam domain `performance.now()`. Di mode browser, `s` dan `r` hampir sama karena pembacaan lokal.

Sinkron adaptif (bisa dimatikan lewat `settings.spotify.adaptiveSync`): setelah setiap penilaian selain Meleset, `deltaMs` masuk jendela 16 nilai. Bila jendela berisi minimal 12 nilai dan rata-ratanya lebih dari 20 ms, pemutar di-`nudge` sebesar setengah rata-rata, dibatasi 40 ms per koreksi, lalu jendela dikosongkan.

Akibat untuk aturan main:

- `SongPlayer.syncQuality` bernilai `perkiraan`, dan toleransi otomatis Santai.
- Lagu Spotify tidak bisa dimulai dari waktu negatif. Nada pertama paling cepat di detik ke-3, dan detik awal dipakai untuk mengunci jangkar.
- Offset audio pribadi (`audioOffsetMs`) tetap berlaku, misalnya untuk headset Bluetooth.
- Ketepatan nyata mode Connect belum diukur. T12 mencatat galat rata-rata dan sebarannya dari uji di iPhone 12 dan emulator Android.

### 2.17 Persiapan ketukan untuk chart grid

Karena audio Spotify tidak dianalisis, chart lagu Spotify dibuat dari grid ketukan:

1. Layar persiapan memutar lagu lewat pemutar yang dipilih. Pemain mengetuk mengikuti ketukan, minimal 8 ketukan. Ketukan dicatat dengan `player.toSongTime(e.perfMs)`, jadi bias jam yang sama juga terbawa saat main.
2. `charts.estimateTempoFromTaps` menghitung BPM dan waktu ketukan pertama. Pemain bisa mengulang, atau mengetik BPM sendiri lalu mengetuk minimal 4 kali untuk menentukan ketukan pertama (sumber `manual`). Tidak ada kontrol geser fase terpisah di v0.1; fase selalu berasal dari ketukan pemain ([03-LAYAR-DAN-ALUR.md](03-LAYAR-DAN-ALUR.md) bagian 13).
3. Pemain memilih jumlah ketukan per birama (bawaan 4).
4. `charts.analysisFromGrid` membuat `SongAnalysis` dari BPM, ketukan pertama, birama, dan `durationMs` lagu. Hasilnya disimpan sebagai `SpotifyPrep` di store `spotifyPrep` dengan kunci `trackId`, sehingga persiapan hanya dilakukan sekali per lagu.

Batasan yang perlu disampaikan ke pemain: grid mengasumsikan tempo tetap. Lagu dengan tempo bergeser (rekaman live, rubato, perubahan tempo di tengah) akan makin meleset ke akhir lagu. Untuk lagu seperti itu, pasangkan berkas lokal (bagian 2.18).

Nilai `layanan-tempo` di `SpotifyPrep.source` disiapkan di kontrak, tetapi tidak dipakai di v0.1 (alasannya di bagian 3).

### 2.18 Memasangkan berkas lokal

Pemain yang punya berkas lagu yang sama bisa memasangkannya dengan lagu Spotify. Chart dibuat dari analisis berkas lokal miliknya; audio yang terdengar tetap dari Spotify.

1. Pemain memilih berkas lewat `platform.pickAudioFile`. Berkas dianalisis seperti lagu lokal biasa (bagian 5) dan disimpan sebagai lagu lokal.
2. Game membandingkan durasi berkas dengan `durationMs` lagu Spotify. Bila selisihnya lebih dari 2 detik, atau BPM hasil ketukan di langkah 3 berbeda lebih dari 1% dari BPM analisis, tampilkan peringatan bahwa versinya mungkin berbeda. Kriteria ini ditetapkan di [06-PIPELINE-BEATMAP.md](06-PIPELINE-BEATMAP.md) bagian 8.4, dan teks peringatannya di [03-LAYAR-DAN-ALUR.md](03-LAYAR-DAN-ALUR.md) bagian 13.
3. Rekaman yang sama bisa punya hening awal berbeda antara berkas dan versi Spotify. Pemain mengetuk minimal 8 ketukan sambil lagu Spotify diputar, lalu game menggeser grid ketukan berkas lokal supaya selisihnya dengan ketukan pemain sekecil mungkin.
4. Hasilnya disimpan sebagai `SpotifyPrep` dengan `source: 'pasangan-lokal'` dan `analysis` berisi analisis yang sudah digeser.

Audio berkas lokal tidak diputar bersamaan dengan Spotify, karena itu termasuk menumpuk audio lain (III.7).

### 2.19 Paket chart

Paket chart adalah berkas JSON `ChartPack` (`format: 'fantastic-beat-pack'`, `version: 1`) berisi `songId`, judul, artis, dan `SongAnalysis`. Paket tidak memuat audio. Fungsi `charts.exportPack` dan `charts.importPack` ada di kontrak.

- Ekspor dari Detail lagu lewat `platform.shareText`, untuk lagu lokal (`songId` `lokal:<sha1>`) dan lagu Spotify yang persiapan ketukannya sudah ada (`songId` `spotify:<trackId>`).
- Impor hanya ada di Persiapan ketukan lagu Spotify. Impor mencocokkan `songId` (`spotify:<trackId>`). Bila tidak cocok, misalnya paket dari lagu lokal teman, ISRC dari `GET /tracks/{id}` bisa dipakai sebagai petunjuk, dan pemain memilih lagunya secara manual lalu mengetuk 8 kali untuk menyamakan awal lagu. Hasil impor disimpan sebagai `SpotifyPrep` dengan `source: 'impor'`.
- Paket dimaksudkan untuk dibagikan di antara teman yang sama-sama terdaftar. Status hukum berbagi chart buatan pemain untuk lagu berhak cipta belum terverifikasi; jangan unggah paket ke tempat publik.

### 2.20 Atribusi dan branding Spotify

Sumber: [Design and Branding Guidelines](https://developer.spotify.com/personal/documentation/design) dan Developer Policy bagian II dan VI.

Wajib:

- Setiap metadata Spotify (judul lagu, artis, album, sampul, pemutaran) disertai logo Spotify. Di integrasi mitra dipakai logo penuh (ikon dan wordmark). Ikon saja hanya boleh bila ruang tidak cukup.
- Ukuran minimum: logo 70 px dan ikon 21 px di layar. Di latar gelap Fantastic Beat dipakai logo putih monokrom, karena logo hijau hanya untuk latar hitam atau putih.
- Selama lagu Spotify diputar, HUD menampilkan sampul, judul, artis, dan logo Spotify (II.5). Di potret, strip kecil di bawah bilah atas; di lanskap, di panel kanan. Tata letaknya di [../DESIGN.md](../DESIGN.md) bagian Komposisi HUD.
- Sampul tidak dipotong, tidak diberi lapisan gambar atau teks, tidak ditimpa logo, tidak dianimasikan atau diburamkan. Sudutnya dibulatkan 4 px di HP dan 8 px di layar besar; ini satu-satunya pengecualian aturan tanpa `border-radius` di [../DESIGN.md](../DESIGN.md) bagian Motif kristal heksagon. Akibatnya sampul tidak boleh dipakai sebagai tekstur 3D di panggung.
- Metadata dan sampul ditautkan kembali ke Spotify (`external_urls.spotify` atau URI `spotify:`).
- Daftar Spotify tidak ditempatkan berdampingan dengan konten layanan serupa, dan merek Spotify tidak dipasangkan dengan merek lain. Tab Spotify dan tab YouTube Music adalah tab terpisah; isinya tidak pernah dicampur dalam satu daftar.
- Teks tautan yang disebut pedoman: "OPEN SPOTIFY", "PLAY ON SPOTIFY", atau "LISTEN ON SPOTIFY", dan "GET SPOTIFY FREE" bila aplikasi belum terpasang. UI memakai padanan Indonesia "Buka Spotify" dan "Pasang Spotify". Apakah terjemahan ini diterima pedoman belum terverifikasi.
- Layar Tentang menampilkan atribusi Spotify dan penjelasan singkat data apa yang disimpan (token di perangkat, persiapan ketukan per lagu) serta cara menghapusnya. Kebijakan bagian I mewajibkan kebijakan privasi untuk pengguna.

Dilarang:

- Nama, ikon, atau logo aplikasi yang memuat atau menyerupai merek Spotify (hijau Spotify, lingkaran, gelombang).
- Font milik Spotify (Spotify Mix, Spotify Circular) dan tampilan yang membuat orang mengira ini produk Spotify.
- Memakai istilah "Wrapped" dalam bentuk apa pun.

Berkas logo diunduh dari halaman pedoman dan disimpan di `public/brand/spotify/`. Logo itu merek dagang Spotify dan tidak termasuk lisensi MIT repositori; README mencatat pengecualian ini.

Memutus sambungan: tombol Putuskan di Pengaturan > Akun dan Koneksi menghapus `fb.spotify.token.v1`, `fb.spotify.pkce.v1`, dan profil Spotify yang disimpan di memori seketika. Dialog konfirmasinya memuat kotak centang "Hapus juga persiapan ketukan ({n} lagu)", awalnya tercentang, yang menghapus semua data `spotifyPrep`, dan tautan "Cabut izin di akun Spotify" ke [spotify.com/account/apps](https://www.spotify.com/account/apps/) tempat pemain bisa mencabut izin aplikasi dari sisi Spotify. Teks dialognya ada di [03-LAYAR-DAN-ALUR.md](03-LAYAR-DAN-ALUR.md) bagian 11.

### 2.21 Membuka aplikasi Spotify

`spotify.openSpotifyApp()` dipakai untuk membangunkan perangkat Connect dan untuk tautan Buka Spotify.

- Web: buka `https://open.spotify.com/track/<id>` di tab baru. Tautan itu membuka aplikasi bila terpasang.
- Android: cek aplikasi dengan nama paket `com.spotify.music` ([content linking Android](https://developer.spotify.com/personal/documentation/android/tutorials/content-linking)). Sejak Android 11, nama paket yang dicek harus dideklarasikan di `AndroidManifest.xml` ([Capacitor App Launcher](https://capacitorjs.com/docs/apis/app-launcher)).
- iOS: cek dengan `canOpenURL` pada URI `spotify:`. Skema `spotify` harus dicantumkan di `LSApplicationQueriesSchemes` di Info.plist ([content linking iOS](https://developer.spotify.com/personal/documentation/ios/tutorials/content-linking)).
- Bila aplikasi tidak terpasang, buka tautan `https://open.spotify.com/...` di browser sistem.
- Tambahkan `utm_campaign=id.my.ngiliyun.fantasticbeat` pada tautan web, sesuai bagian Attribution di panduan content linking, dan pertahankan parameter lain yang sudah ada.

Deklarasi manifest dan Info.plist dikerjakan di T13.

### 2.22 Kode galat Spotify

`AppError` dibuat dengan salah satu kode di bawah. Teks yang tampil ke pemain untuk setiap kode, termasuk variannya, hanya ada di [03-LAYAR-DAN-ALUR.md](03-LAYAR-DAN-ALUR.md) bagian Pesan galat dan masuk `src/ui/teks.ts` dari sana. Tabel ini mencatat penyebab teknisnya.

| Kode | Penyebab |
| --- | --- |
| `spotify-belum-diatur` | Client ID kosong, atau endpoint token menjawab `invalid_client` |
| `spotify-login` | login dibatalkan, `state` tidak cocok, `invalid_grant`, atau 401 setelah refresh |
| `spotify-login` (varian) | 403 dengan pesan "the user may not be registered" |
| `spotify-premium` | event SDK `account_error`, atau 403 dari endpoint pemutar setelah scope dan daftar izin dipastikan benar |
| `spotify-tanpa-perangkat` | daftar perangkat kosong, 404 dari endpoint pemutar, atau perangkat `is_restricted` |
| `spotify-batas-permintaan` | 429 tanpa `reason` setelah 3 percobaan |
| `spotify-batas-permintaan` (varian) | 429 dengan `QUOTA_EXCEEDED` |
| `spotify-jaringan` | `fetch` gagal, batas waktu habis, 5xx, atau SDK `not_ready` |
| `spotify-lagu-tidak-tersedia` | `is_playable: false`, ada `restrictions`, 404 untuk lagu, atau SDK `playback_error` saat memuat lagu |

Event SDK `initialization_error` tidak ditampilkan sebagai galat; game beralih ke Connect (bagian 2.12). Event `authentication_error` diperlakukan seperti 401. Event `autoplay_failed` memunculkan tombol Ketuk untuk memutar, yang memanggil `activateElement()` dalam gesture pengguna.

## 3. Layanan tempo pihak ketiga yang tidak dipakai

Tujuan awalnya: memberi saran BPM untuk lagu Spotify supaya pemain tidak perlu mengetuk dari nol. Hasil riset 9 Desember 2026 menunjukkan tidak ada layanan yang memenuhi tiga syarat sekaligus: boleh dipakai untuk game, memberi fase ketukan (bukan hanya BPM), dan bisa dipanggil dari aplikasi statis tanpa server.

| Layanan | Temuan | Alasan tidak dipakai |
| --- | --- | --- |
| Deezer API | [Terms of Use Deezer for Developers](https://developers.deezer.com/termsofuse) ("Last updated: 27 October 2026") memuat "No games or businesses based on sound recordings : The Developer is not authorised to use the sound recordings that form part of the Content, in whole or in part to create games or other applications that constitute or support a separate business." dan "shall not combine any Content with visual or audiovisual images." Akses diberikan secara selektif setelah aplikasi ditinjau. Sampel `GET /chart/0/tracks` pada 9 Desember 2026: 85 dari 100 lagu ber-`bpm` 0, dan semua lagu rilisan 2023 sampai 2026 di sampel ber-`bpm` 0. | ketentuannya menutup penggunaan untuk game, dan datanya kosong untuk lagu baru |
| ReccoBeats | API gratis, menerima ID Spotify, dan mengembalikan `tempo`. [Terms of Service](https://reccobeats.com/docs/documentation/terms-of-service) ("Last Updated: May 25, 2026") menyebut metadata lagu "is aggregated from Spotify data" dan meminta pengguna memastikan kepatuhan terhadap ketentuan pihak ketiga. Endpoint unggah audio dibatasi 5 MB dan 30 detik. | asal datanya Spotify, sehingga memakainya sama saja bersandar pada analisis konten Spotify (III.13); hanya BPM tanpa fase |
| SoundStat | Mengembalikan `tempo`, `key`, dan ringkasan `beats` (jumlah dan keteraturan, bukan posisi) untuk ID lagu Spotify ([OpenAPI SoundStat](https://soundstat.info/api/v1/openapi.json)). Ketentuannya menyebut layanan berbayar ("The use of the API is provided on a paid basis according to established rates", [terms](https://soundstat.info/terms.html)); harga di [soundstat.info](https://soundstat.info/) mulai USD 0,01 per lagu. Kunci API dikirim di header `x-api-key`. | berbayar, kunci API akan terbuka di aplikasi statis, dan tidak ada posisi ketukan; dari mana layanan ini mendapat audionya tidak dijelaskan (belum terverifikasi) |
| GetSongBPM | Menurut potongan halaman [API GetSongBPM](https://getsongbpm.com/api) di hasil pencarian: gratis dengan backlink wajib ("a link back to GetSongBPM.com is REQUIRED ... or we will suspend your account without notice"), kunci API wajib, 3.000 permintaan per jam. Halaman itu sendiri menolak akses otomatis (403), jadi kutipan ini belum terverifikasi langsung. | pencarian lewat judul dan artis, hanya BPM tanpa fase, dan kunci API akan terbuka di aplikasi statis |
| AcousticBrainz | Data berlisensi CC0 dan punya `beats_position`. Halaman utama [AcousticBrainz](https://acousticbrainz.org/) menyatakan "In 2022, the decision was made to stop collecting data"; statistik terakhir diperbarui 6 Juli 2022. Pencarian butuh MBID lewat MusicBrainz (ISRC ke MBID), batas sekitar 10 permintaan per 10 detik per IP ([dokumentasi API](https://acousticbrainz.readthedocs.io/api.html)). | lagu setelah 2022 tidak ada, dan posisi ketukannya berasal dari berkas pengirim lain yang hening awalnya bisa berbeda dari versi Spotify |

Layanan lain yang sempat diperiksa: Cyanite (harga berlangganan, analisis Spotify di balik izin fitur sejak 18 Maret 2025 menurut [changelog Cyanite](https://api-docs.cyanite.ai/blog/2025/03/18/2025-03-18-changelog-)), Songstats (akses API lewat permintaan email dan perjanjian, menurut [llms.txt Songstats](https://data.songstats.com/llms.txt)), dan Tunebat (tidak ditemukan API resmi). Ketiganya tidak cocok untuk proyek pribadi tanpa server.

Bahkan bila BPM tersedia, pemain tetap perlu mengetuk untuk menentukan fase ketukan pertama. Saran BPM hanya menghemat sedikit langkah, jadi ketukan pemain tetap menjadi satu-satunya sumber grid di v0.1.

## 4. Rencana YouTube Music (v0.2)

Di v0.1, tab YouTube Music hanya menampilkan label "Segera hadir". Rencana v0.2 memakai YouTube IFrame Player API untuk memutar video (sekaligus memenuhi keinginan pemilik akan video kecil di layar) dan YouTube Data API untuk pustaka. Riset ini tidak menemukan API publik khusus YouTube Music; apakah API seperti itu ada belum terverifikasi.

### 4.1 Aturan pemutar

Dari [Required Minimum Functionality](https://developers.google.com/youtube/terms/required-minimum-functionality) ("Last updated 2026-12-03 UTC"):

- Ukuran: "Embedded players must have a viewport that is at least 200px by 200px." Untuk 16:9, Google menyarankan minimal 480 x 270 piksel.
- Lapisan: "You must not display overlays, frames, or other visual elements in front of any part of a YouTube embedded player, including player controls." Jalur nada, HUD, efek kilat, dan menu jeda tidak boleh menimpa pemutar sedikit pun.
- Putar otomatis: "an API Client must not initiate an automatic playback until the player is visible and more than half of the player is visible on the page or screen."
- Identitas klien: pemutar tersemat harus mengirim identitas lewat header HTTP Referer. Di WebView, Referer harus diatur memakai app ID dari toko aplikasi. Untuk aplikasi yang dipasang lewat jalur lain (APK langsung, Xcode), aturan pastinya belum terverifikasi.

Dari [Developer Policies](https://developers.google.com/youtube/terms/developer-policies) ("Last updated 2026-11-06 UTC"):

- Tidak memisahkan audio: dilarang "separate, isolate, or modify the audio or video components of any YouTube audiovisual content". Audio video tidak dirutekan ke Web Audio dan tidak dianalisis.
- Tidak memutar di latar: dilarang "create, include, or promote features that play content, including audio or video components, from a background player, meaning a player that is not displayed in the page, tab, or screen that the user is viewing". Saat aplikasi ke latar belakang, game dan video sama-sama dijeda.
- Tidak mengunduh: dilarang "download, import, backup, cache, or store copies of YouTube audiovisual content", termasuk untuk diputar offline.
- Insentif: "API Clients must not offer or provide incentives, rewards, or other compensation to users for engaging with YouTube Applications (directly or indirectly) by performing actions like viewing content". Apakah skor game yang diperoleh sambil video diputar termasuk insentif menonton belum terverifikasi. Risiko ini harus diputuskan pemilik sebelum v0.2 dikerjakan.
- Game: keempat dokumen kebijakan YouTube yang dibaca (Terms of Service, Developer Policies, panduannya, dan Required Minimum Functionality) tidak menyebut game secara khusus.

Dari [IFrame Player API](https://developers.google.com/youtube/iframe_api_reference) ("Last updated 2026-12-03 UTC"): `getCurrentTime()` "Returns the elapsed time in seconds since the video started playing." Presisi dan frekuensi pembaruannya tidak didokumentasikan (belum terverifikasi), jadi jam YouTube juga diperlakukan sebagai `perkiraan` dengan estimator dan sinkron adaptif yang sama seperti Spotify. Parameter `playsinline: 1` diperlukan supaya video tidak membuka layar penuh di iPhone.

Akibat untuk tata letak: di lanskap, pemutar menempati panel sendiri di samping jalur nada; di potret, pemutar berada di atas jalur dengan lebar penuh dan tinggi minimal 200 px. Area pemutar tidak boleh tertutup elemen apa pun, termasuk animasi transisi.

### 4.2 Pustaka dari YouTube Data API

- Playlist milik pemain: `playlists.list` dengan `mine=true`, "to return only playlists owned by the authenticated user". Butuh salah satu scope OAuth, misalnya `https://www.googleapis.com/auth/youtube.readonly`. `maxResults` 0 sampai 50 ([playlists.list](https://developers.google.com/youtube/v3/docs/playlists/list)).
- Video yang disukai: `videos.list` dengan `myRating=like` "Returns videos rated `like` or `dislike` by the authenticated user" dan butuh otorisasi OAuth 2.0. `maxResults` 1 sampai 50 ([videos.list](https://developers.google.com/youtube/v3/docs/videos/list)).
- Isi playlist: `playlistItems.list`.
- Playlist "Liked Music" khusus YouTube Music: apakah bisa dibaca lewat Data API, misalnya dengan ID `LM`, belum terverifikasi. Hasil pencarian hanya menunjukkan kode galat umum `playlistNotFound`.
- Biaya kuota per metode dan syarat verifikasi aplikasi OAuth Google untuk scope YouTube belum terverifikasi dan perlu diriset sebelum v0.2.

## 5. Lagu lokal

### 5.1 Alur impor

1. Pemain memilih Tambah lagu di tab Lokal. `platform.pickAudioFile()` membuka `<input type="file" accept="audio/*">` di web, Android, dan iOS.
2. Berkas dibaca sebagai `ArrayBuffer`. ID lagu adalah SHA-1 isi berkas (`lokal:<sha1>`), sehingga berkas yang sama tidak tersimpan dua kali.
3. `audio.decode` mendekode berkas. Bila gagal, tampilkan `audio-format`.
4. `analysis.analyze` berjalan di Web Worker dengan progres per tahap. Detail analisis ada di [06-PIPELINE-BEATMAP.md](06-PIPELINE-BEATMAP.md).
5. Simpan `LocalSongRecord` di store `localSongs`, blob asli di `localSongAudio`, dan hasil analisis di `analyses`. Judul awal diambil dari nama berkas tanpa ekstensi.
6. Permainan berikutnya memakai analisis tersimpan tanpa menganalisis ulang.

Audio lokal tidak pernah diunggah ke mana pun. Ekspor cadangan (`storage.exportAll`) dan paket chart tidak memuat audio.

### 5.2 Penyimpanan

Data disimpan di IndexedDB `fantastic-beat` (skema di [04-ARSITEKTUR.md](04-ARSITEKTUR.md) bagian 7). Blob audio dipisah dari daftar lagu supaya daftar tetap ringan. Bila penyimpanan penuh, tampilkan `penyimpanan-penuh` dan tawarkan menghapus lagu lokal lama di tab Lokal. Kuota penyimpanan browser dan perilaku penghapusan otomatis per platform belum diriset (belum terverifikasi); T11 mencatat perilaku yang teramati di STATUS.md.

### 5.3 Format

Format yang aman di semua target (Chrome dan Safari desktop, Safari iOS, WKWebView, Chrome Android, Android WebView): MP3, M4A/AAC, dan WAV. Format lain seperti OGG Vorbis, Opus, dan FLAC bergantung pada platform; rinciannya ada di bagian platform [RISET.md](RISET.md). Game tidak menolak format lain di awal, tetapi menampilkan pesan bila dekode gagal.

### 5.4 Kode galat lagu lokal

Lagu lokal memakai kode `audio-format`, `analisis-gagal`, `penyimpanan-penuh`, dan `audio-terkunci`. Teks untuk pemain ada di [03-LAYAR-DAN-ALUR.md](03-LAYAR-DAN-ALUR.md) bagian Pesan galat.
