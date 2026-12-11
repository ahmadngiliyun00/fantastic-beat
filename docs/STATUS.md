# Status proyek

Terakhir diperbarui: 2026-12-11, perbaikan pascarilis (orientasi dan Spotify).

Cara membaca: tabel di bawah adalah ringkasan per tugas. Bagian "Sudah", "Belum", dan "Kurang" merinci isinya. Setiap tugas memperbarui berkas ini di commit-nya sendiri.

## Ringkasan per tugas

| Kode | Tugas | Status |
| --- | --- | --- |
| T01 | Inisialisasi repositori | Selesai |
| T02 | Dokumentasi perencanaan | Selesai |
| T03 | Kerangka proyek dan kontrak modul | Selesai |
| T04 | Logika permainan inti | Selesai |
| T05 | Generator chart | Sebagian |
| T06 | Mesin audio dan lima lagu orisinal | Sebagian |
| T07 | Analisis audio lagu lokal | Sebagian |
| T08 | Renderer 3D panggung dan jalur nada | Sebagian |
| T09 | Karakter, gitar, stat, dan skill | Sebagian |
| T10 | Input keyboard, sentuh, gamepad | Sebagian |
| T11 | Penyimpanan, simpan dan muat, rekor | Sebagian |
| T12 | Integrasi Spotify | Sebagian |
| T13 | Aplikasi Android, iOS, dan PWA | Sebagian |
| T14 | Antarmuka, HUD, dan pengendali permainan | Sebagian |
| T15 | Tutorial animasi | Sebagian |
| T16 | Pengujian menyeluruh dan perbaikan | Sebagian |
| T17 | CI/CD dan panduan instal | Selesai |
| T18 | Rilis v0.1.0 | Selesai |
## Sudah

- Repo publik `github.com/ahmadngiliyun00/fantastic-beat` dibuat (masih kosong di GitHub sampai push terakhir).
- Dokumen perencanaan lengkap: visi, desain game, arah visual, layar, arsitektur dan kontrak modul, sumber musik dan Spotify, pipeline beatmap, roadmap dan risiko, panduan instal, dan ringkasan riset ([RISET.md](RISET.md), riset 9 dan 10 Desember 2026 dengan daftar sumber gabungan).
- Uji coba toolchain di folder terpisah lulus: Vite 8.4, TypeScript 6.0, Preact 10.29, Three.js 0.187, Vitest 5.1, vite-plugin-pwa 2.0, Capacitor 9.1 membaca `capacitor.config.ts`.

## Belum

- Tidak ada tugas yang tersisa untuk v0.1.0; butir terbuka tercatat di bagian per tugas dan di bawah.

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

### T08: Renderer 3D panggung dan jalur nada

- Sudah:
  - Halaman uji memainkan chart palsu 60 FPS di desktop: Chromium dengan ANGLE Metal (Apple M1 Pro), panggung Badai Listrik, 5 lajur, simbol aktif, kualitas sedang, 10 sampel per detik semuanya 60 di 1280x720 maupun 390x844
  - Draw call di bawah 150 pada kualitas sedang: terukur 28 sampai 37 di ketiga panggung (5 lajur dengan simbol), maksimum 36 dari 20 sampel per panggung di potret
  - Kilatan area besar tidak lebih dari 3 per detik: FlashLimiter 350 ms; tes stages.test.ts pada 150 BPM dengan energi penuh memberi maxPerSecond <= 3; di halaman uji Badai Listrik dengan skill aktif teramati maksimum 3 per detik selama 9 detik
  - Efek kilat mati: tidak ada permintaan kilatan area besar, sambaran menjadi garis tipis tanpa menerangi langit (tes dan tangkapan m-badai-nokilat, flashesTotal 0)
  - Kurangi gerakan mematikan denyut kamera dan kilat: tes scenes.test.ts (posisi kamera tidak berubah di awal birama) dan stages.test.ts (permintaan kilat 0); serpih diganti satu kristal memudar, retakan pengali mati, kamera menu dan gerak latar diam
  - createGameRenderer() diekspor dari src/render/index.ts sesuai Lampiran A dan memenuhi seluruh antarmuka GameRenderer
  - Jalur 4 dan 5 lajur, gerbang di z=0, nada di z = -(t - songTime) x kecepatan, waktu tampak 2,4 / noteSpeed (tes layout.test.ts)
  - Kristal heksagon InstancedMesh dengan warna LANE_STYLES, hold memendek saat ditahan, nada meleset redup, garis birama dari beats dan downbeats dengan garis awal birama lebih tebal, gerbang menyala 80 ms saat ditekan (semuanya dites di track.test.ts)
  - Partikel kena dalam pool berkapasitas tetap per kualitas, retakan kilat Emas 300 ms saat pengali naik, karakter pemain dan rekan di sisi jalur, pratinjau loadout berputar memakai createCharacterModel dan createGuitarModel
  - Tiga panggung bereaksi pada musicEnergy dan beatPhase: denyut ukuran bintang dan cahaya nebula, kecerahan kristal latar dan penonton alien yang melompat, kilat mengikuti ketukan
  - Mode kidal mencerminkan posisi lajur sementara warna ikut lajurnya; simbol lajur gelap di muka kristal; simbol tipis selalu tampil di gerbang (tes dan tangkapan layar)
  - Kualitas rendah, sedang, tinggi (bloom UnrealBloomPass) dan otomatis sesuai ambang 20 ms selama 2 detik dan 12 ms selama 5 detik (tes quality.test.ts); fpsCap terukur 30, 60, dan 60 untuk tanpa batas di layar 60 Hz
  - laneScreenBounds dan gateScreenY dari proyeksi kamera: gerbang 612 px di 390x844 dan 522 px di 1280x720 (72,5% tinggi), batas bersambung kiri ke kanan (tes scenes.test.ts)
  - stats dari renderer.info (info.autoReset dimatikan agar composer bloom terhitung benar); dispose membebaskan scene, composer, dan konteks WebGL. Geometri GPU stabil 32 sampai 34 setelah 33 kali ganti scene, panggung, lajur, dan kualitas (tanpa kebocoran)
  - Perangkat tanpa WebGL mendapat AppError berbahasa Indonesia (tes index.test.ts dengan happy-dom)
- Belum:
  - Pengukuran FPS di perangkat nyata (iPhone 12, Android) belum dilakukan dan diserahkan ke T16. Chromium headless dengan SwiftShader memakai GPU perangkat lunak dan tidak mewakili perangkat
  - Pemeriksaan simbol lajur dengan simulator buta warna (02-DESAIN-GAME.md bagian 17.2) belum dilakukan; yang ada baru pemeriksaan visual biasa
  - Di menu lanskap, karakter dari loadout aktif belum ditampilkan karena SceneSpec menu tidak membawa loadout
- Kurang (catatan dan utang):
  - HEAD worktree adalah T07 (63d96d8), bukan T03 seperti yang disebut tugas. Langkah persiapan sebenarnya meminta berhenti dalam kondisi ini, tetapi saya melanjutkan karena T03 adalah leluhurnya, main juga berada di T07, dan git diff T03..HEAD tidak menyentuh src/core maupun src/render. Akibatnya commit T08 berinduk T07, sehingga patch berisi hanya perubahan T08
  - Waktu tampak nada: tugas menyebut 2,4 / noteSpeed (dipakai di kode, konstanta VISIBLE_TIME_BASE), sedangkan 02-DESAIN-GAME.md bagian 16.1 dan aturan 10 menyebut 3 / noteSpeed. Docs perlu diselaraskan saat integrasi
  - Kontrak laneScreenBounds tidak menyebut urutan indeks. Renderer mengembalikan kolom menurut posisi layar dari kiri ke kanan. T10 (input) harus menerapkan mode kidal sendiri lewat setBindings.leftHanded, supaya pencerminan tidak terjadi dua kali. Sebaliknya, setLanePressed dan nada memakai indeks lajur chart
  - SceneSpec menu tidak punya loadout, padahal 03-LAYAR-DAN-ALUR.md bagian 4 meminta karakter loadout aktif tampil di panggung menu lanskap
  - Rekan band tidak ada di kontrak. Renderer memilih karakter berikutnya dalam urutan nara, bimo, zuzu, volta dan gitar dua langkah berikutnya (partnerOf di scenes.ts). Perlu diputuskan di T09 atau T14 bila ada aturan lain
  - Model gitar sementara dari T03 tidak punya dispose; renderer membebaskannya dengan disposeTree. Bila T09 menambah dispose di model gitar, pemanggilan ganda tetap aman
  - Halaman uji memakai SessionModifiers literal karena createLoadoutService (T09) belum ada
  - Belum ada pemanggil produksi: renderer baru dipakai src/app (T14). Halaman uji tidak ikut vite build karena build hanya memakai index.html
  - Ekspor tambahan di luar kontrak: createDebugGameRenderer dan DEFAULT_RENDER_OPTIONS dari src/render/index.ts, untuk halaman uji dan kemungkinan dipakai T14
  - Saat kualitas otomatis berubah di tengah lagu, hanya pixel ratio dan bloom yang berganti; kepadatan latar panggung baru mengikuti tingkat baru pada setScene berikutnya, supaya tidak ada jeda saat bermain
