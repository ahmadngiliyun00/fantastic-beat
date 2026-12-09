# Status proyek

Terakhir diperbarui: 2026-12-10, commit T07.

Cara membaca: tabel di bawah adalah ringkasan per tugas. Bagian "Sudah", "Belum", dan "Kurang" merinci isinya. Setiap tugas memperbarui berkas ini di commit-nya sendiri.

## Ringkasan per tugas

| Kode | Tugas | Status |
| --- | --- | --- |
| T01 | Inisialisasi repositori | Selesai |
| T02 | Dokumentasi perencanaan | Selesai |
| T03 | Kerangka proyek dan kontrak modul | Selesai |
| T04 | Logika permainan inti | Selesai |
| T05 | Generator chart | Sebagian |
| T06 | Mesin audio dan lima lagu orisinal | Belum |
| T07 | Analisis audio lagu lokal | Sebagian |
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

### T05: Generator chart

- Sudah:
  - Deterministic chart for the same seed: the index.test test confirms identical JSON for all difficulties. The default seed is seedFrom(songId, difficulty, laneCount) and is checked in a test; an explicit meta.seed is respected.
  - Density of every difficulty is within target for the 120 BPM test analysis (4 and 5 lanes). Measured with measureDensity: mudah 1.56-1.57, sedang 2.77, sulit 4.00, ahli 7.04.
  - No stacked notes in the same lane and no notes inside a hold: a dedicated test plus validate() returning empty for all 8 difficulty/lane combinations.
  - Mudah uses only the first 3 lanes and has no chords (tested in 4 and 5 lane modes). Sedang uses only the first 4 lanes. Sulit and Ahli use all 5 lanes and have chords. Ahli has at most 3 notes per chord, and Sedang has at most 1 chord per 2 bars.
  - A rising bass line moves lanes to the right: tested with more than 30 rising transitions, every one with a lane strictly to the right. The 06 section 6.3 example produces exactly the documented lanes for Sedang, Mudah and the Sulit fill.
  - Tempo estimated from 16 taps with 20 ms jitter misses by less than 1 BPM, tested over 50 different seeds. It also handles missed taps, double taps and outliers.
  - The first note is never earlier than second 1, and never earlier than second 3 for spotify: songs and grid-ketuk origin (tested).
  - validate() reports V01 to V14 with the code, note number and time with a decimal comma, e.g. 'V08 nada 1 (1,100 s): ...'.
  - analysisFromGrid: beats run back to near 0 and up to the duration. The first tapped beat is count 1. Sections every 8 bars. The seeded pattern repeats within a section and changes between sections. Energy per section. origin grid-ketuk, generator grid-ketuk@1.
  - exportPack writes compact JSON. importPack checks every field rule in 06 section 9 and the 5 MB limit. A broken file gives AppError 'paket-rusak' with an Indonesian message naming the bad field. After import, origin becomes 'impor' and generator is kept. A chart from an imported pack is identical to one from the original analysis (tested).
- Belum:
  - There is no test that runs the 40 charts from the 5 built-in songs, because the songs depend on T06 (proposed in 06 section 10.1).
