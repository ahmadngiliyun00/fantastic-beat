# Panduan instal dan rilis

Dokumen ini untuk dua jenis pembaca. Teman yang hanya ingin main cukup membaca bagian 1 sampai 5. Pemilik proyek dan siapa pun yang membangun dari kode sumber membaca bagian 6 sampai 8.

Status: ditulis pada 2026-12-09 (T02), sebelum kode ada. Langkah yang sudah dicoba di Mac pengembangan ditandai "teruji di mesin ini". Sisanya diuji ulang langkah demi langkah di T17, lalu dokumen ini diperbarui. Bila sebuah langkah gagal, catat di [STATUS.md](STATUS.md) bagian "Kurang".

## 1. Pilih cara memasang

| Perangkat | Cara | Yang kamu butuhkan | Catatan |
| --- | --- | --- | --- |
| Browser desktop atau HP | Buka versi web | Browser modern | Tanpa instalasi; bisa dipasang ke layar utama |
| HP Android 8.0 ke atas | Pasang APK dari GitHub Release | Izin "Instal aplikasi tidak dikenal" | Lihat catatan verifikasi developer Android di bagian 3.1 |
| iPhone dengan iOS 16 ke atas | Xcode dan Apple ID gratis | Mac dengan Xcode 27 ke atas, kabel | Aplikasi berhenti terbuka setelah 7 hari dan harus dipasang ulang |
| iPhone tanpa Xcode | IPA tanpa tanda tangan lewat Sideloadly atau AltStore | Komputer, Apple ID | Batas 7 hari tetap berlaku |

