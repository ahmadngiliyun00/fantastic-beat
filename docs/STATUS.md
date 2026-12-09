# Status proyek

Terakhir diperbarui: 2026-12-10, commit T04.

Cara membaca: tabel di bawah adalah ringkasan per tugas. Bagian "Sudah", "Belum", dan "Kurang" merinci isinya. Setiap tugas memperbarui berkas ini di commit-nya sendiri.

## Ringkasan per tugas

| Kode | Tugas | Status |
| --- | --- | --- |
| T01 | Inisialisasi repositori | Selesai |
| T02 | Dokumentasi perencanaan | Selesai |
| T03 | Kerangka proyek dan kontrak modul | Selesai |
| T04 | Logika permainan inti | Selesai |
| T05 | Generator chart | Belum |
| T06 | Mesin audio dan lima lagu orisinal | Belum |
| T07 | Analisis audio lagu lokal | Belum |
| T08 | Renderer 3D panggung dan jalur nada | Belum |
| T09 | Karakter, gitar, stat, dan skill | Belum |
| T10 | Input keyboard, sentuh, gamepad | Belum |
| T11 | Penyimpanan, simpan dan muat, rekor | Belum |
| T12 | Integrasi Spotify | Belum |
| T13 | Aplikasi Android, iOS, dan PWA | Belum |
| T14 | Antarmuka, HUD, dan pengendali permainan | Belum |
| T15 | Tutorial animasi | Belum |
| T16 | Pengujian menyeluruh dan perbaikan | Belum |
| T17 | CI/CD dan panduan instal | Belum |
| T18 | Rilis v0.1.0 | Belum |

## Sudah

- Repo publik `github.com/ahmadngiliyun00/fantastic-beat` dibuat (masih kosong di GitHub sampai push terakhir).
- Dokumen perencanaan lengkap: visi, desain game, arah visual, layar, arsitektur dan kontrak modul, sumber musik dan Spotify, pipeline beatmap, roadmap dan risiko, panduan instal, dan ringkasan riset ([RISET.md](RISET.md), riset 9 dan 10 Desember 2026 dengan daftar sumber gabungan).
- Uji coba toolchain di folder terpisah lulus: Vite 8.4, TypeScript 6.0, Preact 10.29, Three.js 0.187, Vitest 5.1, vite-plugin-pwa 2.0, Capacitor 9.1 membaca `capacitor.config.ts`.

## Belum

- Semua kode modul (T04 sampai T15).
- Build Android dan iOS, rilis v0.1.0.

## Kurang (catatan dan utang)

Empat usulan kontrak dari tinjauan T02 sudah diterapkan di Lampiran A dan `src/core` (T03): `SpotifyUser.product` opsional, kode galat `spotify-belum-terdaftar` dan `paket-rusak`, serta komentar `Metronome.start` dan `BuiltinSongInfo.levels`.

- Kuota penyimpanan browser dan perilaku penghapusan otomatis per platform belum diriset; T11 mencatat yang teramati.
- Beberapa klaim belum terverifikasi dan ditandai di docs: kelayakan Premium Student sebagai pemilik aplikasi, lama berlakunya perubahan User Management, dan rujukan McFee dan Ellis (2014) di 06 bagian 4.7.

### T03: Kerangka proyek dan kontrak modul

- Sudah:
  - Vite 8.4, TypeScript 6.0 strict, Preact 10.29, Three.js 0.187, Vitest 5.1, vite-plugin-pwa 2.0, Capacitor 9.1 beserta plugin, Playwright 1.65; semua dependensi T04 sampai T15 dipasang di sini.
  - Kontrak `src/core/` (types, settings, services, render, errors) sama dengan Lampiran A, ditambah `migrateSettings`, RNG berbenih, hash SHA-1, palet lajur, utilitas waktu.
  - Model sementara karakter dan gitar agar T08 bisa dikembangkan paralel (diganti di T09).
  - CSP hanya disuntikkan saat build lewat plugin Vite; server dev di 127.0.0.1:5173.
- Belum:
  - -
- Kurang (catatan dan utang):
  - Halaman utama masih halaman sementara sampai T14.
- Bukti: `npm run typecheck` lulus, 13 tes lulus (4 berkas), `npm run build` lulus dengan PWA, Prettier bersih.

### T04: Logika permainan inti

- Sudah:
  - createGameSession(config: SessionConfig): GameSession diekspor dari src/game/session.ts sesuai Lampiran A; tsc strict lulus
  - Setiap jendela penilaian di tiga toleransi (ketat, normal, santai) diuji di batas sempurna, bagus, oke, dan batas meleset: tes 'jendela penilaian di tiga toleransi' di session.test.ts dan classifyDelta di judge.test.ts
  - Tekan terlalu cepat di dalam batas meleset menghabiskan nada dengan penilaian meleset; lebih cepat dari batas meleset diabaikan: tes per toleransi
  - Tekan tanpa nada menghasilkan null tanpa penalti: tes 'tekan tanpa nada menghasilkan null tanpa penalti'
  - Nada terlewat lebih dari jendela oke menjadi meleset dengan deltaMs NaN: tes per toleransi
  - Hold: tick tiap 0,1 detik lalu hold-end complete true; lepas lebih dari 150 ms sebelum ekor memberi complete false tanpa memutus combo; lepas dalam 150 ms terakhir dianggap penuh: tiga tes di blok 'nada hold'
  - Pengali naik tiap 10 dan tiap 8 nada (multiplierStep): tes 'pengali naik tiap 10 nada sampai x4' dan 'langkah 8 menaikkan pengali di 8, 16, 24'
  - Keempat skill diuji: gema-ganda (poin nada dan tick x2), gravitasi-nol (jendela x1,4), perisai-kilat (menahan combo dan Daya Panggung, berakhir saat perisai habis atau waktu habis), pemulihan (+40 seketika lalu penambahan x2, maksimum 100)
  - Gagal dan tanpa gagal: event fail sekali lalu input diabaikan; noFail membuat Daya Panggung boleh 0 dan lagu tetap selesai; tutorial tidak mengurangi Daya Panggung
  - Snapshot lalu restore menghasilkan keadaan identik: tes membandingkan state dan status nada, snapshot berikutnya bertanda assisted true, dan restore ke sesi baru lalu lanjut bermain memberi state sama dengan sesi asli
  - Peringkat di tiap ambang (S 95%, A 90%, B 80%, C 70%, D, gagal): tes di scoring.test.ts dan session.test.ts
  - Event combo-milestone, combo-break, multiplier, energy-full, section, finish diuji; visibleRange memperhitungkan ekor hold
  - Cakupan baris src/game 99,26% (syarat minimal 90%)