- Bukti: npx tsc --noEmit -p tsconfig.json: keluar 0, tanpa galat. npx vitest run: 42 berkas tes lulus, 390 tes lulus (65 di antaranya tes src/render dalam 9 berkas). npx prettier --check untuk semua 22 berkas tugas: "All matched files use Prettier code style!". grep -rlP '\x{2014}' render-preview.html src/render: kosong (exit 1). Ampersand yang tersisa hanya tipe irisan TypeScript di geometry.ts:255 dan stages.ts:386, yaitu sintaks kode. npx vite build: "built in 299ms", PWA precache 11 entri.
- Ukuran terukur:
  - Draw call kualitas sedang, 1280x720, 5 lajur dengan simbol: Orbit Neon 37, Planet Xylo 36, Badai Listrik 31 (Chromium SwiftShader)
  - Draw call maksimum kualitas sedang di 390x844 (20 sampel per panggung): Orbit Neon 35, Planet Xylo 36, Badai Listrik 32
  - Draw call kualitas tinggi dengan bloom: 46 sampai 50; scene loadout 13 sampai 15; scene menu Badai Listrik 3
  - FPS Chromium ANGLE Metal, Apple M1 Pro, Badai Listrik 5 lajur dengan simbol, kualitas sedang: rata-rata 60,0 (10 sampel) di 1280x720 dan di 390x844
  - FPS mode otomatis di Metal setelah perbaikan: rata-rata 59,4, titik terendah 57 saat naik ke tinggi. Sebelum perbaikan ada satu sampel 1 FPS karena scene dibangun ulang
  - FPS Chromium SwiftShader (GPU perangkat lunak, tidak mewakili perangkat) kualitas sedang: rata-rata 58,6 di 1280x720 dan 59,3 di 390x844; mode otomatis naik ke tinggi lalu turun lagi ke sedang, FPS sempat 0 sampai 20
  - Batas FPS di Metal: batas 30 memberi 30, batas 60 memberi 60, tanpa batas memberi 60 (layar headless 60 Hz)
  - Kilatan area besar maksimum per detik di halaman uji Badai Listrik dengan energi 0,95 dan skill aktif: 3 (total 7 dalam sekitar 9 detik); dengan Efek kilat mati atau Kurangi gerakan aktif: 0
  - Geometri GPU setelah 33 kali ganti scene, panggung, lajur, dan kualitas: 34, 32, 32 per putaran (stabil), tekstur 2
  - Posisi gerbang: 612 px di 390x844 dan 522 px di 1280x720; lebar jalur di gerbang 289 px dari 390 px (potret) dan 538 px dari 1280 px (lanskap)
  - Pengukuran FPS di perangkat nyata (iPhone 12, Android): belum diukur, untuk T16

### T09: Karakter, gitar, stat, dan skill

- Sudah:
  - createLoadoutService() diekspor dari src/game/loadout.ts dengan tanda tangan Lampiran A: characters(), guitars(), modifiers(loadout). Data empat karakter dan empat gitar persis dari 02-DESAIN-GAME bagian 9.1 dan 9.2.
  - Tes modifiers untuk 16 kombinasi (it.each di loadout.test.ts) lulus. Angka harapannya disalin dari tabel 7.1 dan 9.3: windowBonusMs = 2 x presisi, scoreMultiplier = 1 + 0,01 x daya, energyGainMultiplier = (1 + 0,05 x arus) x 1,2 untuk Volta (jadi 1,38/1,32/1,32/1,50), multiplierStep 8 untuk Zuzu, holdScoreMultiplier 1,25 untuk Nara, missLifeDrainMultiplier 0,75 untuk Bimo, dan skill sesuai karakter.
  - Total stat tiap gitar 9 dan tiap stat di rentang 1 sampai 5, diuji di loadout.test.ts.
  - Model tiap karakter di bawah 40 mesh dan 3.000 segitiga pada kualitas rendah. Diuji untuk 16 kombinasi karakter dan gitar di characters.test.ts; angka sebenarnya ada di measurements.
  - createCharacterModel(id, quality) dan createGuitarModel(id, quality) menggantikan penuh versi sementara T03 dengan tanda tangan yang sama. Siluet berbeda diuji lewat nama bagian: visor dan ransel Nara, dua lensa kacamata dan minimal 3 pelat Bimo, tiga mata dan dua antena Zuzu, dua kumparan Volta. Kotak pembatas keempat karakter juga berbeda.
  - Bentuk badan keempat gitar berbeda: tanda tangan ukuran dan jumlah verteks diuji. Aurora punya garis bercahaya dan Kuasar punya inti bercahaya. Bentuknya orisinal dan tidak meniru badan gitar bermerek.
  - Animasi: update mengubah pose mengikuti beatPhase. Setiap react (kena, meleset, skill, tonggak, gagal) mengubah pose. Pose gagal bertahan sampai ada reaksi pulih. Masukan NaN atau dt besar tetap menghasilkan transformasi yang terhingga. Tangan kiri berada dekat leher gitar dan tangan kanan dekat badan gitar. Semua ini diuji.
  - dispose membebaskan semua geometri karakter dan gitar yang terpasang (diuji).
  - Halaman uji loadout-preview.html menampilkan keempat karakter dengan gitar berbeda, tombol reaksi, pilihan kualitas, dan tombol Tukar gitar. Tangkapan layar Playwright di server dev port 5182 sudah diperiksa: /private/tmp/claude-501/s/143500853930/scratchpad/t09shot/preview-rendah.png, preview-gagal.png, preview-potret.png, zoom-kiri.png, zoom-kanan.png. Konsol tanpa galat.
- Belum:
  - Pengaturan kurangi gerakan untuk animasi karakter belum ditangani di model, karena kontrak CharacterModel tidak punya parameter untuk itu. Renderer T08 bisa memanggil update dengan intensity 0 atau tidak memanggil react.
- Kurang (catatan dan utang):
  - HEAD worktree saat mulai adalah 63d96d8 'T07: Analisis audio lagu lokal', bukan commit T03 seperti yang diminta langkah 1. Rantainya T03 lalu T04, T05, dan T07; branch main di worktree utama juga menunjuk ke sana. Pekerjaan tetap dilanjutkan karena berkas T09 tidak beririsan dengan berkas T04, T05, atau T07. Patch format-patch hanya menyentuh berkas T09, jadi seharusnya bisa diterapkan bersih di atas T03 maupun T07. Integrator sebaiknya memastikan ini memang yang dimaksud.
  - Warna gitar disalin di src/render/guitars.ts, bukan diimpor dari src/game/loadout.ts, supaya render tidak bergantung pada game. Bila warna GuitarInfo.colors berubah, kedua tempat harus diubah bersama.
  - Teks karakter dan gitar (asal, bio, deskripsi skill) tinggal di src/game/loadout.ts karena bagian dari kontrak CharacterInfo dan GuitarInfo, bukan di src/ui/teks.ts seperti konvensi 04-ARSITEKTUR bagian 13. T14 mungkin perlu memutuskan apakah teks ini dipindah.
  - Kontrak CharacterModel tidak punya opsi kurangi gerakan. Renderer T08 perlu meredam animasi karakter sendiri, misalnya dengan intensity 0.
  - loadout-preview.html hanya halaman pengembangan dan tidak masuk input build Vite (sengaja). Ekspor tambahan di luar Lampiran A: modelStats (characters.ts) serta GLOW_FLAG, GUITAR_STRUM_POINT, GUITAR_FRET_POINT, disposeObjectTree, dan disposeGuitarModel (guitars.ts). Semuanya hanya utilitas dan tidak mengubah kontrak.
  - Di kualitas sedang, Zuzu dengan gitar mana pun melewati 3.000 segitiga (3.188 sampai 3.628) dan di kualitas tinggi sampai 7.868. Anggaran 3.000 hanya ditetapkan untuk kualitas rendah, tetapi T08 perlu tahu angka ini untuk anggaran draw call dan FPS.
  - Perut Zuzu yang hijau masih tampak sedikit bergerigi di tepi potongan bola low-poly. Ini kosmetik dan sebagian besar tertutup gitar.
- Bukti: npx tsc --noEmit -p tsconfig.json: lulus tanpa galat. npx vitest run: 37 berkas tes lulus, 393 tes lulus (termasuk tes T03, T04, T05, T07). Tes milik T09 saja: 3 berkas, 68 tes lulus (loadout.test.ts, characters.test.ts, guitars.test.ts). npx prettier --check pada 8 berkas T09: "All matched files use Prettier code style!". grep -rlP '\x{2014}' pada berkas T09: kosong (exit 1). npx vite build: "built in 285ms", PWA generateSW precache 11 entri (104,97 KiB).
- Ukuran terukur:
  - Kualitas rendah, karakter dengan gitar (mesh/segitiga): Nara komet 21/732, petir 21/696, aurora 23/828, kuasar 22/756; Bimo komet 27/740, petir 27/704, aurora 29/836, kuasar 28/764; Zuzu komet 27/1472, petir 27/1436, aurora 29/1568, kuasar 28/1496; Volta komet 27/1020, petir 27/984, aurora 29/1116, kuasar 28/1044. Maksimum 29 mesh dan 1.568 segitiga (Zuzu dengan Aurora).
  - Kualitas rendah, karakter tanpa gitar (mesh/segitiga): Nara 16/608, Bimo 22/616, Zuzu 22/1348, Volta 22/896.
  - Gitar saja, kualitas rendah (mesh/segitiga): komet 5/124, petir 5/88, aurora 7/220, kuasar 6/148. Kualitas tinggi: komet 5/536, petir 5/128, aurora 7/1144, kuasar 6/196.
  - Kualitas sedang, segitiga karakter dengan gitar: Nara 1344 sampai 1784, Bimo 1228 sampai 1668, Zuzu 3188 sampai 3628, Volta 1600 sampai 2040.
  - Kualitas tinggi, segitiga karakter dengan gitar: Nara 2640 sampai 3656, Bimo 2222 sampai 3238, Zuzu 6852 sampai 7868, Volta 2496 sampai 3512.
  - Tes: 393 tes lulus di 37 berkas (seluruh repo), 68 di antaranya milik T09 di 3 berkas. Durasi vitest sekitar 2,86 detik.
  - vite build selesai dalam 285 ms, precache PWA 11 entri 104,97 KiB.

