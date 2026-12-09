# Status proyek

Terakhir diperbarui: 2026-12-10, commit T02 (perbaikan akhir dokumen dan ringkasan riset).

Cara membaca: tabel di bawah adalah ringkasan per tugas. Bagian "Sudah", "Belum", dan "Kurang" merinci isinya. Setiap tugas memperbarui berkas ini di commit-nya sendiri.

## Ringkasan per tugas

| Kode | Tugas | Status |
| --- | --- | --- |
| T01 | Inisialisasi repositori | Selesai |
| T02 | Dokumentasi perencanaan | Selesai |
| T03 | Kerangka proyek dan kontrak modul | Belum |
| T04 | Logika permainan inti | Belum |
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

- Semua kode (T03 sampai T15).
- Build Android dan iOS, rilis v0.1.0.

## Kurang (catatan dan utang)

Empat usulan kontrak dari tinjauan T02 sudah diterapkan di Lampiran A dan `src/core` (T03): `SpotifyUser.product` opsional, kode galat `spotify-belum-terdaftar` dan `paket-rusak`, serta komentar `Metronome.start` dan `BuiltinSongInfo.levels`.

- Kuota penyimpanan browser dan perilaku penghapusan otomatis per platform belum diriset; T11 mencatat yang teramati.
- Beberapa klaim belum terverifikasi dan ditandai di docs: kelayakan Premium Student sebagai pemilik aplikasi, lama berlakunya perubahan User Management, dan rujukan McFee dan Ellis (2014) di 06 bagian 4.7.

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