- Belum:
  - -
- Kurang (catatan dan utang):
  - Aturan 02-DESAIN-GAME 7.2 dan 19.6 diterapkan: energi tidak bertambah selama skill aktif. Ringkasan task tidak menyebut aturan ini, tetapi docs adalah sumber kebenaran.
  - snapshot(t) menerapkan aturan lanjut 13.2: hold berstatus ditahan dan nada menunggu dengan t lebih kecil dari titik snapshot dicatat 'selesai'. Akibatnya nada itu tidak pernah dinilai, sehingga judgedCount bisa lebih kecil dari totalNotes di akhir lagu. Pemeriksaan finish memakai jumlah nada yang sudah beres, bukan judgedCount.
  - visibleRange mengembalikan rentang indeks yang bersambung. Bila ada hold panjang yang ekornya masih terlihat, rentang itu bisa memuat nada tap yang sudah lewat layar. Renderer (T08) tetap perlu menyaring per nada.
  - Setelah finish atau failed, update() hanya memperbarui state.t. Skill-end dan section tidak terpancar lagi sesudahnya.
  - restore() memakai kode galat 'tidak-dikenal' untuk snapshot yang rusak atau tidak cocok. Kontrak tidak punya kode khusus snapshot. Kode 'paket-rusak' ada, tetapi ditujukan untuk paket chart.
  - Nada dengan lajur di luar laneCount langsung dianggap 'selesai' agar lagu tetap bisa tamat. Generator chart (T05) seharusnya tidak pernah menghasilkan nada seperti itu.
  - Tes kinerja memakai batas waktu 1000 ms untuk 20.000 nada. Di mesin CI yang lambat batas ini berisiko gagal sendiri.
- Bukti: Semua lulus. `npx tsc --noEmit -p tsconfig.json`: exit 0. `npx vitest run`: 8 berkas, 107 tes lulus (94 dari src/game ditambah 13 dari T03). `npx vitest run --coverage src/game`: src/game 97,86% pernyataan, 95,09% cabang, 100% fungsi, 99,26% baris. Hanya session.ts baris 244-245 yang tidak tercakup, yaitu cabang pengaman di sweepLane. `npx prettier --check src/game/*.ts`: semua sesuai gaya Prettier. Pemeriksaan em dash di src/game: kosong. Ampersand di luar `&&`: tidak ada. Kata `any`: tidak ada. `npx vite build`: berhasil (built in 45ms, PWA precache 11 entries).
- Ukuran terukur:
  - vitest run (seluruh repo): 107 tes lulus di 8 berkas, durasi 241 ms
  - vitest src/game: 94 tes lulus di 4 berkas
  - Cakupan src/game: pernyataan 97,86% (321/328), cabang 95,09% (194/204), fungsi 100% (63/63), baris 99,26% (271/273)
  - vite build: built in 45ms, PWA precache 11 entries (104.97 KiB)
  - Commit: 8 berkas, 2019 baris ditambah

## Keputusan dan tindakan yang menunggu pemilik proyek

- Membuat aplikasi di Spotify Developer Dashboard dan mengisi Client ID (langkahnya di 08-PANDUAN-INSTAL-DAN-RILIS.md). Tanpa Client ID, tab Spotify menampilkan petunjuk pengaturan.
- Mendaftarkan email Spotify teman-teman di dashboard (User Management, tier Personal, paling banyak lima akun).
- Memastikan Premium Student memenuhi syarat pemilik aplikasi Spotify. Dokumentasi Spotify yang dibaca belum menyatakannya; T12 mencatat respons nyata dengan akun Ahmad.
- Menyetujui 13 aturan tambahan di [02-DESAIN-GAME.md](02-DESAIN-GAME.md) bagian 19.
- Memutuskan warna lajur: rona mode 4 lajur dan kedua ujung mode 5 lajur dekat dengan set rona tombol gitar plastik ([02-DESAIN-GAME.md](02-DESAIN-GAME.md) bagian 18.3). Pilihannya menggeser Toska ke arah sian dan Emas ke arah kuning lemon, mengganti Koral di mode 4 lajur, atau tetap memakai warna brief.

## Bukti verifikasi

| Tugas | Pemeriksaan | Hasil |
| --- | --- | --- |
| T01 | Pemeriksaan em dash dan ampersand | bersih |
| T02 | Pemeriksaan em dash dan ampersand di semua docs | bersih |
| T02 | Pemeriksaan tautan relatif antardokumen dan format baris pemisah tabel | bersih (skrip pemeriksaan akhir 2026-12-10) |