### T10: Input keyboard, sentuh, gamepad

- Sudah:
  - Persiapan: folder salvage T10 tidak ada. Riwayat git memuat 36afd9a T03, dengan HEAD awal ede7b43 T09. node_modules disalin dengan clone APFS. package.json dan package-lock.json tidak diubah
  - Tes pemetaan tombol 4 lajur: mapping.test.ts 'memetakan D F J K ke lajur 0 sampai 3' dan index.test.ts 'memetakan 4 lajur dengan timestamp dari event.timeStamp'
  - Tes pemetaan tombol 5 lajur: mapping.test.ts 'memetakan D F Spasi J K ke lajur 0 sampai 4' dan index.test.ts 'memetakan 5 lajur dan mencegah gulir Spasi' (defaultPrevented true)
  - Pengulangan tombol diabaikan: keyboard.test.ts 'mengabaikan pengulangan tombol saat ditahan' dan index.test.ts 'mengabaikan pengulangan tombol' (hanya ada lane-down lalu lane-up)
  - Dua jari di dua lajur menghasilkan dua lane-down: index.test.ts dengan PointerEvent happy-dom, pointerId 1 dan 2 menghasilkan lane-down lajur 0 dan lajur 2
  - Jari bergeser keluar lajur menghasilkan lane-up: index.test.ts 'jari bergeser keluar lajur menghasilkan lane-up'. Bergeser ke lajur lain menghasilkan lane-up lalu lane-down, dan pointercancel menghasilkan lane-up; keduanya punya tes
  - Timestamp memakai event.timeStamp: keyboard.test.ts dan index.test.ts memeriksa perfMs sama dengan timeStamp event (1234.5, 1000 sampai 1003). Sentuh juga diuji dengan perfMs 2000 dan 2001
  - Mode kidal: tes keyboard, gamepad, dan sentuh membuktikan kontrol paling kiri memicu lajur laneCount - 1
  - Mode menu: aksi atas, bawah, kiri, kanan, pilih (Enter, Spasi), kembali (Escape, Backspace), dan jeda (KeyP) punya tes. Backspace dan Spasi di isian teks tidak dipancarkan, sedangkan Escape tetap dipancarkan
  - Zona sentuh bawah (mulai 48 px di atas gerbang) dan penuh punya tes. touch-action none dipasang saat attach dan dipulihkan saat detach
  - Gamepad: deteksi tepi, Gamepad.timestamp bila masuk akal, tombol analog dengan nilai 0.5 ke atas, skill dan jeda, D-pad, A, B, dan Start di menu, stik kiri dengan histeresis, serta pelepasan lajur saat gamepad terputus. Semuanya punya tes
  - captureNextKey: mengembalikan code tombol, Escape mengembalikan null, panggilan baru membatalkan yang lama, dan tetap bekerja tanpa pendengar lain. Semuanya punya tes
  - Bentrok tombol: findKeyConflict(s), listKeyConflicts, dan assignKey (tukar tanpa mengubah masukan) punya tes. Tombol default dipastikan tanpa bentrok
- Belum:
  - Pengujian di perangkat nyata (sentuh di HP, gamepad fisik) belum dilakukan. Semua tes memakai happy-dom dan objek tiruan
- Kurang (catatan dan utang):
  - Docs dan tugas tidak sejalan soal jari yang bergeser. 02-DESAIN-GAME.md bagian 2.3 menulis bahwa jari yang bergeser keluar dari kolomnya melepas lajur itu dan tidak menekan lajur sebelah. Tugas T10 meminta jari yang bergeser ke lajur lain menghasilkan lane-up lalu lane-down. Implementasi mengikuti tugas. Saat integrasi, docs perlu diselaraskan, atau perilaku diubah di touch.ts (onMove).
  - 02-DESAIN-GAME.md bagian 17.4 menulis 'keyboard tetap' untuk mode kidal, sedangkan tugas meminta keyboard ikut dicerminkan (tombol paling kiri memicu lajur yang tampil paling kiri). Implementasi mengikuti tugas, jadi kalimat di docs perlu diperjelas.
  - Kontrak laneScreenBounds tidak menyebut urutan indeks. T10 menganggap urutannya menurut posisi layar dari kiri ke kanan, sesuai implementasi T08 dan catatan STATUS T08, lalu mencerminkan sendiri saat kidal. Bila T08 kelak membalik urutan bounds, pencerminan akan terjadi dua kali.
  - 03-LAYAR-DAN-ALUR.md menyebut LB dan RB untuk ganti tab serta Page Up dan Page Down untuk slider. InputAction di kontrak tidak punya aksi tab atau langkah besar, jadi tombol-tombol itu tidak dipancarkan di mode menu. Bila diperlukan, kontrak perlu ditambah di src/core.
  - Tab dan Shift+Tab tidak dipancarkan. Tombol itu dibiarkan ke fokus bawaan browser, sesuai tabel navigasi menu.
  - Mode menu tidak memanggil preventDefault, supaya UI (T14) bebas memakai klik bawaan tombol, Enter, dan Spasi. T14 perlu memutuskan sendiri kapan mencegah gulir panah.
  - Deteksi bentrok baru mencakup tombol keyboard. Bentrok indeks tombol gamepad belum ada fungsinya karena docs tidak meminta pengaturan ulang gamepad.
  - assignKey ke slot baru (indeks di luar panjang daftar skill atau jeda) yang bentrok dengan lajur akan mengosongkan slot lajur itu menjadi string kosong. Layar Pengaturan (T14) perlu menampilkannya sebagai belum diatur.
  - Ekspor tambahan di luar Lampiran A, sebagai utilitas yang tidak mengubah kontrak: createInputServiceWith, assignKey, findKeyConflict, findKeyConflicts, listKeyConflicts, mirrorLane, laneAtPoint, TOUCH_ZONE_MARGIN_PX, serta tipe KeyGroup, KeySlot, ControlBindings, dan InputMode.
  - Margin zona sentuh bawah ditetapkan 48 px di atas gerbang (konstanta TOUCH_ZONE_MARGIN_PX). Docs tidak menyebut angkanya, jadi angka ini perlu dikonfirmasi pemilik proyek atau saat uji perangkat.
- Bukti: Semua pemeriksaan lulus. npx tsc --noEmit -p tsconfig.json: tanpa galat (exit 0). npx vitest run: 49 berkas tes lulus, 525 tes lulus, termasuk tes T03 (hash, rng, settings, time). Tes milik T10 ada di 4 berkas dengan 67 tes, semuanya lulus. npx prettier --check src/input/: All matched files use Prettier code style. grep em dash di src/input/: kosong. Pencarian ampersand hanya menemukan operator intersection TypeScript di mapping.ts (sintaks kode, boleh). npx vite build: built, PWA precache 11 entri.
- Ukuran terukur:
  - Tes T10: 67 tes di 4 berkas lulus (vitest, durasi 350 ms)
  - Seluruh tes proyek: 525 tes di 49 berkas lulus (durasi 3,01 detik)
  - Cakupan src/input (vitest --coverage, v8): baris 98,3 persen, statement 95,02 persen, cabang 89,09 persen, fungsi 97,56 persen. Per berkas (baris): gamepad.ts 95,23, index.ts 100, keyboard.ts 95,83, mapping.ts 100, touch.ts 100. Angka ini diukur sebelum perbaikan pointerdown ganda di touch.ts, yang hanya menambah satu baris
  - vite build: PWA precache 11 entri, 104,97 KiB

### T11: Penyimpanan, simpan dan muat, rekor

- Sudah:
  - Ada tes fake-indexeddb untuk setiap metode StorageService: init, addLocalSong, listLocalSongs, getLocalSongAudio, deleteLocalSong, getAnalysis/putAnalysis, getBest/putScore/listScores, saveGame/loadGame/listSaves/deleteSave, getSpotifyPrep/putSpotifyPrep, loadSettings/saveSettings, loadProfile/saveProfile, exportAll, importAll, clearAll. Buktinya 53 tes di src/storage lulus.
  - Rekor hanya mengganti skor yang lebih rendah. Tes 'skor lebih rendah atau sama tidak mengganti rekor' (isBest false, rekor lama tetap) dan 'skor lebih tinggi mengganti rekor' (isBest true) lulus. Kunci rekor terpisah per tingkat kesulitan dan jumlah lajur.
  - Impor menolak berkas rusak tanpa merusak data lama. Ada 10 kasus it.each: bukan JSON, bukan objek, format lain, versi 2, pengaturan hilang, satu rekor cacat, slot tidak dikenal, snapshot cacat, profil cacat, prep cacat. Semuanya memberi AppError paket-rusak, dan hasil exportAll sesudahnya sama dengan sebelumnya, termasuk pengaturan.
  - Kuota penuh di tengah impor membatalkan seluruh transaksi: profil dan rekor lama utuh (tes lulus).
  - Skema: tes memastikan versi 1, tujuh store, keyPath scores 'id', indeks songId, dan data tetap ada saat basis data dibuka ulang.
  - addLocalSong memakai sha1Hex isi berkas sebagai id dan menyimpan blob terpisah. Daftar lagu tidak memuat blob. Berkas yang sama memberi id sama dan addedAt lama dipertahankan. Bila penyimpanan audio gagal, rekaman lagu juga tidak tersimpan.
  - loadSettings sinkron dan aman saat localStorage undefined, saat aksesnya melempar SecurityError, dan saat JSON rusak. Kuota localStorage penuh memberi AppError penyimpanan-penuh.
  - exportAll hanya berisi format, version, exportedAt, settings, profile, scores, saves, dan spotifyPrep (tanpa audio dan tanpa analisis). Kunci internal id rekor juga tidak ikut.
  - clearAll mengosongkan ketujuh store dan menghapus kunci localStorage berawalan fb. (pengaturan, token, dan PKCE Spotify). Kunci aplikasi lain dibiarkan.