- Kurang (catatan dan utang):
  - Departure from 06 section 5.3 step 9: hold violations (V05, V06, V07, V12) are fixed by turning the hold into a tap rather than dropping the lowest-scoring note, so the press time is kept. Spacing violations (V04, V08, V09, V10) do drop the lowest-scoring note, as the doc says.
  - Addition beyond the doc: at slow tempos the grid is made 2x finer (scaleForTempo) when the grid's maximum rate is below 1.05 times the minimum density. Without this, Mudah at 50 BPM could never pass V11. Another addition: Sulit relaxes the p75 requirement for 1/16 fills when a window is still under the minimum (the limit of two in a row still applies). The doc should record both.
  - Known limits: Ahli at 60 BPM or slower, and Sulit from komposisi at 60 BPM or slower, can't reach the minimum density because no source has enough events. generate then throws AppError 'analisis-gagal' ('Chart Ahli tidak bisa dibuat dari lagu ini...'). T14 needs to show this message or hide that difficulty.
  - Mudah and Sedang almost never produce holds. With 'no other notes during a hold' the hold is trimmed before the next press, and thinning picks notes on consecutive beats. The probe showed 0 holds for Mudah and Sedang. Tuning for T16 playtest.
  - Lane distribution for grid-ketuk at Ahli is lopsided toward the right lanes (5-lane probe: lane 4 got 766 of 1510 notes). The hats are band 3 per 06 section 8.4, and the band-to-lane rule follows 06 section 6.4. Changing it needs a docs decision.
  - Doc versus task differences: 06 section 8.4 sets energy at 0.6 for every beat, while the task asked for energy per section. I used 0.6 plus or minus 0.1 per section from the seeded RNG. The hold candidate in the last bar of each section uses layer 'onset' band 1, and non-4/4 meters also get 1/8 and 1/16 hats so Sulit and Ahli have material. Also, 06 section 9 still says the pack error code is 'tidak-dikenal', but src/core now has 'paket-rusak', which is what I used. The doc needs updating.
  - estimateTempoFromTaps throws AppError 'tidak-dikenal' when there are fewer than 2 valid taps. The contract has no dedicated error code for this. The outlier threshold has a 5 ms floor so floating-point rounding errors on perfect taps are not removed.
- Bukti: npx vitest run: Test Files 14 passed (14), Tests 135 passed (135). That is 13 T03 tests plus 122 new tests in src/chart. npx tsc --noEmit -p tsconfig.json: no errors. npx prettier --check src/chart/: "All matched files use Prettier code style!". grep -rlP '\x{2014}' src/chart/: empty (exit 1). The ampersand grep only matched TypeScript intersection types in code (allowed). npx vite build: "built in 45ms" with PWA generateSW. Coverage for src/chart: 95.89% statements, 89.9% branches, 97.97% functions, 97.91% lines.
- Ukuran terukur:
  - Full test suite: 135 passed, 14 files, about 0.38 s.
  - Coverage for src/chart: statements 95.89%, branches 89.9%, functions 97.97%, lines 97.91%.
  - Density (nps) on the 120 BPM 32-bar fixture: mudah 1.56 (4 lanes) and 1.57 (5 lanes), sedang 2.77, sulit 4.00, ahli 7.04.
  - 4-minute fixture (128 BPM, 128 bars): mudah 1.53, sedang 2.73, sulit 4.19, ahli 6.99. Generation time 2.0-6.9 ms per chart (vitest, node).
  - Grid-ketuk, 100 BPM, 200 s: mudah 1.50, sedang 2.66, sulit 3.34, ahli 6.66. First note between 3.05 and 3.50 s.
  - Tempo sweep (5 lanes): all difficulties valid from 70 to 200 BPM. At 50-60 BPM, Ahli fails from every source and Sulit fails from komposisi.
  - vite build: built in 45 ms, PWA precache 11 entries (104.97 KiB).

### T07: T07: Analisis audio lagu lokal

- Sudah:
  - 128 BPM click detected as 128 plus or minus 1 BPM: analyze.test.ts 'tempo terdeteksi 128 plus minus 1 BPM' passes (debug run: 128.003 BPM, one tempo point); the 44.1 kHz input through the pure resampler also passes
  - Click onset F-measure of at least 0.95 within 50 ms: analyze.test.ts passes at 22.05 kHz and 44.1 kHz. Beats land within 30 ms of the clicks (82 beats for 82 clicks, beat offset between -7 and -5 ms before the lag correction)
  - Sine bass note detected within 1 semitone: analyze.test.ts passes (at least 90 percent of 37 notes found within 50 ms and 1 semitone; all bass events are band 0, integer pitch, dur > 0.3 s). yin.test.ts: sines at MIDI 28 to 60 are within 0.25 semitone
  - analyzePcm on 4 minutes of synthetic audio measured in Node and reported (see measurements); the test fails above 20 s
  - Pure DSP in src/analysis/dsp: FFT, STFT, per-band flux, adaptive peak picking, tempo, dynamic-programming beats, downbeat, YIN, events, sections, energy, analyzePcm. All run in Node tests
  - createAnalysisService with the exact Appendix A signature, Worker created via new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }) only when analyze() is called. Tests with a fake worker check the transfer list [pcm.buffer], progress forwarding, ignoring other ids, worker terminate, and that a worker error or crash becomes AppError 'analisis-gagal' with an Indonesian message
  - prepareAudio tested with node-web-audio-api: mono 22,050 Hz with the right downmix value (0.4). When the 22.05 kHz context is refused or missing, it falls back to a downmix at the original rate
  - Silent audio and audio shorter than 5 s rejected with AppError 'analisis-gagal' (test)
  - Drum pattern: kick, snare and hat recall at least 0.9 in their own layers, no bass events. Kick on beat 2 of each bar gives correct downbeats (tests)
