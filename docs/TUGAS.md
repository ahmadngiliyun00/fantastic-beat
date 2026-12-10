# Daftar tugas

Setiap tugas selesai dalam satu commit berawalan kodenya (`T05: ...`) dan memperbarui [STATUS.md](STATUS.md) di commit yang sama. Kontrak antarmuka yang dirujuk ada di [04-ARSITEKTUR.md](04-ARSITEKTUR.md) dan di `src/core/` setelah T03.

Kepemilikan berkas berlaku ketat: tugas hanya mengubah berkas miliknya. Kebutuhan perubahan di luar itu dicatat di STATUS.md bagian "Kurang" agar ditangani tugas pemiliknya atau T16.

Urutan pengerjaan:

```
T01 → T02 → T03 ─┬─ T04 ─┐
                 ├─ T05  │
                 ├─ T06  │
                 ├─ T07  │
                 ├─ T08  ├─→ T14 → T15 → T16 → T17 → T18
                 ├─ T09  │
                 ├─ T10  │
                 ├─ T11  │
                 ├─ T12  │
                 └─ T13 ─┘
```

T04 sampai T13 dikerjakan paralel di worktree terpisah karena berkasnya tidak tumpang tindih, lalu di-commit berurutan.

---

## T01: Inisialisasi repositori

- Berkas: `README.md`, `LICENSE`, `.gitignore`, `.editorconfig`, `CLAUDE.md`.
- Selesai bila: repo git lokal tersambung ke `github.com/ahmadngiliyun00/fantastic-beat`, CLAUDE.md memuat alur kerja dan aturan proyek.

## T02: Dokumentasi perencanaan

- Berkas: `DESIGN.md`, `docs/*.md`, `README.md`.
- Selesai bila: semua dokumen di [README.md](README.md) ada, konsisten satu sama lain, setiap klaim platform punya sumber di [RISET.md](RISET.md), dan tidak ada em dash atau ampersand di prosa.
- Skill: antislop dan antislop-copywriting untuk DESIGN.md dan teks layar, no-em-dash-and-ampersand.

## T03: Kerangka proyek dan kontrak modul

- Berkas: `package.json`, `package-lock.json`, `tsconfig*.json`, `vite.config.ts`, `vitest.config.ts`, `.prettierrc`, `index.html`, `public/` (manifest dasar), `src/main.tsx` (sementara), `src/core/*`, `src/render/characters.ts` dan `src/render/guitars.ts` (versi sementara yang memenuhi kontrak), `src/vite-env.d.ts`.
- Isi: semua dependensi untuk T04 sampai T15 dipasang di sini supaya tugas paralel tidak menyentuh `package.json`. Kontrak di `src/core/` sama persis dengan 04-ARSITEKTUR.md. Utilitas bersama: RNG berbenih, hash string, palet warna lajur, `AppError`, `migrateSettings`.
- Selesai bila: `npm run typecheck`, `npm test`, dan `npm run build` lulus; `npm run dev` menampilkan halaman sementara; tes `migrateSettings` dan RNG ada.
- Skill: coding-standards.

## T04: Logika permainan inti

- Berkas: `src/game/session.ts`, `src/game/judge.ts`, `src/game/scoring.ts`, `src/game/checkpoint.ts`, tesnya.
- Isi: `createGameSession` sesuai kontrak. Jendela waktu per toleransi, poin, combo, pengali, akurasi, energi, skill aktif (empat jenis), Daya Panggung, gagal dan tanpa gagal, nada hold (tick 0,1 detik, lepas awal), akor, event sesi, snapshot dan restore, peringkat.
- Selesai bila: tes mencakup setiap jendela penilaian di tiga toleransi, tekan terlalu cepat, tekan tanpa nada, nada terlewat, hold penuh dan lepas awal, naik pengali tiap 10 dan 8 nada, keempat skill, perisai menahan combo, gagal dan tanpa gagal, snapshot lalu restore menghasilkan keadaan identik, peringkat di tiap ambang. Cakupan baris modul minimal 90%.
- Skill: tdd-workflow.

## T05: Generator chart

- Berkas: `src/chart/*`, tesnya.
- Isi: `createChartService`. Profil kesulitan, seleksi peristiwa per tingkat, penipisan ke target kepadatan, kuantisasi ke grid ketukan, pemetaan lajur mengikuti kontur pitch bass dan melodi, akor pada aksen, hold dari durasi peristiwa, validasi aturan main, estimasi tempo dari ketukan pemain, analisis grid untuk lagu Spotify, ekspor dan impor paket chart.
- Selesai bila: chart deterministik untuk seed yang sama; kepadatan tiap tingkat berada di rentang target untuk analisis uji 120 BPM; tidak ada nada bertumpuk di lajur yang sama atau nada di dalam hold; Mudah hanya memakai 3 lajur pertama dan tanpa akor; garis bass naik menghasilkan pergerakan lajur ke kanan; estimasi tempo dari 16 ketukan bergetar 20 ms meleset kurang dari 1 BPM.
- Skill: tdd-workflow.