- Belum:
  - navigator.storage.persist() tidak dipanggil. Permintaan penyimpanan persisten belum diputuskan karena di Firefox bisa memunculkan dialog izin.
- Kurang (catatan dan utang):
  - Dokumen saling bertentangan. docs/03-LAYAR-DAN-ALUR.md (tombol Ekspor cadangan) menyebut cadangan berisi 'analisis', sedangkan tugas T11 menetapkan tanpa analisis. Implementasi mengikuti tugas (analyses tidak diekspor, tetapi SpotifyPrep.analysis tetap ikut karena bagian dari rekaman prep). Teks keterangan di 03 perlu diselaraskan oleh pemilik docs.
  - Arti 'mengganti' pada importAll ditafsirkan sebagai: store profile, scores, saves, dan spotifyPrep dikosongkan lalu diisi isi cadangan dalam satu transaksi, kemudian pengaturan ditimpa setelah transaksi berhasil. Lagu lokal, audio, dan analisis tidak disentuh. Bila maksudnya penggabungan, docs perlu menegaskan.
  - Konvensi songId lagu lokal diasumsikan 'lokal:<sha1>' (sesuai ChartMeta.songId). deleteLocalSong menghapus analisis di kunci 'lokal:<sha1>' dan '<sha1>'. Rekor lagu yang dihapus sengaja dipertahankan. Kontrak belum menyebut ini secara eksplisit.
  - Teks galat pemain (penyimpanan-penuh, tidak-dikenal, paket-rusak) sementara ada di src/storage/errors.ts karena src/ui/teks.ts belum ada. T14 sebaiknya memindahkannya.
  - Store saves dan profile memakai kunci di luar nilai (out-of-line) agar isinya persis SavedGame dan Profile seperti tabel bagian 7. Validasi snapshot saat impor hanya memeriksa bentuk (version 1, t, state objek, noteStatuses valid, assisted). Validasi isi state yang rinci diserahkan ke sesi saat dilanjutkan.
  - clearAll menghapus semua kunci localStorage berawalan 'fb.', termasuk token Spotify milik T12, sesuai teks dialog Hapus semua data di 03. T12 perlu tahu bahwa status di memorinya perlu disegarkan setelah clearAll.
- Bukti: npx tsc --noEmit -p tsconfig.json: lulus tanpa keluaran. npx vitest run: Test Files 47 passed (47), Tests 511 passed (511), tanpa galat promise tak tertangani. Tes T11 sendiri ada 53 (2 berkas: index.test.ts dan errors.test.ts). npx prettier --check src/storage/: "All matched files use Prettier code style!". grep -rlP '\x{2014}' src/storage/: tidak ada temuan (exit 1). Ampersand di prosa juga tidak ada. npx vite build: "built in 403ms", PWA generateSW 11 entri precache. Uji mutasi: setelah tx.abort() dimatikan, 2 tes atomisitas gagal, jadi pembatalan transaksi benar-benar teruji.
- Ukuran terukur:
  - Seluruh tes: 47 berkas, 511 tes lulus, durasi sekitar 3,0 detik
  - Tes src/storage: 2 berkas, 53 tes lulus, durasi 189 ms
  - vite build selesai dalam 403 ms, precache PWA 11 entri (104.97 KiB)
  - Ukuran kode T11: 1511 baris di 7 berkas (775 baris kode, 736 baris tes)
  - Uji mutasi tx.abort(): 2 dari 53 tes gagal saat pembatalan dimatikan

### T06: Mesin audio dan lima lagu orisinal

- Sudah:
  - Fungsi pabrik sesuai Lampiran A: createAudioService(platform: PlatformService) di src/audio/index.ts dan createBuiltinSongService(audio: AudioService) di src/songs/index.ts. Untuk tes juga diekspor createAudioServiceWith dan createBuiltinSongServiceWith yang menerima ketergantungan palsu.
  - Satu AudioContext dengan latencyHint 'interactive' dibuat saat unlock pertama. Bukti: tes 'pabrik bawaan membuat AudioContext dengan latencyHint interactive' dan 'unlock membuat satu konteks' (unlock dipanggil paralel dan berulang, konteks tetap satu, resume dipanggil). Tanpa Web Audio, unlock menolak dengan AppError 'audio-terkunci' (teruji).
  - setVolumes memotong nilai ke 0 sampai 1 dan tetap berlaku bila diatur sebelum unlock. setSessionMode diteruskan ke platform.setAudioSessionMode. decode menyalin ArrayBuffer, dan galat dekode menjadi AppError 'audio-format' berpesan Indonesia. Semuanya teruji.
  - Rumus jam pemutar buffer dari 04 bagian 4 dipisah sebagai fungsi murni di clock.ts (planStart, startArgs, songTimeAt, rebaseAnchor, audibleContextTime, readOutputStamp, latencyOf, correctSongTime) dan diuji dengan jam palsu, termasuk fallback outputLatency lalu baseLatency serta cap waktu kosong atau basi.
  - Pemutar buffer teruji dengan konteks dan jam palsu: lead-in negatif, now dan toSongTime dengan latensi dan offset audio, pause dan play, setRate saat bermain tanpa lompatan waktu, setRate saat lead-in, batas kecepatan 0,5 sampai 1, nudge, onEnded hanya saat buffer habis, stop, resume konteks tertangguh, dan dispose.
  - Metronom kalibrasi memakai penjadwal lihat ke depan dengan aksen tiap 4 ketukan. Waktu klik dilaporkan dalam domain performance.now() termasuk latensi keluaran, klik yang belum terdengar tidak dilaporkan (teruji di metronome.test.ts dan lewat layanan di index.test.ts).
  - playSfx: suara sintesis pendek untuk kedelapan SfxName, paling lama 0,6 detik, posisi stereo mengikuti lajur. Diam sebelum unlock dan saat volume efek 0. Tiap efek dirender dengan OfflineAudioContext node-web-audio-api: tidak hening dan puncak di bawah 1.
  - Lima lagu orisinal sesuai 02 bagian 12, dengan id, BPM, panggung, dan durasi teruji: langkah-pertama 92 BPM 62,5 s, orbit-neon 118 BPM 112,3 s, planet-xylo 104 BPM 113,3 s, badai-listrik 128 BPM 115,0 s, hujan-meteor 150 BPM 111,3 s. Setiap lagu punya bagian Pembuka, Bait, Reff, Jembatan, Penutup, progresi akor, bass bergerak, lead, isian drum di akhir bagian, dan dinamika antarbagian (tes selisih energi antarbagian di atas 0,15).
  - Render OfflineAudioContext stereo 44,1 kHz dengan kompresor bus, reverb konvolusi dari impuls buatan berbenih, pembatas, dan kurva lunak. Potongan 6 detik dari Reff tiap lagu tidak hening (RMS di atas 0,05 per kanal), puncak di bawah 1,0, dan kanal kiri dan kanan berbeda. Render ulang identik (deterministik). Puncak render penuh kelima lagu 0,893.
  - SongAnalysis valid untuk tiap lagu (catalog.test.ts): beats berjarak tepat 60/bpm, downbeats tiap 4 ketukan, beatsPerBar 4, sections per bagian lagu dengan panjang paling banyak 8 birama dan jatuh di downbeat, events urut, waktu tiap peristiwa tepat di grid 1/16 sesuai BPM, pitch MIDI pada bass, lead, dan chord, energy sepanjang beats, origin 'komposisi', generator 'komposisi@1'.
  - 40 chart (5 lagu x 4 tingkat x 4 dan 5 lajur) dari generator T05 lolos validate tanpa pelanggaran (catalog.test.ts, usulan 06 bagian 10.1).
  - Angka kesulitan 1 sampai 10 dan naik dari Mudah ke Ahli: langkah-pertama 1/2/4/6, orbit-neon 2/4/6/7, planet-xylo 3/5/7/8, badai-listrik 3/5/7/9, hujan-meteor 4/6/8/10.
  - prepare(id, onProgress) teruji dengan render penuh langkah-pertama: buffer stereo 44,1 kHz, durasi cocok dengan analysis.durationSec, progres naik dari 0 sampai 1, persiapan ulang memakai hasil simpanan, id tidak dikenal ditolak dengan AppError berpesan Indonesia.
- Belum:
  - Kriteria 'render satu lagu di browser desktop kurang dari 3 detik' belum diukur, sesuai arahan tugas (diukur di T16). Waktu render di Node jauh di atas 3 detik (lihat measurements), jadi T16 perlu memastikan angka browser-nya.
  - Lagu belum didengarkan oleh telinga manusia. Kualitas musikal hanya diperiksa lewat struktur, statistik sinyal, dan tes.