- Belum:
  - The 'under 10 seconds in a desktop browser' target was not measured in a real browser, only in Node
  - Not run on real songs or compared with mir_eval (docs/06 section 10.2)
- Kurang (catatan dan utang):
  - The brief and docs/06 disagree on layers: docs/06 section 4.2 says analysis v0.1 only writes the 'onset' layer with its band, while the brief and TUGAS ask for kick, snare, hat and bass layers. I followed the brief; docs/06 section 4.2 needs updating
  - Rules I added beyond docs/06, which need writing into docs/06: (a) tempo, 3-lag autocorrelation sum, and the 2x tempo is chosen when its raw autocorrelation is at least 90 percent of the chosen one (otherwise a pure 180 or 200 BPM pulse falls to half tempo because of the perceptual weighting); (b) tempo per window is the mean of the intervals within 10 percent of the median, not the plain median, because the median locks to whole frames and breaks the 1 BPM tolerance; (c) the flux denominator per band has a floor of 5 percent of the strongest band's per-bin flux density; (d) the bass note must stay above half its peak RMS for at least 90 ms so the kick tail does not count as bass; (e) an onset weaker than 25 percent of the strongest one in its 25 ms group is treated as spill; (f) a noisy full-band onset becomes a snare, and only a tonal one becomes 'onset'
  - The onset lag correction ONSET_LAG_SEC is +6 ms, measured from the median of the click test. docs/06 section 4.3 should record this
  - trimWeakBeats follows docs/06 (30 percent of the median). The salvage test expected different behaviour, so its test data was changed to match the docs
  - When a band-0 onset coincides with the start of a bass note (within 50 ms), it becomes bass, not kick, so a kick hit together with a bass note on the same beat is lost. This is a consequence of the rule in the brief
  - beatsPerBar is fixed at 4 (docs/06 section 4.7). The downbeat assumption has not been tested on real songs
  - No test runs worker.ts in a real browser. Only workerCore is tested in Node and the bundling was checked with a separate build. Real end-to-end use waits for T14 (UI) and T16 (Playwright)
  - The salvage tests were written by the previous agent. I kept them and only changed the trimWeakBeats test data
- Bukti: npx tsc --noEmit -p tsconfig.json: exit 0. npx vitest run: Test Files 20 passed (20), Tests 109 passed (109), including the T03 tests and 96 T07 tests. npx prettier --check src/analysis: All matched files use Prettier code style. grep -rlP '\x{2014}' src/analysis: empty (exit 1). npx vite build: built in 68ms, PWA generateSW OK. The app does not import src/analysis yet, so I ran a separate throwaway Vite lib build of src/analysis/index.ts (config in the scratchpad) to confirm the module Worker bundles as its own chunk: assets/worker-*.js 16.62 kB.
- Ukuran terukur:
  - analyzePcm on 4 minutes of synthetic audio (renderTestSong 124 BPM, 22.05 kHz) in Node v24.22.3, Apple M1 Pro: 1367 ms, 1430 ms and 1460 ms in three full suite runs; 1239, 1282 and 1304 ms in three separate runs
  - analyzePcm on 4 minutes at 44.1 kHz input (including the pure resampler): 1913 ms, detected 123.99 BPM for a 124 BPM song
  - Pure resampler, 4 minutes from 44.1 kHz to 22.05 kHz: 661 ms
  - Onset lag on the 128 BPM click test before correction: median -5.9 ms, mean -6.3 ms (range -13.0 to -1.3 ms). Correction constant set to +6 ms
  - Tempo on the 40 s 128 BPM click test: 128.003 BPM
  - Analysis worker bundle (separate Vite lib build): worker chunk 16.62 kB, entry 2.65 kB (gzip 1.20 kB)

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