Rilis ada di [github.com/ahmadngiliyun00/fantastic-beat/releases](https://github.com/ahmadngiliyun00/fantastic-beat/releases).

## 2. Versi web

### 2.1 Membuka di browser

Alamat versi web mengikuti pola bawaan GitHub Pages untuk situs proyek, `https://<pemilik>.github.io/<repositori>` ([GitHub Docs: About GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/about-github-pages)):

```text
https://ahmadngiliyun00.github.io/fantastic-beat/
```

Ketuk layar judul sekali agar audio terbuka. Browser HP tidak mengizinkan suara sebelum ada sentuhan pertama.

### 2.2 Tambahkan ke Layar Utama di iPhone

Langkah ini mengikuti Panduan Pengguna iPhone, halaman "Turn a website into an app in Safari on iPhone" ([support.apple.com](https://support.apple.com/en-us/guide/iphone/iphea86e5236/ios)):

1. Buka alamat di atas dengan Safari.
2. Ketuk tombol menu, lalu Bagikan (Share). Pada tata letak tab Bawah atau Atas, tombolnya langsung terlihat.
3. Gulir daftar pilihan, ketuk Tambahkan ke Layar Utama (Add to Home Screen). Bila tidak ada, gulir ke paling bawah, ketuk Edit Tindakan (Edit Actions), lalu tambahkan.
4. Nyalakan Buka sebagai App Web (Open as Web App), lalu ketuk Tambah (Add).

Label berbahasa Indonesia di atas adalah terjemahan bebas; label persis di iOS berbahasa Indonesia belum terverifikasi.

Dibuka dari ikon layar utama, game tampil tanpa bilah Safari. Web memakai service worker dari vite-plugin-pwa agar lagu bawaan dan lagu lokal tetap bisa dimainkan tanpa jaringan setelah pembukaan pertama. Perilaku ini diuji di T16.

### 2.3 Menerbitkan versi web (pemilik repo)

Situs dibangun dan diterbitkan oleh workflow GitHub Actions (dibuat di T17). Pengaturan sekali di GitHub, sesuai [GitHub Docs: Configuring a publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site):

1. Buka repositori, lalu Settings, lalu Pages.
2. Di "Build and deployment", pada "Source", pilih GitHub Actions.

Karena situs berada di subfolder `/fantastic-beat/`, build web untuk Pages memakai `npm run build:pages` (base `/fantastic-beat/`). Build untuk Capacitor memakai `npm run build` (base `/`).

## 3. Memasang APK di Android

APK Fantastic Beat butuh Android 8.0 (API 26) atau lebih baru, karena itu batas minimum Capacitor 9 (`minSdkVersion = 26` di template Android Capacitor CLI 9.1.1, teruji di mesin ini; [Capacitor: Updating to 9.0](https://capacitorjs.com/docs/updating/9-0)).

### 3.1 Catatan verifikasi developer Android di Indonesia

Google mulai menerapkan verifikasi developer di Brasil, Indonesia, Singapura, dan Thailand pada 30 September 2026, untuk perangkat Android bersertifikat dengan Android 8 ke atas, lalu meluas ke seluruh dunia pada 2027 ([developer.android.com/developer-verification](https://developer.android.com/developer-verification)). Sumber resmi tidak sepenuhnya seragam soal cakupannya:

- Halaman utama dan FAQ menyebut perlindungan berlaku untuk pemasangan dari toko yang ikut serta, dan aplikasi yang belum terdaftar "cannot be installed from participating stores" ([FAQ](https://developer.android.com/developer-verification/guides/faq)).
- Halaman akun distribusi terbatas menyebut nama paket yang belum terdaftar per 30 September "will no longer be installable on certified Android devices in those regions" ([Limited distribution](https://developer.android.com/developer-verification/guides/limited-distribution)).
- FAQ menyatakan pemasangan lewat ADB tetap bisa tanpa verifikasi, dan blog Android Developers (30 Maret 2026) menyebut aplikasi tak terdaftar masih bisa dipasang lewat ADB atau "advanced flow" ([blog](https://android-developers.googleblog.com/2026/03/android-developer-verification-rolling-out-to-all-developers.html)).

Langkah aman untuk proyek ini:

1. Pemilik proyek mendaftarkan nama paket `id.my.ngiliyun.fantasticbeat` lewat akun distribusi terbatas di Android Developer Console. Akun ini gratis, tanpa KTP, bisa membagikan aplikasi ke paling banyak 50 perangkat yang disetujui pemiliknya, dan butuh akun Google dengan verifikasi 2 langkah serta profil pembayaran Google ([Limited distribution](https://developer.android.com/developer-verification/guides/limited-distribution)). Blog Maret 2026 menyebut 20 perangkat; halaman panduan yang lebih baru menyebut 50.
2. Bila pemasangan biasa ditolak, pasang lewat ADB dari komputer (bagian 3.4).
3. Advanced flow ada di pengaturan Android: nyalakan mode developer, mulai ulang, tunggu satu hari, verifikasi biometrik atau PIN, lalu izin berlaku 7 hari atau tanpa batas ([blog 19 Maret 2026](https://android-developers.googleblog.com/2026/03/android-developer-verification.html)). Pakai ini hanya bila dua cara di atas tidak bisa.

Perilaku pasti untuk APK yang diunduh langsung dari GitHub di HP Indonesia belum diuji. Hasil uji di T17 dicatat di sini.

### 3.2 Memasang dari HP

1. Buka halaman rilis di HP, unduh `FantasticBeat-v0.1.0.apk`.
2. Ketuk berkas yang selesai diunduh (dari notifikasi atau aplikasi Files).
3. Android akan meminta izin. Di Android 8.0 ke atas, izin diberikan per aplikasi sumber lewat layar sistem "Install unknown apps" (Instal aplikasi tidak dikenal): aktifkan untuk browser atau pengelola berkas yang kamu pakai ([Android Developers: User opt-in for installing unknown apps](https://developer.android.com/distribute/marketing-tools/alternative-distribution#unknown-sources)). Letak menunya berbeda antarmerek HP; biasanya ada tombol Setelan langsung di dialog pemasangan.
4. Kembali, lalu ketuk Instal.
5. Setelah selesai, kamu boleh mematikan lagi izin tadi untuk aplikasi sumber itu.

Android 7.1.1 ke bawah memakai sakelar global "Unknown sources", tetapi Fantastic Beat tidak mendukung versi itu.

### 3.3 Memeriksa checksum (opsional)

Setiap rilis membawa `SHA256SUMS.txt`. Di komputer:

```bash
# macOS atau Linux, di folder tempat semua aset rilis diunduh
shasum -a 256 -c SHA256SUMS.txt --ignore-missing

# Windows (PowerShell)
Get-FileHash .\FantasticBeat-v0.1.0.apk -Algorithm SHA256
```

Nilai yang keluar harus sama dengan baris berkas itu di `SHA256SUMS.txt`.

### 3.4 Memasang lewat ADB dari komputer

1. Di HP, buka Settings > About phone, ketuk Build number tujuh kali sampai Developer options muncul, lalu nyalakan USB debugging di Settings > Developer options ([Android Developers: Build your app from the command line](https://developer.android.com/build/building-cmdline)).
2. Sambungkan kabel USB dan setujui sidik jari komputer di HP.
3. Jalankan:

```bash
adb devices
adb install -r FantasticBeat-v0.1.0.apk
```

`adb` ada di `~/Library/Android/sdk/platform-tools/` pada Mac yang memasang Android Studio.

### 3.5 Memperbarui

Pasang APK versi baru di atas versi lama. Data permainan (rekor, simpanan, lagu lokal) tetap ada selama APK baru ditandatangani dengan kunci rilis yang sama. APK debug dan APK rilis memakai kunci berbeda, sehingga berpindah di antara keduanya mengharuskan aplikasi lama dicopot dan datanya hilang. Ekspor cadangan dari Pengaturan > Data sebelum mencopot. Aturan kunci yang sama ini adalah perilaku umum Android; kutipan dari dokumen resmi belum dimasukkan ke riset proyek.

## 4. Memasang di iPhone lewat Xcode dengan Apple ID gratis

Cara ini membangun aplikasi langsung dari kode sumber ke iPhone. Lakukan dulu bagian 7.1 dan 7.2 (prasyarat dan `npm install`).

### 4.1 Batas akun gratis

Tanpa keanggotaan Apple Developer Program berbayar, Xcode memakai "Personal Team". Batasnya menurut [Apple Developer: Compare memberships](https://developer.apple.com/support/compare-memberships/):

| Batas | Nilai |
| --- | --- |
| Masa berlaku profil pemasangan | 7 hari sejak dibuat; setelah itu aplikasi harus dibangun dan dipasang ulang |
| App ID terdaftar | paling banyak 10, masing-masing kedaluwarsa setelah 7 hari |
| Perangkat terdaftar | paling banyak 3, masing-masing kedaluwarsa setelah 7 hari |
| Aplikasi terpasang | paling banyak 3 per perangkat |

Artinya satu Apple ID gratis cukup untuk iPhone Ahmad dan dua perangkat lain. Teman dengan Mac sendiri sebaiknya memakai Apple ID miliknya.

### 4.2 Menyiapkan iPhone

1. Pastikan iPhone memakai iOS 16.0 atau lebih baru, batas minimum Capacitor 9 ([Capacitor: Updating to 9.0](https://capacitorjs.com/docs/updating/9-0)). iPhone 12 termasuk perangkat yang mendapat iOS 27 menurut [MacRumors, 14 September 2026](https://www.macrumors.com/2026/09/14/ios-27-compatible-iphones/).
2. Sambungkan iPhone ke Mac dengan kabel, buka kuncinya, dan ketuk Percayai (Trust) bila diminta.
3. Nyalakan Developer Mode. Menurut [Apple: Enabling Developer Mode on a device](https://developer.apple.com/documentation/xcode/enabling-developer-mode-on-a-device), sakelar ini baru muncul setelah iPhone dipasangkan dengan Mac:
   - Buka `Settings > Privacy & Security`, nyalakan Developer Mode di bagian Security.
   - Ketuk Restart pada peringatan.
   - Setelah menyala lagi, geser ke atas, ketuk Enable, lalu masukkan kode sandi.

### 4.3 Membuka proyek dan mengatur Signing

1. Di folder repo, jalankan:

   ```bash
   npm run cap:sync     # build web lalu salin ke proyek native
   npm run ios:open     # membuka ios/App/App.xcodeproj di Xcode
   ```

   Template iOS Capacitor 9 memakai Swift Package Manager, jadi yang dibuka adalah `App.xcodeproj`, bukan `.xcworkspace` (teruji di mesin ini dengan Capacitor CLI 9.1.1 dan Xcode 27.2).

2. Tambahkan Apple ID di Xcode: menu Xcode > Settings > Accounts, tombol tambah, pilih Apple Account, lalu masuk.
3. Di navigator kiri, klik proyek App, pilih target App, buka tab `Signing & Capabilities`.
4. Centang Automatically manage signing. Pada Team, pilih nama kamu dengan keterangan Personal Team.
5. Pastikan Bundle Identifier berisi `id.my.ngiliyun.fantasticbeat`.
6. Bila Xcode menolak karena bundle identifier sudah dipakai tim lain (misalnya teman yang membangun dengan Apple ID-nya sendiri setelah Ahmad), ganti dengan akhiran pribadi seperti `id.my.ngiliyun.fantasticbeat.namakamu`. Perilaku penolakan ini belum diuji; skema URL `fantasticbeat://` untuk login Spotify tidak ikut berubah.

### 4.4 Menjalankan di iPhone

1. Di bilah atas Xcode, pilih iPhone kamu sebagai tujuan jalankan (run destination).
2. Tekan tombol Run (Cmd+R). Build pertama lebih lama karena Swift Package Manager membangun Capacitor dari `node_modules/@capacitor/ios`.
3. Bila iPhone menolak membuka aplikasi dengan pesan developer belum dipercaya, buka `Settings > General > VPN & Device Management`, pilih entri developer atas nama Apple ID kamu, lalu ketuk Trust. Pola langkah ini berasal dari artikel Apple untuk aplikasi enterprise ([support.apple.com/118254](https://support.apple.com/118254)); nama bagian yang tampil untuk Personal Team belum terverifikasi dari dokumen Apple.
4. Setelah 7 hari, aplikasi tidak bisa dibuka lagi. Sambungkan iPhone dan tekan Run sekali lagi.

## 5. IPA tanpa tanda tangan lewat Sideloadly atau AltStore

Rilis menyertakan `FantasticBeat-v0.1.0-unsigned.ipa` untuk iPhone tanpa akses ke Xcode. IPA ini sengaja tidak ditandatangani. Alat pemasang menandatanganinya ulang dengan Apple ID kamu, sehingga batas akun gratis di bagian 4.1 tetap berlaku.

Cara membuat IPA ini teruji di mesin ini: `xcodebuild` dengan `CODE_SIGNING_ALLOWED=NO` untuk `iphoneos` berhasil, `codesign` melaporkan "code object is not signed at all", dan `Info.plist` berisi bundle id `id.my.ngiliyun.fantasticbeat` serta `MinimumOSVersion` 16.0. Perintahnya ada di bagian 7.6.

| Alat | Yang dinyatakan sumber resminya | Sumber |
| --- | --- | --- |
| Sideloadly | Mendukung iOS 7 sampai iOS 27 ke atas, bisa dengan Apple ID gratis, aplikasi berlaku 7 hari, ada penandatanganan ulang otomatis di latar; tersedia untuk macOS dan Windows | [sideloadly.io](https://sideloadly.io/) |
| AltStore Classic | Memasang berkas .ipa apa pun, aplikasi kedaluwarsa setelah 7 hari, paling banyak 3 aplikasi aktif, paling banyak 10 App ID; iOS 16 ke atas butuh Developer Mode | [faq.altstore.io](https://faq.altstore.io/llms-full.txt) |

Halaman resmi Sideloadly tidak menyebut apakah IPA tanpa tanda tangan diterima; panduan pihak ketiga menyatakan bisa. Ini belum terverifikasi dan akan dicoba di T18.

Langkah umum dengan Sideloadly:

1. Pasang Sideloadly di komputer, sambungkan iPhone dengan kabel.
2. Seret berkas IPA ke jendela Sideloadly, isi Apple ID, lalu mulai.
3. Nyalakan Developer Mode (bagian 4.2) dan percayai developer di iPhone bila diminta (bagian 4.4 langkah 3).

Alat pihak ketiga meminta kata sandi Apple ID. FAQ AltStore menyarankan membuat Apple ID terpisah khusus untuk sideload bila ada masalah; cara ini juga mengurangi risiko akun utama.

## 6. Pengaturan Spotify Developer

Rincian alur login, pemutar, dan sinkron ada di [05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md). Bagian ini hanya langkah di dasbor.

### 6.1 Risiko yang perlu kamu tahu

Pemilik proyek memutuskan (2026-12-09) memakai integrasi Spotify penuh untuk pemakaian pribadi. Keputusan itu diambil setelah ia diberi tahu bahwa [Kebijakan Developer Spotify](https://developer.spotify.com/policy) (berlaku 7 Januari 2027) melarang membuat game (III.2), menyinkronkan rekaman suara dengan media visual (III.6), mencampur Konten Spotify dengan audio lain (III.7), dan menganalisis Konten Spotify (III.13). Mode Spotify di Fantastic Beat berada dalam cakupan III.2 dan III.6. Alternatif yang patuh, Mode Musik Luar (game tanpa API Spotify; pemain memutar lagu di aplikasi musik apa pun lalu mengetuk untuk sinkron), ditawarkan tetapi tidak dipilih untuk v0.1 dan dicatat di [07-ROADMAP-DAN-RISIKO.md](07-ROADMAP-DAN-RISIKO.md).

Akibat praktisnya: Spotify bisa menonaktifkan Client ID aplikasi kapan saja. Bila itu terjadi, tab Spotify berhenti bekerja, sedangkan lagu bawaan dan lagu lokal tidak terpengaruh. Untuk membatasi pelanggaran lain, game tidak pernah mengunduh, merekam, atau menganalisis audio Spotify, dan efek suara game mati selama lagu Spotify diputar. Integrasi ini tidak diiklankan sebagai fitur publik.

### 6.2 Membuat aplikasi di dasbor

1. Masuk ke [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) dengan akun Premium pemilik proyek. Aplikasi baru mulai di tier Personal, yang mensyaratkan pemilik aplikasi berlangganan Premium ([Spotify: Access tiers](https://developer.spotify.com/personal/documentation/web-api/concepts/access-tiers)). Apakah paket Premium Student dihitung sama dengan Premium biasa belum terverifikasi dari dokumen Spotify.
2. Klik Create app. Isi nama `Fantastic Beat` dan deskripsi singkat, sama dengan [05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md) bagian 2.6.
3. Isi Redirect URI berikut. Spotify mewajibkan HTTPS, kecuali alamat loopback dengan IP eksplisit dan port; `localhost` ditolak; aplikasi mobile boleh memakai skema khusus ([Spotify: Redirect URIs](https://developer.spotify.com/personal/documentation/web-api/concepts/redirect_uri)).

   ```text
   https://ahmadngiliyun00.github.io/fantastic-beat/
   http://127.0.0.1:5173/
   fantasticbeat://spotify-callback
   ```

   URI di dasbor harus sama persis dengan yang dikirim aplikasi, termasuk garis miring di akhir.

4. Bila dasbor menanyakan API yang dipakai, pilih Web API dan Web Playback SDK.
5. Setujui ketentuan, lalu simpan. Salin Client ID. Client secret tidak dipakai karena login memakai PKCE.

### 6.3 Menambahkan teman

Tier Personal melayani pemilik aplikasi ditambah paling banyak lima pengguna Spotify lain yang didaftarkan di User Management ([Spotify: Access tiers](https://developer.spotify.com/personal/documentation/web-api/concepts/access-tiers)). Buka aplikasi di dasbor, lalu Settings, lalu User Management, dan isi nama serta email akun Spotify teman. Untuk memutar lagu lewat Web Playback SDK atau Spotify Connect, akun yang memutar tetap harus Premium.

### 6.4 Memasukkan Client ID

Ada dua cara:

- Saat build: isi `VITE_SPOTIFY_CLIENT_ID` di berkas `.env.local` (tidak di-commit) atau di variabel repositori GitHub Actions untuk build Pages.
- Saat main: Pengaturan > Akun dan Koneksi, isi kolom Client ID.

Client ID bukan rahasia, tetapi tetap tidak ditulis langsung di kode agar orang yang membangun ulang memakai aplikasinya sendiri.

## 7. Membangun dari kode sumber

### 7.1 Prasyarat

| Alat | Versi | Sumber atau bukti |
| --- | --- | --- |
| macOS | wajib untuk iOS | [Capacitor: Environment setup](https://capacitorjs.com/docs/getting-started/environment-setup) |
| Node.js | 24 atau lebih baru (npm 11 ikut Node 24) | `engines` Capacitor CLI 9.1.1 adalah `>=24.0.0`, teruji di mesin ini dengan Node 24.22.3 |
| Xcode dan Command Line Tools | Xcode 27.0 atau lebih baru | Capacitor 9; mesin ini memakai Xcode 27.2 |
| Simulator iOS | runtime iOS 16.0 ke atas | mesin ini punya iOS 26.5 |
| Android Studio | 2026.1.4 atau lebih baru menurut Capacitor 9 | mesin ini punya 2026.1.2; build APK lewat terminal tetap lulus, tetapi perbarui sebelum membuka proyek di IDE |
| Android SDK | platform API 37 (compileSdk) dan build-tools 37 | template Capacitor 9.1.1; mesin ini punya platform 35 sampai 37 |
| JDK | 21 (JetBrains Runtime bawaan Android Studio) | Capacitor 9 menulis `JavaVersion.VERSION_21`; AGP 9.4 minimum JDK 17 ([AGP 9.4.0](https://developer.android.com/build/releases/agp-9-4-0-release-notes)) |
| Emulator Android | AVD `Pixel_10_Pro` | ada di mesin ini |

Tentang JDK: Mac ini punya dua JDK, OpenJDK 27 dari Homebrew (bawaan `java_home`) dan JetBrains Runtime 21.0.10 di Android Studio. Gradle di terminal memakai `JAVA_HOME` ([Android Developers: Java versions](https://developer.android.com/build/jdks)), jadi arahkan ke JDK 21 Android Studio agar terminal dan IDE sama:

```bash
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
export ANDROID_HOME="$HOME/Library/Android/sdk"
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
```

### 7.2 Mengambil kode dan memasang dependensi

```bash
git clone https://github.com/ahmadngiliyun00/fantastic-beat.git
cd fantastic-beat
npm install
```

### 7.3 Perintah npm

Daftar ini sama dengan [04-ARSITEKTUR.md](04-ARSITEKTUR.md) bagian 12.

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | server pengembangan di `http://127.0.0.1:5173` (Spotify menolak `localhost`) |
| `npm run build` | build web ke `dist/` dengan base `/`, untuk Capacitor |
| `npm run build:pages` | build web ke `dist/` dengan base `/fantastic-beat/` (`vite build --base /fantastic-beat/`), untuk GitHub Pages dan zip web rilis |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest sekali jalan |
| `npm run format` | Prettier |
| `npm run cap:sync` | build lalu `cap sync` |
| `npm run android:apk` | build APK (`scripts/build-android.sh`) |
| `npm run ios:sim` | build dan jalankan di simulator iOS |
| `npm run ios:open` | buka proyek di Xcode |

Pemeriksaan sebelum commit ada di [CLAUDE.md](../CLAUDE.md).

### 7.4 Build APK Android

Cara singkat:

```bash
npm run android:apk
```

Skrip itu dibuat di T13. Isinya setara dengan langkah manual berikut:

```bash
npm run build
npx cap sync android
cd android
./gradlew assembleDebug      # APK debug, ditandatangani kunci debug SDK
./gradlew assembleRelease    # APK rilis, butuh keystore (bagian 8.2)
```

APK debug keluar di `android/app/build/outputs/apk/debug/app-debug.apk` dan sudah ditandatangani kunci debug sehingga bisa langsung dipasang ([Android Developers: Build your app from the command line](https://developer.android.com/build/building-cmdline)). Memasang ke emulator:

```bash
emulator -avd Pixel_10_Pro &
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

Catatan Capacitor 9: `npx cap add android` menjalankan sinkronisasi Gradle sekali (pertama kali sekitar 2,5 menit di mesin ini karena mengunduh Gradle 9.8.2). Opsi live reload `-l`, `--host`, dan `--port` pada `cap run` diganti satu opsi `--url`, misalnya `npx cap run android --url http://192.168.1.10:5173` ([Capacitor: Updating to 9.0](https://capacitorjs.com/docs/updating/9-0)).

Teruji di mesin ini dengan halaman uji (bukan game lengkap), Capacitor 9.1.1, `JAVA_HOME` ke JetBrains Runtime 21.0.10: `./gradlew assembleDebug` selesai dalam sekitar 1 menit, menghasilkan APK 4,6 MB dengan paket `id.my.ngiliyun.fantasticbeat`, `minSdkVersion` 26, `targetSdkVersion` 37, ditandatangani sertifikat "Android Debug". Gradle memberi peringatan fitur usang yang akan tidak kompatibel dengan Gradle 10; build tetap lulus. Pemasangan ke emulator belum dicoba.

### 7.5 Build iOS untuk simulator

```bash
npm run ios:sim
```

Perintah manual yang teruji di mesin ini (Xcode 27.2, proyek SPM):

```bash
npm run build
npx cap sync ios
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug \
  -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' \
  -derivedDataPath ios/DerivedData build
```

Hasilnya `ios/DerivedData/Build/Products/Debug-iphonesimulator/App.app`. Memasangnya ke simulator yang sedang menyala:

```bash
xcrun simctl install booted ios/DerivedData/Build/Products/Debug-iphonesimulator/App.app
xcrun simctl launch booted id.my.ngiliyun.fantasticbeat
```

### 7.6 Build iOS untuk perangkat

Untuk iPhone sendiri, pakai Xcode (bagian 4). Untuk IPA rilis tanpa tanda tangan, perintah berikut teruji di mesin ini:

```bash
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Release \
  -sdk iphoneos -destination 'generic/platform=iOS' \
  -derivedDataPath build/ios CODE_SIGNING_ALLOWED=NO build

rm -rf build/ipa && mkdir -p build/ipa/Payload
cp -R build/ios/Build/Products/Release-iphoneos/App.app build/ipa/Payload/
(cd build/ipa && zip -qry ../FantasticBeat-v0.1.0-unsigned.ipa Payload)
codesign -dv build/ipa/Payload/App.app    # harus: code object is not signed at all
```

## 8. Proses rilis

Bagian ini untuk pemilik proyek (T18). Push dan rilis di GitHub hanya dilakukan setelah Ahmad memintanya.

### 8.1 Menaikkan versi

Versi mengikuti pola `MAYOR.MINOR.PATCH`. Rilis pertama `0.1.0` "Pratinjau Pertama". Ubah semua tempat ini dalam satu commit:

| Tempat | Kolom | Contoh v0.1.0 |
| --- | --- | --- |
| `package.json` | `version` | `0.1.0` |
| `android/app/build.gradle` | `versionName` dan `versionCode` | `"0.1.0"` dan `1`; `versionCode` naik satu setiap rilis |
| Proyek Xcode, target App | `MARKETING_VERSION` dan `CURRENT_PROJECT_VERSION` | `0.1.0` dan `1` |
| `CHANGELOG.md` | judul versi dan tanggal | `## 0.1.0 - 2026-12-xx` |

Template Capacitor 9 mengisi `CFBundleShortVersionString` dan `CFBundleVersion` di `Info.plist` dari dua build setting Xcode tersebut, jadi `Info.plist` tidak perlu diubah manual (diperiksa dari template Capacitor CLI 9.1.1).

### 8.2 Membuat keystore di luar repo

Keystore dibuat sekali dan dipakai untuk semua rilis berikutnya. Contoh perintah mengikuti [Android Developers: Sign your app from command line](https://developer.android.com/build/building-cmdline#sign_cmdline):

```bash
mkdir -p ~/Keystores && chmod 700 ~/Keystores
"$JAVA_HOME/bin/keytool" -genkey -v \
  -keystore ~/Keystores/fantastic-beat-release.jks \
  -keyalg RSA -keysize 2048 -validity 10000 -alias fantastic-beat
```

`keytool` akan menanyakan kata sandi keystore, kata sandi kunci, dan data nama. Kunci berlaku 10.000 hari.

Aturan keystore:

- Jangan pernah menyimpannya di folder repo. Template `.gitignore` Android dari Capacitor hanya memuat baris `*.jks` dan `*.keystore` sebagai komentar, jadi tambahkan `*.jks`, `*.keystore`, dan `keystore.properties` ke `.gitignore` di akar repo sebagai pengaman kedua.
- Buat cadangan berkas `.jks` di dua tempat terpisah (misalnya penyimpanan terenkripsi dan diska luar). Kehilangan keystore berarti rilis berikutnya tidak bisa dipasang di atas versi lama tanpa mencopotnya dulu.

### 8.3 Menyimpan kata sandi dengan aman

Simpan kata sandi di Keychain macOS, bukan di berkas teks atau di `build.gradle`:

```bash
# menyimpan (perintah meminta kata sandi tanpa menampilkannya)
security add-generic-password -a "$USER" -s fantastic-beat-keystore -w

# mengambil saat build
export FB_KEYSTORE_PATH="$HOME/Keystores/fantastic-beat-release.jks"
export FB_KEYSTORE_PASSWORD="$(security find-generic-password -a "$USER" -s fantastic-beat-keystore -w)"
export FB_KEY_ALIAS="fantastic-beat"
export FB_KEY_PASSWORD="$FB_KEYSTORE_PASSWORD"
```

Dokumentasi Android sendiri memperingatkan bahwa menulis kata sandi di `build.gradle` membuatnya terlihat ([Android Developers](https://developer.android.com/build/building-cmdline#gradle_signing)). Karena itu `android/app/build.gradle` membaca variabel lingkungan:

```groovy
android {
    signingConfigs {
        release {
            if (System.getenv('FB_KEYSTORE_PATH')) {
                storeFile file(System.getenv('FB_KEYSTORE_PATH'))
                storePassword System.getenv('FB_KEYSTORE_PASSWORD')
                keyAlias System.getenv('FB_KEY_ALIAS')
                keyPassword System.getenv('FB_KEY_PASSWORD')
            }
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release
        }
    }
}
```

Simpan juga kata sandi di pengelola kata sandi pribadi sebagai cadangan Keychain. Rilis v0.1.0 ditandatangani di Mac Ahmad; keystore tidak diunggah ke GitHub Actions.

### 8.4 Membangun aset rilis

```bash
npm run typecheck && npm test

# build Capacitor (base /) lalu sinkron ke proyek native
npm run build
npx cap sync

# APK rilis bertanda tangan
(cd android && ./gradlew assembleRelease)
"$ANDROID_HOME/build-tools/37.0.0/apksigner" verify --print-certs \
  android/app/build/outputs/apk/release/app-release.apk

# IPA tanpa tanda tangan: jalankan perintah di bagian 7.6 sekarang,
# selagi dist/ dan proyek iOS masih hasil build Capacitor

# zip web: build ulang dengan base /fantastic-beat/
npm run build:pages
mkdir -p build
rm -f build/FantasticBeat-v0.1.0-web.zip
(cd dist && zip -qr ../build/FantasticBeat-v0.1.0-web.zip .)

# kumpulkan semua aset di build/rilis dengan nama akhirnya
mkdir -p build/rilis
cp android/app/build/outputs/apk/release/app-release.apk build/rilis/FantasticBeat-v0.1.0.apk
mv build/FantasticBeat-v0.1.0-unsigned.ipa build/rilis/
mv build/FantasticBeat-v0.1.0-web.zip build/rilis/
```

Isi `build/rilis/` setelah perintah di atas:

| Berkas | Isi |
| --- | --- |
| `FantasticBeat-v0.1.0.apk` | APK rilis bertanda tangan, Android 8.0 ke atas |
| `FantasticBeat-v0.1.0-unsigned.ipa` | IPA iOS tanpa tanda tangan untuk Sideloadly atau AltStore, iOS 16 ke atas |
| `FantasticBeat-v0.1.0-web.zip` | isi `dist/` untuk dijalankan dari server statis |
| `SHA256SUMS.txt` | checksum SHA-256 ketiga berkas di atas |

### 8.5 Checksum SHA-256

```bash
cd build/rilis
shasum -a 256 FantasticBeat-v0.1.0.apk FantasticBeat-v0.1.0-unsigned.ipa \
  FantasticBeat-v0.1.0-web.zip > SHA256SUMS.txt
shasum -a 256 -c SHA256SUMS.txt
```

Tempel isi `SHA256SUMS.txt` juga di catatan rilis supaya pemain bisa membandingkan tanpa mengunduh berkas tambahan.

### 8.6 Tag dan GitHub Release

Setelah semua commit tugas selesai dan Ahmad meminta push:

```bash
git tag -a v0.1.0 -m "Fantastic Beat v0.1.0 Pratinjau Pertama"
git push origin main --follow-tags
gh release create v0.1.0 --title "v0.1.0 Pratinjau Pertama" --notes-file CATATAN-RILIS.md \
  build/rilis/FantasticBeat-v0.1.0.apk \
  build/rilis/FantasticBeat-v0.1.0-unsigned.ipa \
  build/rilis/FantasticBeat-v0.1.0-web.zip \
  build/rilis/SHA256SUMS.txt
```

`CATATAN-RILIS.md` adalah berkas sementara di luar repo atau diambil dari bagian `0.1.0` di `CHANGELOG.md`.

### 8.7 Daftar periksa sebelum rilis

- [ ] `npm run typecheck`, `npm test`, `npm run build` lulus.
- [ ] Pemeriksaan em dash dan ampersand di docs bersih.
- [ ] Versi sama di `package.json`, `build.gradle`, dan proyek Xcode.
- [ ] APK rilis terpasang dan berjalan di emulator `Pixel_10_Pro`; `apksigner verify` lulus.
- [ ] Build simulator iOS berjalan; IPA tanpa tanda tangan berisi bundle id yang benar.
- [ ] Tidak ada `.jks`, `.keystore`, atau `.env.local` di `git status`.
- [ ] `SHA256SUMS.txt` cocok dengan semua aset.
- [ ] Catatan rilis menyebut batas 7 hari di iPhone dan catatan risiko Spotify.
- [ ] STATUS.md diperbarui dengan bukti verifikasi.
