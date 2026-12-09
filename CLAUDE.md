# Fantastic Beat: panduan kerja untuk Claude Code

Fantastic Beat adalah game ritme 3D orisinal untuk web, Android, dan iOS (Capacitor). Bahasa kerja proyek, dokumen, dan teks UI: Indonesia.

## Baca dulu sebelum mengubah apa pun

1. `docs/STATUS.md`: apa yang sudah, belum, dan masih kurang.
2. `docs/TUGAS.md`: daftar tugas, berkas yang dimiliki tiap tugas, dan kriteria selesai.
3. Dokumen yang relevan dengan tugas. Indeksnya ada di `docs/README.md`.
4. `DESIGN.md` untuk semua pekerjaan UI, visual, dan teks yang tampil ke pemain.

Docs adalah sumber kebenaran. Jika kode dan docs berbeda, perbaiki salah satunya di commit yang sama dan catat alasannya di `docs/STATUS.md`.

## Alur kerja

- Satu tugas sama dengan satu commit. Pesan commit diawali kode tugas, contoh `T05: generator chart dari analisis lagu`.
- Perbarui `docs/STATUS.md` di commit tugas yang sama: centang yang selesai, tulis yang belum dan yang kurang.
- Jangan push ke GitHub sebelum pemilik proyek memintanya.
- Rilis wajib berisi APK Android dan build iOS yang bisa dipasang lewat Xcode.

## Aturan yang tidak boleh dilanggar

- Orisinalitas: mekanik genre (jalur nada, combo, pengali skor) boleh dipakai. Nama, logo, karakter, urutan warna fret, meteran, dan tampilan Guitar Hero atau game lain tidak boleh ditiru.
- Gaya tulisan: jangan menulis em dash (U+2014) atau ampersand dalam prosa, termasuk komentar kode, docs, pesan commit, dan teks UI. Operator kode seperti `&&` tetap boleh.
- Spotify: jangan mengunduh, merekam, atau menganalisis audio Spotify. Audio Spotify hanya diputar lewat SDK atau Spotify Connect resmi. Detailnya di `docs/05-SUMBER-MUSIK-DAN-SPOTIFY.md`.
- Rahasia: Client ID Spotify bukan rahasia, tetapi keystore Android dan kata sandinya tidak boleh masuk repo.

## Skill yang dipakai

- `antislop` (mode DURING) beserta `antislop-ui`, `antislop-layoutmobile`, dan `antislop-copywriting` untuk UI dan teks pemain.
- `tdd-workflow` untuk logika inti (penilaian, skor, generator chart, analisis audio).
- `coding-standards` dan `frontend-patterns` untuk kode TypeScript dan Preact.
- `security-audit` untuk alur login Spotify dan penyimpanan token.
- `no-em-dash-and-ampersand` untuk pemeriksaan gaya tulisan sebelum commit.

## Pemeriksaan sebelum commit

```bash
npm run typecheck
npm test
npm run build
grep -rlP '\x{2014}' . --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=dist --exclude-dir=android --exclude-dir=ios
grep -rn ' & ' --include='*.md' . --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=dist --exclude-dir=android --exclude-dir=ios
```

Perintah keempat mencari em dash di semua berkas. Perintah kelima mencari ampersand di prosa markdown. Ampersand di dalam blok kode (misalnya operator `&&`) boleh, jadi setiap temuan di blok kode diabaikan; temuan di prosa diganti "dan".

Perintah lengkap beserta skrip build Android dan iOS dicatat di `docs/04-ARSITEKTUR.md` setelah kerangka proyek (T03) selesai.