## T06: Mesin audio dan lima lagu orisinal

- Berkas: `src/audio/*`, `src/songs/*`, tesnya.
- Isi: `createAudioService` (AudioContext tunggal, buka kunci di gesture pertama, mode sesi audio, volume, dekode, pemutar buffer dengan lead-in negatif, koreksi latensi keluaran dan offset, kecepatan latihan, nudge, efek suara sintesis, metronom kalibrasi). `createBuiltinSongService` dengan lima lagu (lihat 02-DESAIN-GAME.md): instrumen sintesis, sequencer dari komposisi berbasis ketukan, render OfflineAudioContext, dan `SongAnalysis` dari peristiwa komposisi.
- Selesai bila: tiap lagu menghasilkan analisis valid (beats, downbeats, sections tiap 8 birama, events urut); waktu peristiwa cocok dengan BPM; perhitungan waktu-lagu pemutar buffer teruji dengan jam palsu; render satu lagu di browser desktop kurang dari 3 detik (diukur dan dicatat).
- Skill: tdd-workflow untuk sequencer dan jam.

## T07: Analisis audio lagu lokal

- Berkas: `src/analysis/*`, tesnya.
- Isi: `createAnalysisService`. Downmix dan resample ke 22.050 Hz, STFT, spectral flux per pita, pemilihan puncak adaptif, estimasi tempo, pelacakan ketukan pemrograman dinamis, downbeat, pitch bass (YIN), durasi peristiwa, bagian tiap 8 birama, energi per ketukan. Fungsi DSP murni di modul terpisah dan dijalankan di Web Worker.
- Selesai bila: tes sinyal sintetis lulus: klik 128 BPM terdeteksi 128 plus minus 1 BPM; onset klik F-measure minimal 0,95 dalam jendela 50 ms; nada bass sinus terdeteksi dalam 1 semitone; analisis 4 menit audio selesai kurang dari 10 detik di browser desktop.
- Skill: tdd-workflow.

## T08: Renderer 3D panggung dan jalur nada

- Berkas: `src/render/*` kecuali `characters.ts` dan `guitars.ts`, tesnya bila ada logika murni.
- Isi: `createGameRenderer`. Tiga panggung (Orbit Neon, Planet Xylo, Badai Listrik), jalur 4 dan 5 lajur, garis birama, kristal nada heksagon dengan InstancedMesh, hold, gerbang yang menyala saat ditekan, simbol lajur untuk buta warna, efek kena dan meleset, reaksi ketukan, mode kidal, tingkat kualitas dan mode otomatis, batas kilatan, scene menu dan loadout, posisi lajur di layar untuk input sentuh.
- Selesai bila: halaman uji sementara memainkan chart palsu 60 FPS di desktop; draw call di bawah 150 pada kualitas sedang; kilatan area besar tidak lebih dari 3 per detik; kurangi gerakan mematikan denyut kamera dan kilat.

## T09: Karakter, gitar, stat, dan skill

- Berkas: `src/game/loadout.ts`, `src/render/characters.ts`, `src/render/guitars.ts`, tesnya.
- Isi: data empat karakter dan empat gitar, `createLoadoutService` (gabungan stat dan pasif menjadi `SessionModifiers`), model 3D prosedural yang ringan dengan animasi mengikuti ketukan dan reaksi.
- Selesai bila: tes `modifiers` untuk 16 kombinasi; total stat tiap gitar 9; model tiap karakter di bawah 40 mesh dan 3.000 segitiga pada kualitas rendah.

## T10: Input

- Berkas: `src/input/*`, tesnya.
- Isi: `createInputService`. Keyboard dengan `event.code`, abaikan pengulangan, pengaturan ulang tombol beserta deteksi bentrok; sentuh multi-titik dengan Pointer Events, zona per lajur dari renderer, mode kidal; gamepad standar; aksi menu.
- Selesai bila: tes untuk pemetaan tombol 4 dan 5 lajur, pengulangan tombol diabaikan, dua jari di dua lajur menghasilkan dua lane-down, jari bergeser keluar lajur menghasilkan lane-up, timestamp memakai `event.timeStamp`.

## T11: Penyimpanan

- Berkas: `src/storage/*`, tesnya.
- Isi: `createStorageService` dengan IndexedDB (lagu lokal, analisis, rekor, simpanan, persiapan Spotify, profil) dan localStorage (pengaturan), migrasi versi skema, ekspor dan impor cadangan, hapus semua.
- Selesai bila: tes dengan fake-indexeddb untuk setiap metode; rekor hanya menggantikan skor yang lebih rendah; impor menolak berkas rusak tanpa merusak data lama.

## T12: Integrasi Spotify