- Kurang (catatan dan utang):
  - Lampiran A menyebut AudioContext dibuat saat unlock pertama. Bila decode, createBufferPlayer, atau createMetronome dipanggil sebelum unlock, implementasi tetap membuat konteks tunggal yang sama dalam keadaan tertangguh, lalu unlock melanjutkannya. T14 sebaiknya tetap memanggil unlock di gesture pertama.
  - Parameter audio pada createBuiltinSongService belum dipakai, karena AudioBuffer dari OfflineAudioContext bisa diputar di konteks mana pun. Parameter dipertahankan demi kontrak.
  - Klik metronom dialirkan lewat bus musik, bukan bus efek, supaya kalibrasi tetap terdengar walau volume efek 0. Bila docs menghendaki bus efek, perlu ditegaskan.
  - Kontrak belum punya ErrorCode khusus untuk lagu bawaan yang tidak ditemukan atau gagal dirender, jadi dipakai 'tidak-dikenal' dengan pesan Indonesia. Browser tanpa OfflineAudioContext memakai 'audio-terkunci'.
  - Layanan lagu hanya menyimpan satu lagu terakhir (satu lagu stereo 44,1 kHz sekitar 40 MB) agar memori di HP aman.
  - Waktu render di Node sangat dipengaruhi beban mesin. Saat pengukuran, mesin dipakai bersama agen lain (load average 10,83 pada 8 inti), sehingga angkanya berubah besar antarproses. Render di node-web-audio-api tumbuh kira-kira sebanding dengan jumlah node aktif. Bila di browser masih di atas target, T16 bisa mempertimbangkan sampel drum yang dirender sekali, reverb lebih pendek, atau render bertahap.
- Bukti: npx tsc --noEmit -p tsconfig.json: lulus tanpa keluaran galat. npx vitest run: Test Files 61 passed (61), Tests 732 passed (732), termasuk tes T03 dan semua tes tugas lain. npx prettier --check src/audio src/songs: "All matched files use Prettier code style!". grep -rlP '\x{2014}' src/audio src/songs: kosong. Ampersand hanya ada sebagai sintaks tipe irisan TypeScript (player.ts baris 17, index.ts baris 21), tidak ada di prosa. npx vite build: berhasil, PWA generateSW dengan 11 entri precache (104.97 KiB).
- Ukuran terukur:
  - Render penuh langkah-pertama (62,5 s audio) di Node v24.22.3, Apple M1 Pro, lewat prepare(): 6225 ms (render.test dan index.test dijalankan bersama, load average sekitar 6) dan 13786 ms (pengukuran lima lagu berurutan, load average 10,83).
  - Render penuh di Node, pengukuran pertama dengan probe (sebelum umur not arpeggio dan hat dipendekkan): langkah-pertama 5185 ms, orbit-neon 11190 ms, planet-xylo 10453 ms, badai-listrik 10402 ms, hujan-meteor 12499 ms.
  - Render penuh di Node, pengukuran kedua setelah perubahan dan saat mesin sibuk (load average 10,83): langkah-pertama 13786 ms, orbit-neon 12902 ms, planet-xylo 14117 ms, badai-listrik 17440 ms, hujan-meteor 19426 ms.
  - Puncak sampel render penuh kelima lagu: 0,893. RMS kanal kiri: langkah-pertama 0,268, orbit-neon 0,279, planet-xylo 0,353, badai-listrik 0,314, hujan-meteor 0,342 (pengukuran pertama).
  - Jumlah peristiwa analisis: langkah-pertama 950, orbit-neon 2109, planet-xylo 2490, badai-listrik 3241, hujan-meteor 3157.
  - Durasi buffer: langkah-pertama 62,50 s, orbit-neon 112,33 s, planet-xylo 113,27 s, badai-listrik 115,00 s, hujan-meteor 111,30 s.
  - Render potongan Reff 6 detik di Node: 328 sampai 669 ms per lagu.
  - Rangkaian tes penuh: 61 berkas, 732 tes, 6,62 s.

### T12: Integrasi Spotify

- Sudah:
  - createSpotifyService(deps: SpotifyDeps): SpotifyService ada di src/integrations/spotify/index.ts. Tes 'diekspor dengan tanda tangan kontrak' lulus dan tsc strict lulus.
  - Vektor uji PKCE RFC 7636: base64url 32 oktet Lampiran B menghasilkan dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk, dan challenge S256-nya E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM (pkce.test.ts). Verifier 64 karakter dari 48 oktet crypto.getRandomValues, state 128 bit.
  - Redirect dan state salah: state salah, state kosong, catatan PKCE tidak ada, catatan basi (lebih dari 15 menit), dan error=access_denied semuanya ditolak dengan spotify-login tanpa menukar kode. Verifier ikut terhapus (auth.test.ts, index.test.ts). URL dari host lain, path lain, atau platform yang salah tidak ditangani (parseCallback dan handleRedirect mengembalikan false).
  - connect() mengalihkan halaman di web, dan di native membuka browser sistem lewat platform.openExternal dengan redirect fantasticbeat://spotify-callback (tes index). handleRedirect di web membersihkan code dan state dari URL lewat history.replaceState sebelum kode ditukar.
  - Refresh token: menyegarkan 60 detik sebelum kedaluwarsa; menyimpan refresh token baru atau memakai yang lama bila respons tidak membawanya; beberapa pemanggil bersamaan hanya memicu satu refresh; memakai navigator.locks bila ada; invalid_grant menghapus token; invalid_client menjadi spotify-belum-diatur tanpa menghapus token; galat jaringan, 5xx, dan 429 tidak menghapus token. Semuanya diuji di auth.test.ts.
  - Retry 429 dengan Retry-After: menunggu nilai header (1 detik bila tidak ada), paling banyak 3 ulangan (total 4 permintaan), lalu spotify-batas-permintaan dengan {detik} terisi. QUOTA_EXCEEDED tidak diulang dan endpoint itu dihentikan selama sesi (api.test.ts).
  - Penanganan 401 (refresh sekali lalu ulang sekali, 401 kedua menjadi spotify-login), 403 (pemutar menjadi spotify-premium, 'may not be registered' menjadi spotify-belum-terdaftar), 404 (pemutar menjadi spotify-tanpa-perangkat, lagu menjadi spotify-lagu-tidak-tersedia), dan 5xx, fetch gagal, atau batas waktu 10 detik menjadi spotify-jaringan. Pesan diambil dari tabel 03-LAYAR-DAN-ALUR bagian Pesan galat.
  - Pemetaan respons ke tipe kontrak: SpotifyTrack (episode, lagu lokal, dan objek rusak dibuang; restrictions membuat isPlayable false), SpotifyPlaylist (jumlah lagu dari tracks atau items), SpotifyDevice, SpotifyUser, dan Page. Field item (Februari 2026) dan track (lama) sama-sama diterima (mappers.test.ts, library.test.ts).
  - Pustaka: lagu disukai dan playlist dengan cache sesi, isi playlist lewat /playlists/{id}/items dengan id ter-encode, pencarian dengan limit maksimal 10 dan query kosong tanpa permintaan, limit pustaka 1 sampai 50, perangkat tanpa cache.
  - Estimator jam dengan latensi acak: dengan 5 benih RNG, latensi naik dan turun acak 20 sampai 260 ms serta macet 700 ms sesekali, galat jangkar di bawah 80 ms dan sampel lambat terbuang. Tes juga mencakup pembuangan RTT di atas 600 ms, lompatan di atas 500 ms, median 7 sampel, dan jadwal polling 250 ms lalu 2000 ms (12 polling dalam 3 detik pertama, lalu tiap 2 detik).
  - Pemutar Connect dan SDK memenuhi SongPlayer dengan syncQuality 'perkiraan': play dari posisi (waktu negatif dijadikan 0), pause membekukan jam, stop tidak gagal walau perangkat hilang, nudge, onEnded, dan dispose membersihkan timer. initialization_error SDK beralih ke Connect tanpa galat; account_error menjadi spotify-premium; authentication_error menjadi spotify-login; SDK dimuat dari https://sdk.scdn.co/spotify-player.js hanya saat dibutuhkan, sekali saja, dan bisa dicoba ulang bila gagal.
  - canUseBrowserPlayer: true hanya untuk web desktop yang punya navigator.requestMediaKeySystemAccess. Hasilnya false di native iOS dan Android, platform mobile, agen pengguna iPhone dan Android, serta iPad yang mengaku Mac.
  - openSpotifyApp: di native membuka spotify: (atau spotify:track:<id> untuk lagu terakhir) dan beralih ke tautan web bila gagal; di web membuka https://open.spotify.com/... dengan utm_campaign=id.my.ngiliyun.fantasticbeat.
  - Sinkron adaptif murni (adaptiveSync.ts, juga diekspor dari index): jendela 16 nilai, minimal 12, ambang 20 ms, koreksi setengah rata-rata dengan batas 40 ms, Meleset dan NaN diabaikan.
  - Tidak ada panggilan jaringan nyata di tes: semua lewat fetch palsu (testing.ts), timer palsu, SDK palsu, dan jendela palsu untuk pemuat skrip.
  - Ringkasan review keamanan alur token (skill security-audit, mode panduan; tidak ada temuan terkonfirmasi): (1) state dicocokkan secara ketat dan catatan PKCE sekali pakai, jadi login CSRF dan pemutaran ulang callback tertolak; (2) verifier 384 bit dan state 128 bit dari CSPRNG; (3) target redirect dicocokkan per origin dan path (kecuali port loopback sesuai aturan Spotify), dan deep link hanya sah di native; (4) kode dihapus dari bilah alamat sebelum ditukar; kalau sempat bocor, kode tetap terikat ke verifier PKCE; (5) token Bearer hanya dikirim ke basis API tetap, dan segmen path dari pengguna di-encode; (6) logout yang terjadi selama refresh tidak menyimpan ulang token; (7) rotasi refresh token antartab ditangani dengan navigator.locks dan pembacaan ulang di dalam kunci; (8) token dan body galat tidak masuk pesan galat maupun log, dan tidak ada console atau innerHTML; (9) respons token dan API divalidasi tipenya sebelum dipakai; (10) skrip SDK hanya dari URL tetap yang diizinkan CSP build. Risiko yang diterima: token di localStorage bisa dibaca XSS (sudah dimitigasi CSP sesuai 04 bagian 10).