- Berkas: `src/integrations/spotify/*`, tesnya, `public/brand/spotify/` (logo Spotify putih dari halaman pedoman merek Spotify, tidak digambar ulang).
- Isi: `createSpotifyService`. PKCE (verifier, challenge S256, state), redirect web dan deep link native, simpan dan segarkan token, klien API dengan penanganan 401, 403, 404, 429, pustaka (lagu disukai, playlist, isi playlist, cari), perangkat, pemutar Web Playback SDK (desktop), pemutar Spotify Connect, estimasi jam dari polling, sinkron adaptif.
- Selesai bila: tes untuk PKCE (vektor uji RFC 7636), penanganan redirect dan state salah, refresh token, retry 429 dengan Retry-After, pemetaan respons ke tipe kontrak, estimator jam dengan latensi acak. Review keamanan alur token dicatat di STATUS.md.
- Skill: tdd-workflow, security-audit.

## T13: Aplikasi Android, iOS, dan PWA

- Berkas: `src/platform/*`, `capacitor.config.ts`, `android/`, `ios/`, `resources/`, `public/icons/`, `scripts/*`.
- Isi: `createPlatformService` untuk web dan native (deep link, browser sistem, haptics, layar tetap menyala, latar dan depan, sesi audio, pilih berkas, bagikan teks). Proyek Capacitor Android dan iOS dengan skema `fantasticbeat`, ikon dan splash dari logo kristal nada dan kilat, sesi audio iOS yang tidak memotong Spotify, deklarasi `queries` untuk paket `com.spotify.music` di `AndroidManifest.xml` dan skema `spotify` di `LSApplicationQueriesSchemes` (Info.plist), skrip build APK dan build iOS.
- Selesai bila: `scripts/build-android.sh` menghasilkan APK yang terpasang di emulator; proyek iOS ter-build untuk simulator; ikon tampil di kedua platform; `spotify.openSpotifyApp()` bisa memeriksa aplikasi Spotify di Android 11 ke atas dan di iOS.

## T14: Antarmuka, HUD, dan pengendali permainan

- Berkas: `src/ui/*`, `src/app/*`, `src/main.tsx`.
- Isi: semua layar di 03-LAYAR-DAN-ALUR.md kecuali tutorial, HUD potret dan lanskap, menu jeda, simpan dan muat, hasil, pengaturan lengkap, kalibrasi, layar Spotify, pengendali permainan yang menyatukan sesi, pemutar, input, renderer, dan HUD.
- Selesai bila: alur dari judul sampai hasil berjalan di desktop dan emulasi iPhone 12 tanpa galat konsol; setiap kontrol punya perilaku nyata; status kosong, memuat, dan galat ada di setiap daftar; Delivery Gate antislop lulus.
- Skill: antislop (DURING), antislop-ui, antislop-layoutmobile, antislop-copywriting, frontend-patterns.

## T15: Tutorial animasi

- Berkas: `src/ui/screens/Tutorial*.tsx`, `src/app/tutorial*.ts`.
- Isi: enam langkah tutorial di 02-DESAIN-GAME.md dengan lagu Langkah Pertama, demonstrasi otomatis, latihan tanpa gagal, penanda selesai di profil.
- Selesai bila: tutorial bisa diselesaikan dengan keyboard dan sentuh, bisa dilewati, dan ditawarkan pada pembukaan pertama setelah profil dibuat.

## T16: Pengujian menyeluruh dan perbaikan

- Berkas: lintas modul, `e2e/*`.
- Isi: tinjauan kode per modul, uji end-to-end Playwright (desktop dan emulasi iPhone 12), uji di emulator Android dan simulator iOS, pengukuran FPS, perbaikan temuan.
- Selesai bila: semua tes lulus, temuan berprioritas tinggi diperbaiki, sisa temuan tercatat di STATUS.md.
- Skill: ponytail-review atau code-review, security-audit, antislop Delivery Gate.

## T17: CI/CD dan panduan instal

- Berkas: `.github/workflows/*`, `docs/08-PANDUAN-INSTAL-DAN-RILIS.md`.
- Isi: workflow uji dan build tiap push (tanpa deploy web; web diunggah pemilik ke hostingnya sendiri), panduan pasang APK, pasang di iPhone lewat Xcode, dan pengaturan Spotify Developer.
- Selesai bila: workflow lulus validasi sintaks dan panduan sudah dicoba langkah demi langkah di mesin ini.

## T18: Rilis v0.1.0

- Berkas: `CHANGELOG.md`, versi di `package.json`, `android/app/build.gradle`, proyek iOS.
- Isi: APK rilis bertanda tangan (keystore di luar repo), IPA tanpa tanda tangan untuk dipasang ulang dengan Sideloadly atau AltStore, zip web, `SHA256SUMS.txt`, catatan rilis, tag `v0.1.0`, GitHub Release.
- Selesai bila: APK terpasang dan berjalan di emulator, build iOS berjalan di simulator, `SHA256SUMS.txt` cocok dengan ketiga aset (`shasum -a 256 -c`), semua aset terunggah ke rilis, push ke GitHub selesai.