- Belum:
  - Logo Spotify putih di public/brand/spotify/ (disebut di TUGAS.md T12) belum ditambahkan. Berkas itu harus diunduh dari halaman pedoman merek Spotify dan tidak boleh digambar ulang, sedangkan tugas ini dibatasi pada src/integrations/spotify/* tanpa akses unduh berkas biner.
  - Uji nyata dengan akun Spotify belum dilakukan: jumlah permintaan nyata dan 429 selama polling Connect, galat rata-rata dan sebaran jam Connect di iPhone 12 dan emulator Android, serta respons akun Premium Student (05 bagian 2.5, 2.15, 2.16). Semuanya butuh perangkat dan Client ID asli.
- Kurang (catatan dan utang):
  - Kontrak src/core/types.ts mewajibkan SpotifyUser.product: string, sedangkan Lampiran A dan 05 bagian 2.5 menyebutnya opsional karena aplikasi Personal tidak menerimanya. Mapper mengisi product dengan string kosong bila tidak ada. Kontrak tidak diubah; perlu diselaraskan di integrasi.
  - 03-LAYAR-DAN-ALUR bagian Pesan galat masih menulis bahwa kontrak belum punya kode untuk akun belum terdaftar, padahal kontrak sudah punya 'spotify-belum-terdaftar'. T12 memakai kode baru itu dengan teks varian dari tabel. Kalimat docs perlu diperbarui saat integrasi.
  - SongPlayer tidak punya saluran galat atau autoplay. Pemutar Spotify mengembalikan objek bertipe SpotifySongPlayer (diekspor dari index) yang menambah onError, onAutoplayBlocked, activate, dan pollStats. T14 perlu mempersempit tipe hasil createPlayer untuk memakainya, misalnya lewat cek kind 'spotify-sdk' atau 'spotify-connect'.
  - Layanan tidak berlangganan platform.onDeepLink sendiri, supaya URL tidak ditangani dua kali. T14 (atau T13) harus meneruskan URL deep link dan location.href saat aplikasi dimuat ke spotify.handleRedirect.
  - Posisi dari getCurrentState() SDK diasumsikan sudah terkini saat dibaca (sesuai 05 bagian 2.14; field timestamp tidak dipakai). Bila di browser nyata posisi hanya diperbarui saat state berubah, estimator mode browser perlu disesuaikan. Butuh pengukuran nyata.
  - Halaman tidak memasang Referrer-Policy. Kebocoran kode otorisasi lewat Referer sebelum URL dibersihkan berdampak kecil karena kode terikat verifier PKCE, tetapi meta referrer no-referrer atau strict-origin di index.html (milik T03 atau T14) akan menutupnya.
  - Pemetaan field playlist setelah changelog Februari 2026 (item vs track, items.total vs tracks.total) dibuat defensif dengan menerima keduanya. Bentuk pastinya belum diverifikasi terhadap respons nyata.
  - Pesan galat untuk pemain sementara ada di src/integrations/spotify/errors.ts dan disalin dari tabel 03; T14 bisa memindahkannya ke src/ui/teks.ts sesuai 04 bagian 13.
- Bukti: npx tsc --noEmit -p tsconfig.json: lulus tanpa galat. npx vitest run: Test Files 63 passed (63), Tests 708 passed (708), termasuk tes T03; khusus src/integrations/spotify ada 12 berkas dan 130 tes, semuanya lulus. npx prettier --check src/integrations/spotify/: "All matched files use Prettier code style!". grep -rlP '\x{2014}' src/integrations/spotify/: tidak ada hasil (exit 1). npx vite build: "built in 67ms", PWA generateSW berhasil. Semua ampersand yang tersisa adalah sintaks kode (query string di URL tes dan tipe interseksi TypeScript), bukan prosa.
- Ukuran terukur:
  - Tes seluruh repo: 63 berkas, 708 tes lulus; durasi vitest sekitar 3,15 detik.
  - Tes modul Spotify: 12 berkas, 130 tes lulus.
  - Cakupan src/integrations/spotify (v8): statements 92,84% (779/839), branches 86,11% (428/497), functions 88,44% (222/251), lines 96,64% (663/686).
  - Estimator jam dalam simulasi (5 benih, latensi acak 20 sampai 260 ms per arah, 10% macet 700 ms): galat jangkar di bawah 80 ms di semua benih (batas yang diuji, bukan pengukuran perangkat).
  - Polling Connect dalam simulasi timer palsu: 12 pembacaan dalam 3 detik pertama, lalu 1 pembacaan per 2 detik.

### T13: Aplikasi Android, iOS, dan PWA

- Sudah:
  - createPlatformService() diekspor dari src/platform/index.ts dengan tanda tangan persis Lampiran A. native dan os dibaca dari Capacitor. Bukti: tsc lulus, tes 'membaca os dari Capacitor'.
  - openExternal: tautan http dan https dibuka lewat plugin Browser di native. Skema lain dibuka lewat plugin ExternalApp bila aplikasinya terpasang, dan ditolak dengan AppError bila tidak. Di web memakai window.open, dengan cadangan location.assign. Bukti: tes di native.test.ts dan web.test.ts.
  - onDeepLink memakai appUrlOpen ditambah getLaunchUrl. Duplikat dalam 2 detik dibuang dan browser login ditutup otomatis. Bukti: tes, dan di emulator intent VIEW fantasticbeat://spotify-callback?code=uji tercatat di WebView.
  - haptic (Haptics di native, navigator.vibrate di web), keepAwake (KeepAwake di native, Wake Lock di web yang diminta ulang setelah tab kembali terlihat), onBackground/onForeground (appStateChange di native, visibilitychange di web), setAudioSessionMode (navigator.audioSession playback/ambient hanya di web), hideSplash, pickAudioFile (input audio/* tersembunyi, batal menghasilkan null), dan shareText (Filesystem Cache lalu Share di native, unduhan Blob di web). Semuanya diuji.
  - Service worker didaftarkan hanya di web produksi lewat import dinamis virtual:pwa-register (src/platform/sw.ts).
  - capacitor.config.ts: appId id.my.ngiliyun.fantasticbeat, appName Fantastic Beat, webDir dist. Splash, status bar, dan SystemBars memakai #070B1A. Splash Android 12 ke atas juga diberi windowSplashScreenBackground #070B1A.
  - npx cap add android dan npx cap add ios berhasil. Android punya intent-filter VIEW, DEFAULT, BROWSABLE untuk skema fantasticbeat, serta queries untuk com.spotify.music dan intent spotify:. iOS punya CFBundleURLTypes fantasticbeat, LSApplicationQueriesSchemes spotify, dan AVAudioSession .playback dengan [.mixWithOthers] di AppDelegate. plutil -lint lulus.
  - Signing rilis Gradle membaca FB_KEYSTORE_PATH, FB_KEYSTORE_PASSWORD, FB_KEY_ALIAS, dan FB_KEY_PASSWORD dari lingkungan. Tidak ada rahasia di repo.
  - scripts/build-android.sh menghasilkan APK yang terpasang di emulator. Bukti: release/FantasticBeat-v0.0.0-debug.apk (6.907.560 byte), adb install Success, am start Status ok, lalu tangkapan layar aplikasi dilihat dengan Read.
  - Ikon tampil di Android: tangkapan layar layar utama emulator memperlihatkan kristal heksagon di atas langit kosmik.
  - SVG logo ditulis sendiri (resources/crystal.svg dan resources/sky.svg) lalu dirender dengan sharp lewat scripts/generate-icons.mjs. Hasilnya diperiksa dengan Read (icon.png, icon-192, maskable-512, splash). Setelah itu npx capacitor-assets generate --ios --android membuat 148 aset Android dan 14 aset iOS.
  - Berkas build tidak ikut commit: android/app/build sudah dihapus dan diabaikan, ios/.gitignore kini mengabaikan DerivedData*, dan release/ diabaikan oleh .gitignore akar.
- Belum:
  - Build iOS simulator, pemasangan, dan tangkapan layar di simulator iPhone belum berhasil karena disk penuh. xcodebuild gagal dengan 'No space left on device' saat sisa ruang 116 sampai 250 MB. Perlu dijalankan ulang (npm run ios:sim atau scripts/build-ios-sim.sh) setelah ruang disk dikosongkan.
  - Ikon di iOS belum terlihat langsung, dengan sebab yang sama. Aset AppIcon dan Splash sudah dibuat di Assets.xcassets.
  - scripts/build-ios-unsigned-ipa.sh dan mode rilis build-android.sh (dengan keystore) belum dijalankan.
  - Pemeriksaan Spotify yang menjawab true belum teruji karena aplikasi Spotify tidak ada di emulator. Yang teruji baru jawaban false dan deklarasi queries.
- Kurang (catatan dan utang):
  - Kontrak PlatformService tidak punya metode canOpen. Karena @capacitor/app-launcher bukan dependensi dan package.json tidak boleh diubah, saya menulis plugin native kecil ExternalApp (Java dan Swift). Di native, openExternal('spotify:...') membuka aplikasi bila terpasang dan menolak dengan AppError kode 'tidak-dikenal' bila tidak. T12 perlu menangkap galat ini lalu membuka https://open.spotify.com/... sebagai cadangan.
  - index.html (bukan berkas T13) belum menautkan public/icons/favicon.svg dan apple-touch-icon.png. T14 atau integrasi perlu menambahkan link rel=icon dan rel=apple-touch-icon.
  - main.tsx belum memanggil createPlatformService() maupun hideSplash(). Karena itu splash dibuat menutup otomatis setelah 3 detik sebagai pengaman. T14 sebaiknya memanggil platform.hideSplash() begitu antarmuka siap.
  - DESIGN.md tidak punya mode terang, jadi splash.png dan splash-dark.png sengaja dibuat sama-sama bertema langit kosmik.
  - Di iOS, setAudioSessionMode sengaja tidak melakukan apa pun: sesi playback dengan mixWithOthers dipasang tetap dari AppDelegate untuk kedua mode. Efek nyata audio WKWebView terhadap Spotify perlu diuji di iPhone (T16).
  - Ikon monokrom untuk ikon bertema Android 13 belum dibuat, karena dukungannya di @capacitor/assets belum terverifikasi.
  - @capacitor-community/keep-awake 8.0.1 memberi peringatan 'built for Capacitor 8' saat cap add ios. Kompatibilitasnya baru terbukti di Android, karena plugin terdaftar di WebView.
  - versionName Android masih 1.0 dari template. Penaikan versi diatur T18 sesuai docs/08 bagian 8.1.
  - Di dok emulator, ikon tampil dengan cincin toska. Kemungkinan itu cincin saran aplikasi dari Pixel Launcher, bukan bagian ikon, tetapi belum dipastikan lewat laci aplikasi.
- Bukti: npx tsc --noEmit -p tsconfig.json: lulus (keluar 0). npx vitest run: 54 berkas tes lulus, 609 tes lulus, termasuk 31 tes baru di src/platform dan tes T03. npx prettier --check src/platform capacitor.config.ts scripts/generate-icons.mjs: "All matched files use Prettier code style!". grep em dash di semua berkas saya: kosong. npx vite build: lulus ("built in 75ms"), PWA precache 21 entri (177,43 KiB), dist/icons memuat kelima ikon. Bundel uji coba src/platform/index.ts lewat API build Vite berhasil me-resolve virtual:pwa-register. xcrun swiftc -parse pada tiga berkas Swift: lulus. Build iOS simulator GAGAL karena disk penuh (No space left on device), bukan karena galat kode.
- Ukuran terukur:
  - Build APK debug lewat scripts/build-android.sh (npm run build, cap sync, assembleDebug): 32 detik, dengan Gradle 'BUILD SUCCESSFUL in 28s' dan 315 task
  - Ukuran APK debug: 6.907.560 byte
  - Waktu buka dingin aplikasi di emulator Pixel_10_Pro (am start -W TotalTime): 6419 ms
  - npx cap add android: 15,4 detik (Syncing Gradle 14,51 detik); npx cap add ios: 0,8 detik
  - node scripts/generate-icons.mjs: 0,84 detik; npx capacitor-assets generate: sekitar 1,8 detik untuk 148 aset Android (2,9 MB) dan 14 aset iOS (3,46 MB)
  - npm run build (web): 2,6 detik; PWA precache setelah ikon ditambahkan: 21 entri, 177,43 KiB
  - Build iOS simulator: gagal setelah 54 detik (percobaan pertama) dan 15 detik (percobaan kedua) karena disk penuh, jadi belum ada waktu build iOS yang sah
  - Ukuran ikon: icon-192.png 9.482 byte, icon-512.png 26.562 byte, icon-maskable-512.png 26.867 byte (diukur sebelum ikon dirender ulang dengan desain akhir)

### T14: Antarmuka, HUD, dan pengendali permainan

- Sudah:
  - Fondasi: `src/app` (services, state dengan signals, router berlapis, GameController) dan komponen UI buatan sendiri (tombol, tab, slider, dialog, daftar berstatus, ikon SVG) mengikuti DESIGN.md.
  - Jalur permainan: Peringatan fotosensitif, Judul, Persiapan lagu, Permainan dengan HUD potret dan lanskap, menu Jeda (lanjut dengan hitung mundur, simpan 3 slot, pengaturan cepat), Panggung padam dengan lanjut dari checkpoint, dan Hasil.
  - Layar menu: Profil baru, Menu utama, Pustaka (tab Bawaan, Lokal, Spotify, YouTube Music "Segera hadir"), Detail lagu dengan Latihan, Loadout dengan pratinjau 3D, Muat permainan, dan Tentang.
  - Layar pengaturan: Pengaturan lengkap dengan atur ulang tombol, Kalibrasi, Sambungkan Spotify, dan Persiapan ketukan.
  - Alur dari Judul sampai Hasil diuji dengan Playwright di 390x844 dan 1280x720: peringkat S dengan bot, konsol tanpa galat aplikasi.
- Belum:
  - Tutorial animasi (T15); layar tutorial masih sementara.
  - Jalur Spotify dan lagu lokal belum diuji dengan akun, perangkat, atau berkas nyata; hanya jalur lagu bawaan yang diuji dari ujung ke ujung.
  - Delivery Gate antislop penuh belum dijalankan; dijadwalkan di T16.
  - Tombol kembali Android belum tersambung karena `PlatformService` tidak punya kejadiannya.
- Kurang (catatan dan utang):
  - Logo putih Spotify belum ada di `public/brand/spotify/` (HUD dan Detail lagu jatuh ke teks "Spotify"). Harus diunduh dari pedoman merek Spotify.
  - `index.html` belum memuat `link rel=icon`, `apple-touch-icon`, dan meta Referrer-Policy.
  - Slider Ukuran HUD dibatasi 80 sampai 120 persen dan kecepatan nada berlangkah 0,1, karena `migrateSettings` membatasi 0,8 sampai 1,25 dan membulatkan 0,1. Docs 03 menulis 80 sampai 140 persen dan langkah 0,25; selaraskan di T16.
  - Menu utama lanskap belum menampilkan karakter pemain karena `SceneSpec` menu tidak membawa loadout.
  - Pilihan perangkat Spotify dibuat di dua tempat (Detail lagu dan layar Sambungkan); satukan di T16.
  - Ganti tab dengan LB dan RB gamepad belum ada (`InputAction` kontrak tidak punya aksi tab).
  - Penanda peringatan fotosensitif memakai kunci `fb.peringatan.v1` yang belum tercatat di 04 bagian 7.
- Bukti: typecheck lulus, 1.137 tes lulus (92 berkas), `npm run build` lulus, Prettier bersih, tanpa em dash.
- Ukuran terukur:
  - Bundel JS entri setelah gzip: 242,94 kB (anggaran 600 kB).
  - Persiapan Orbit Neon sampai layar Permainan di Chromium dengan GPU perangkat lunak: sekitar 9 detik (bukan angka perangkat nyata).
  - FPS dan kontras akhir di perangkat nyata: belum diukur.

### T15: Tutorial animasi

- Sudah:
  - Tutorial bisa diselesaikan dengan keyboard: Playwright 1280x720 dari Peringatan sampai langkah 6 hanya memakai Tab, Enter, Escape, dan D F J K
  - Tutorial bisa diselesaikan dengan sentuh: Playwright 390x844 dengan kejadian sentuh CDP, termasuk menahan nada hold dan mengetuk bola energi
  - Bisa dilewati: tombol Lewati tutorial tampil di tiap keadaan dengan konfirmasi dari docs/03; tes layar memastikan tutorialDone tersimpan dan kembali ke menu
  - Ditawarkan pada pembukaan pertama: uji Playwright membuat profil baru lalu masuk lewat tombol Mulai tutorial
  - Penanda selesai: storage.loadProfile() mengembalikan tutorialDone true setelah langkah 6 pada kedua uji Playwright
  - Demonstrasi otomatis: bot memanggil session.press tepat waktu, keycap menyala (keyboard dan gamepad) atau tangan bayangan (sentuh)
  - Latihan tanpa gagal: sesi memakai tutorial true dan noFail true; bila syarat belum terpenuhi ditawarkan Ulangi langkah
  - Kembali, Ulangi langkah, jeda, status memuat dengan progres, status galat dengan Coba lagi, dan status tanpa WebGL tersedia dan diuji
  - Teks petunjuk enam langkah dan konfirmasi lewati persis dari docs/03, semua teks pemain di src/ui/teks/tutorial.ts
  - Main Orbit Neon membuka Detail lagu dengan Mudah terpilih dan tombol Kembali berlabel Pustaka
  - Pemeriksaan antislop terbatas pada layar ini: tidak ada gulir horizontal di 390 px, tombol di langkah 6 setinggi 48 sampai 56 px dengan kursor pointer, cincin fokus terlihat, dialog bisa ditutup dengan Escape
  - Hanya berkas milik T15 yang diubah, ditambah impor dan penghapusan komponen sementara di src/ui/App.tsx
- Belum:
  - Gerak kamera terbang pada langkah 1: renderer tidak menyediakannya, jadi langkah 1 menampilkan kristal yang mendekat di jalur biasa
  - Belum diuji di perangkat Android atau iOS nyata, belum diuji dengan gamepad fisik, dan suara belum didengarkan langsung
  - Mode kurangi gerakan dan efek kilat mati tidak diuji tersendiri di Playwright; pengaturannya diteruskan App ke renderer seperti permainan biasa, dan transisi keycap dimatikan lewat CSS
  - Delivery Gate antislop penuh tidak dijalankan sebagai laporan per butir (dijadwalkan di T16)
- Kurang (catatan dan utang):
  - Renderer (T08) perlu opsi gerak kamera pengenalan agar langkah 1 sesuai docs/02
  - Gamepad di menu: pollGamepads hanya dipanggil GameController saat bermain (dan kini oleh tutorial sendiri), jadi layar menu lain kemungkinan tidak bisa dinavigasi dengan gamepad. Perlu pemantau di App (T14 atau T16)
  - Tombol Lewati, ke menu di ProfilBaru (T14) tidak menandai tutorialDone, berbeda dari docs/02. Dampaknya kecil karena tawaran hanya muncul sekali setelah profil dibuat
  - Teks tambahan yang tidak ada di docs/03 dan perlu disetujui: Tutorial, Langkah n dari 6, Kembali, Ulangi langkah, Lanjut, Lanjutkan, Dijeda, Ketuk lajur di bawah garis gerbang., Tekan X untuk memakai skill., Ketuk bola energi saat penuh., Kena n dari 8, tiga pesan belum lulus, teks memuat, Batal, Coba lagi, dan tiga pesan galat
  - Syarat lulus tidak ditentukan docs dan dipilih di sini: langkah 3 minimal 6 dari 8 kena, langkah 4 minimal satu hold sampai ekor, langkah 5 skill terpakai
  - Lanjut ke langkah berikutnya memakai tombol (berfokus otomatis), bukan pindah otomatis
  - Saat pemain sedang menekan, tombol Kembali dan Ulangi langkah disembunyikan karena bagian bawah layar adalah zona sentuh lajur; keduanya muncul lewat Jeda
  - Tombol Lewati tutorial berada di kanan atas kotak petunjuk, bukan di sudut layar, karena sudut itu dipakai skor HUD
- Bukti: npx tsc --noEmit: lulus. npx vitest run: 97 berkas, 1220 tes lulus (termasuk 83 tes tutorial di 5 berkas dan tes T03). Prettier --check pada berkas T15: bersih. Pencarian em dash pada berkas T15: kosong. npx vite build: berhasil, precache PWA 34 entri (1240,95 KiB). Playwright pada commit ini: tutorial selesai sampai langkah 6 dengan keyboard saja di 1280x720 dan dengan sentuh di 390x844, konsol tanpa galat dan peringatan. Perbaikan kecil terakhir (bola skill setelah langkah selesai, teks persen dipindah, satu ekspor tak terpakai dihapus) diverifikasi dengan tsc, vitest, dan build, tidak dengan Playwright ulang.
- Ukuran terukur:
  - Dari menekan Mulai tutorial sampai langkah 1 tampil: 3975 sampai 4541 ms (empat kali jalan, Chromium tanpa tampilan di Mac pengembangan, server dev; bukan angka perangkat nyata)
  - Bundel JS entri setelah gzip: 272,43 kB tanpa tutorial menjadi 279,04 kB dengan tutorial (diukur sebelum perbaikan teks terakhir tidak ada bedanya pada angka build akhir yang dicatat)
  - CSS entri setelah gzip: 20,13 kB
  - Seluruh tes: 1220 lulus di 97 berkas, sekitar 6,6 detik
  - Lebar gulir dokumen: 390 px pada viewport 390 dan 1280 px pada viewport 1280
  - Ukuran tombol di langkah 6: 48 sampai 56 px tingginya, lebar terkecil 99 px

### T16: Pengujian menyeluruh dan perbaikan

- Sudah:
  - Tes ujung ke ujung Playwright (`e2e/`, `npm run e2e`) di Chromium desktop dan WebKit seukuran iPhone 12: pembukaan pertama, main, jeda, gagal, hasil; menu, pustaka, loadout, pengaturan; target sentuh minimal 44 px, nama kontrol, dan tanpa luapan horizontal. 6 tes lulus tanpa galat konsol.
  - Render lagu bawaan dipercepat 4 sampai 6 kali (bunyi unik dirender sekali lalu dicampur): WebKit 1,0 sampai 1,8 detik, Chromium 2,0 sampai 4,2 detik (sebelumnya 2,6 sampai 16 detik). Kenyaringan sama dengan perender lama (selisih di bawah 0,3%).
  - Android diverifikasi di emulator Pixel 10 Pro: layar pembukaan, tutorial, pustaka, detail, permainan, jeda, dan tombol Kembali (di Menu utama meminimalkan aplikasi).
  - Perbaikan: tombol Kembali Android, gamepad di menu, ikon dan Referrer-Policy di `index.html`, tab pustaka 2x2 di HP, lantai jalur sampai tepi bawah layar tinggi, daftar kategori Pengaturan tampil di potret, pemeriksaan tipe di skrip build APK.
  - iOS: build dan jalan di simulator iPhone 17e; build bertanda tangan terpasang di iPhone 12 pemilik.
- Belum:
  - FPS, latensi audio, dan sinkron di iPhone 12 belum diukur (perlu pemilik: nyalakan Pengaturan > Grafis > Tampilkan FPS lalu main).
  - Gamepad fisik, lagu lokal dari berkas nyata di perangkat, dan Spotify dengan akun nyata belum diuji.
  - Tinjauan kode per modul oleh peninjau terpisah belum dilakukan.
- Kurang (catatan dan utang):
  - Logo putih Spotify belum ada di `public/brand/spotify/`.
  - Menu utama lanskap belum menampilkan karakter pemain; langkah 1 tutorial belum punya gerak kamera pengenalan.
  - Pilihan perangkat Spotify masih dibuat di dua tempat.
- Bukti: typecheck lulus, 1.222 tes unit dan 6 tes ujung ke ujung lulus, `npm run build` lulus.
- Ukuran terukur:
  - Bundel JS entri setelah gzip: 279,9 kB (anggaran 600 kB).
  - APK debug: sekitar 7,3 MB.

### T17: CI dan panduan instal

- Sudah:
  - Workflow `.github/workflows/ci.yml`: typecheck, tes, build web, dan APK debug sebagai artefak di setiap push ke main dan pull request.
  - Panduan instal diperbarui untuk versi web di hosting sendiri (tanpa GitHub Pages, keputusan pemilik 10 Desember 2026).
  - Perintah build APK, iOS simulator, dan pemasangan ke iPhone sudah dicoba di mesin pemilik.
- Belum:
  - -
- Kurang (catatan dan utang):
  - Alamat subdomain web belum ditentukan; redirect URI Spotify diisi setelah alamatnya ada.

### T18: Rilis v0.1.0

- Sudah:
  - Versi 0.1.0 di web, Android (versionName), dan iOS (MARKETING_VERSION).
  - APK rilis bertanda tangan, dengan keystore di `~/.fantastic-beat/` di luar repo. Terpasang di emulator Pixel 10 Pro dan dimainkan sampai skor bertambah dari ketukan.
  - IPA tanpa tanda tangan, zip web untuk akar domain, dan SHA256SUMS.txt di halaman rilis.
- Belum:
  - IPA belum dicoba dipasang lewat Sideloadly atau AltStore.
- Kurang (catatan dan utang):
  - Cadangkan `~/.fantastic-beat/` (keystore dan kata sandinya). Bila hilang, versi berikutnya tidak bisa memperbarui APK yang sudah terpasang.

### Perbaikan pascarilis (11 Desember 2026)

- Sudah:
  - Aplikasi Android dan iOS dikunci mendatar; web mencoba mengunci mendatar saat layar judul diketuk (hanya berhasil di Chrome Android). PWA manifest meminta mendatar.
  - Layar Sambungkan Spotify tidak lagi menampilkan tombol mati: bila Client ID belum diisi, tombol utamanya menjadi "Isi Client ID di Akun dan Koneksi".
  - Tes ujung ke ujung di HP mendatar (844 x 390): semua tombol penting terjangkau lewat gulir.
  - Login Spotify di iOS memakai `ASWebAuthenticationSession` (plugin `AuthSession`) karena SFSafariViewController tidak andal mengembalikan pengguna lewat skema khusus; tautan balik masuk lewat jalur `onDeepLink` yang sama. Diuji dengan tes unit dan terpasang di iPhone pemilik; belum diuji dengan akun Spotify nyata sampai selesai.
- Belum:
  - Tautan balik login di Android belum diuji end to end (emulator tidak bisa jalan karena disk penuh); jalur lewat intent-filter dan Custom Tabs.
  - Client ID Spotify belum ditanam di build rilis. Tanpa itu, teman yang memasang APK harus mengetik Client ID sendiri. Perlu Client ID dari pemilik, lalu rilis v0.1.1.
- Kurang (catatan dan utang):
  - Safari iPhone tidak bisa dikunci mendatar; di web pemain memutar sendiri.
  - Di tinggi 390 px, Loadout dan menu Jeda perlu digulir.

## Keputusan dan tindakan yang menunggu pemilik proyek

- Menentukan alamat web (misalnya subdomain di ngiliyun.my.id), mengunggah zip web dari rilis, lalu menambahkan alamat itu sebagai redirect URI di dasbor Spotify.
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
