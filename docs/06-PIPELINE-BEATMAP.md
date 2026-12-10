# Pipeline beatmap

Dokumen ini menjelaskan cara Fantastic Beat mengubah lagu menjadi nada yang bisa dimainkan, termasuk cara pola bass diikuti oleh perpindahan lajur. Pembacanya pemilik proyek dan pelaksana T05 (generator chart), T06 (lagu bawaan), T07 (analisis lagu lokal), serta T12 (persiapan ketukan Spotify). Tipe dan layanan yang disebut di sini didefinisikan di [04-ARSITEKTUR.md](04-ARSITEKTUR.md) Lampiran A.

Angka di dokumen ini ada dua jenis. Angka dari makalah, dokumentasi, atau kode pihak lain diberi tautan ke sumbernya. Angka tanpa tautan adalah nilai awal rancangan Fantastic Beat; pelaksana tugas boleh menyetelnya asal perubahan dan alasannya dicatat di [STATUS.md](STATUS.md).

## 1. Penjelasan untuk awam

### 1.1 Istilah dasar

Onset adalah saat sebuah bunyi dimulai: senar dipetik, drum dipukul, atau penyanyi masuk ke suku kata baru. Di rekaman, onset tampak sebagai lonjakan energi yang tiba-tiba. Sebagian besar nada dalam chart game ritme jatuh di onset; satu penelitian tahun 2026 memakai model transkripsi musik untuk membuat chart dengan alasan "most chart times are note onsets" ([An dkk., 2026](https://arxiv.org/abs/2610.14955)).

Ketukan (beat) adalah denyut teratur yang kamu ikuti saat mengangguk atau mengetuk kaki mengikuti lagu. Denyut itu tetap terasa walaupun pada saat tertentu tidak ada bunyi yang jatuh tepat di situ.

Tempo adalah kecepatan ketukan, dihitung dalam BPM (ketukan per menit). Pada 120 BPM satu ketukan berlangsung 0,5 detik; pada 104 BPM, 0,577 detik.

Birama adalah kelompok ketukan yang berulang, paling sering empat ketukan. Ketukan pertama tiap birama disebut downbeat.

Pitch adalah tinggi rendahnya nada. Fantastic Beat menuliskannya sebagai nomor nada MIDI: naik satu angka berarti naik satu semitone, naik 12 berarti naik satu oktaf. Hubungan frekuensi f (Hz) dengan nomor MIDI m adalah m = 69 + 12 × log2(f / 440). Contohnya, MIDI 40 (E2) sekitar 82,4 Hz dan MIDI 28 (E1) sekitar 41,2 Hz.

Garis bass adalah urutan nada rendah yang dimainkan bass, entah gitar bass atau synth. Fantastic Beat memakai garis bass sebagai acuan perpindahan lajur karena pemilik proyek ingin pola bass terasa di jari, dan karena setiap nada bass punya pitch yang naik turunnya bisa diikuti.

### 1.2 Dari lagu menjadi nada

Prosesnya empat langkah:

1. Cari denyutnya. Program mencari tempo dan posisi setiap ketukan, lalu membuat grid, yaitu garis-garis waktu tempat nada boleh jatuh.
2. Cari bunyi penting. Kick, snare, nada bass, dan sorotan melodi menjadi calon nada, masing-masing dengan waktu, kekuatan, dan bila ada, pitch.
3. Pilih dan rapikan. Sesuai tingkat kesulitan, sebagian calon dipilih, ditempelkan ke titik grid terdekat, dan diberi jarak supaya bisa dimainkan.
4. Tentukan lajur. Nada bass yang naik digeser ke kanan, yang turun ke kiri, dan yang sama tetap di lajurnya.

Langkah 1 sampai 3 menjawab "kapan", langkah 4 menjawab "di lajur mana". Pembagian ini juga dipakai penelitian pembuatan chart otomatis: Dance Dance Convolution memisahkan step placement (kapan) dari step selection (langkah mana) ([Donahue dkk., 2017](https://arxiv.org/abs/1703.06891)). Bedanya, Fantastic Beat memakai aturan yang bisa dibaca dan diuji, bukan model yang dilatih dari chart buatan orang lain.

## 2. Satu jalur untuk semua sumber lagu

Generator chart hanya menerima satu masukan, `SongAnalysis`. Setiap sumber lagu menghasilkan bentuk itu dengan caranya sendiri:

```text
lagu bawaan ── peristiwa komposisi (pasti) ──────┐
lagu lokal  ── analisis audio di Web Worker ─────┤
Spotify     ── grid dari ketukan pemain ─────────┼──▶ SongAnalysis ──▶ charts.generate ──▶ Chart
paket impor ── SongAnalysis dari berkas JSON ────┘                                          │
                                                                                            ▼
                                                                charts.validate ──▶ sesi permainan
```

| Sumber | `origin` | `generator` | Asal waktu nada | Ketepatan waktu |
| --- | --- | --- | --- | --- |
| Lagu bawaan | `komposisi` | `komposisi@1` | peristiwa dari sequencer | pasti |
| Lagu lokal | `analisis` | `analisis@1` | onset dan nada bass hasil analisis | perkiraan, bergantung pada rekaman |
| Spotify | `grid-ketuk` | `grid-ketuk@1` | grid dari BPM dan fase hasil ketukan pemain | perkiraan, tidak mengikuti isi lagu |
| Paket impor | `impor` | dipertahankan dari paket | `SongAnalysis` buatan pengirim paket | sama dengan sumber aslinya |

Aturan bentuk data yang berlaku untuk semua sumber:

- Semua waktu dalam detik waktu-lagu; 0 adalah awal audio.
- `beats` urut naik dan menutup seluruh bagian lagu yang berisi nada. `downbeats` adalah anggota `beats`.
- `energy` punya panjang sama dengan `beats`, nilainya 0 sampai 1.
- `tempo` berisi minimal satu titik. Lagu bertempo tetap cukup punya satu titik di `t = 0`.
- `events` urut menurut `t`. `pitch` diisi untuk `bass`, `lead`, dan `chord` bila diketahui. `band` diisi untuk hasil analisis dan juga untuk lapisan perkusi lagu bawaan.
- `generator` menyertakan versi. Bila algoritme berubah dan hasilnya berbeda, versinya dinaikkan (misalnya `analisis@2`) supaya analisis tersimpan dihitung ulang.

## 3. Lagu bawaan dari komposisi (T06)

Lima lagu bawaan disusun sebagai komposisi di `src/songs/` dan dirender dengan OfflineAudioContext. Sequencer yang menjadwalkan bunyi sekaligus menulis setiap not sebagai `MusicEvent`, sehingga waktu nada sama persis dengan waktu bunyi. Lagu bawaan tidak dianalisis.

| Kolom `SongAnalysis` | Isi dari komposisi |
| --- | --- |
| `tempo` | satu titik `{ t: 0, bpm }` |
| `beats` | `t0 + i × 60 / bpm` sepanjang lagu |
| `downbeats`, `beatsPerBar` | setiap ketukan ke-4, `beatsPerBar` = 4 |
| `sections` | bagian komposisi (misalnya Intro, Bait, Reff); tiap 8 birama bila komposisi tidak menandainya |
| `events` | semua not lapisan `kick`, `snare`, `hat`, `bass`, `lead`, `chord` |
| `energy` | jumlah `strength` peristiwa di tiap ketukan, dinormalisasi 0 sampai 1 per lagu |
| `origin`, `generator` | `komposisi`, `komposisi@1` |

Catatan untuk T06:

- `strength` diambil dari velocity not, 0 sampai 1.
- `band` diisi untuk lapisan tanpa pitch: kick 0, snare 2, hat 3. Lapisan berpitch boleh ikut diberi band (bass 0, chord 1, lead 2).
- Akor ditulis sebagai satu peristiwa `chord` dengan `pitch` berisi nada dasar (root). Dengan begitu akor yang sama selalu mendapat pasangan lajur yang sama.
- Bunyi berserangan lambat seperti pad lebih cocok menjadi hold daripada tap, karena puncak bunyinya terdengar setelah waktu not.
- Planet Xylo adalah lagu pamer pola bass. Garis bassnya sebaiknya memuat lari nada naik, lari turun, nada berulang, dan lompatan oktaf supaya semua aturan di bagian 6 muncul. Lagu tutorial Langkah Pertama sebaiknya memakai bass yang bergerak dengan langkah kecil agar perpindahan lajurnya mudah dibaca.
- Komposisi wajib menyediakan cukup peristiwa untuk kepadatan minimal tiap tingkat, karena generator tidak menambah nada pengisi untuk `komposisi` (bagian 5.3).

Lagu bawaan juga berguna sebagai kunci jawaban untuk menguji analisis audio (bagian 10.3).

## 4. Analisis audio lagu lokal (T07)

Lagu dari perangkat tidak punya data komposisi, jadi peristiwa musiknya diperkirakan dari audio. Semua fungsi DSP ditulis sebagai fungsi murni di `src/analysis/dsp/`, diuji di Node, dan dijalankan di Web Worker. Progres dilaporkan per tahap `AnalysisStage`.

| Tahap | Kerja | Parameter awal | Dasar |
| --- | --- | --- | --- |
| `menyiapkan` | downmix ke mono, resample | 22.050 Hz | T07; laju yang sama dipakai [Basic Pitch](https://github.com/spotify/basic-pitch-ts) dan [Beat This!](https://github.com/CPJKU/beat_this), sehingga peningkatan nanti tidak perlu resample lagi |
| `spektrum` | STFT | FFT 1.024 sampel (46,4 ms), jendela Hann, hop 256 sampel (11,6 ms atau 86,13 bingkai per detik) | jendela 46 ms dan 100 bingkai per detik pada [Dixon (2006)](https://dafx.de/paper-archive/details/_kscRgr98aSFW4l-j1YJuA); hop 256 pada 22.050 Hz juga dipakai Basic Pitch |
| `onset` | spectral flux per pita, ambang adaptif, pemilihan puncak | 4 pita, lihat 4.3 | [Bello dkk. (2005)](https://doi.org/10.1109/TSA.2005.851998), [Böck dkk. (2012)](https://doi.org/10.5281/zenodo.1416036), [Böck dan Widmer (2013)](https://dafx.de/paper-archive/details/0oee-99Z88WL7pSo749gcA) |
| `tempo` | autokorelasi kekuatan onset dengan bobot persepsi | 60 sampai 200 BPM, pusat 120 BPM, lebar 1,4 oktaf | [Ellis (2007)](https://doi.org/10.1080/09298210701653344) |
| `ketukan` | pemrograman dinamis | α = 400, ketukan sebelumnya dicari 0,5 sampai 2 periode ke belakang | Ellis (2007) |
| `bass` | YIN pada sinyal bass | 5.512,5 Hz, bingkai 512, hop 128, f0 sekitar 30 sampai 394 Hz, ambang 0,15 | [de Cheveigné dan Kawahara (2002)](https://doi.org/10.1121/1.1458024) |
| `bagian` | downbeat, bagian tiap 8 birama, energi per ketukan | 4 ketukan per birama | brief |

### 4.1 Menyiapkan

Thread utama memegang `AudioBuffer` hasil `audio.decode`. Buffer itu dirender ulang ke OfflineAudioContext satu kanal bersampel 22.050 Hz, sehingga downmix dan resample dikerjakan mesin audio browser. Hasilnya, sebuah `Float32Array`, dipindahkan ke worker sebagai transferable. Bila browser menolak OfflineAudioContext 22.050 Hz, worker memakai resampler murni dari `dsp/` (filter lolos-rendah lalu interpolasi). Uji di Node selalu memakai resampler murni.

### 4.2 Spektrum

Spektrum magnitudo |X(n, k)| dihitung per bingkai n dan bin k, lalu dikompresi logaritmik:

```text
Y(n, k)   = log(1 + 100 * |X(n, k)|)
lebar bin = 22050 / 1024 = 21,53 Hz
```

Kompresi log membuat selisih antarbingkai menjadi perubahan relatif, sehingga deteksi onset tidak terlalu bergantung pada keras pelannya lagu. [Böck dkk. (2012)](https://doi.org/10.5281/zenodo.1416036) melaporkan magnitudo logaritmik mengungguli spectral flux tanpa prapemrosesan, dan menemukan bahwa nilai kompresinya sangat memengaruhi hasil. Karena itu faktor 100 di atas hanya nilai awal.

Spektrum dibagi menjadi empat pita sesuai kolom `band` di kontrak:

| Pita | Rentang | Bin FFT | Bunyi yang sering mengisi (perkiraan kasar) |
| --- | --- | --- | --- |
| 0 rendah | 30 sampai 150 Hz | 2 sampai 6 | kick, fundamental bass |
| 1 rendah-tengah | 150 sampai 500 Hz | 7 sampai 23 | badan snare, harmonik bass, akor rendah |
| 2 tengah | 500 sampai 4.000 Hz | 24 sampai 185 | vokal, gitar, synth lead, serangan snare |
| 3 tinggi | 4.000 sampai 11.025 Hz | 186 sampai 512 | hi-hat, simbal, desis |

Pita ini hanya kecenderungan, bukan pengenal instrumen. Memisahkan kick, snare, dan hi-hat dari rekaman campuran adalah bidang penelitian tersendiri ([Wu dkk., 2018](https://doi.org/10.1109/TASLP.2018.2830113)), jadi analisis v0.1 menulis lapisan `onset` beserta pitanya, bukan `kick` atau `snare`.

### 4.3 Onset per pita

Fungsi deteksi onset tiap pita b adalah spectral flux yang disearahkan setengah gelombang ([Bello dkk., 2005](https://doi.org/10.1109/TSA.2005.851998); [Dixon, 2006](https://dafx.de/paper-archive/details/_kscRgr98aSFW4l-j1YJuA)). Pada data piano kompleks Dixon, spectral flux biasa mencapai F-measure 0,964, setara metode domain kompleks (0,966). Bingkai pembandingnya difilter maksimum selebar 3 bin, mengikuti SuperFlux, agar getaran nada (vibrato) tidak terbaca sebagai onset:

```text
Yref(n-1, k) = max(Y(n-1, k-1), Y(n-1, k), Y(n-1, k+1))
SF_b(n)      = jumlah untuk k di pita b dari max(0, Y(n, k) - Yref(n-1, k))
O_b(n)       = SF_b(n) / persentil99(SF_b)
```

Pada uji [Böck dan Widmer (2013)](https://dafx.de/paper-archive/details/0oee-99Z88WL7pSo749gcA), cara ini menurunkan deteksi palsu pada potongan musik berdawai dari 185 menjadi 118 (36%) dalam mode online.

Ambangnya adaptif. Ambang tetap akan melewatkan onset di bagian pelan dan mendeteksi terlalu banyak di bagian keras, sedangkan ambang dari median setempat lebih tahan terhadap puncak besar di sekitarnya ([Bello dkk., 2005](https://doi.org/10.1109/TSA.2005.851998)). Bingkai n menjadi onset di pita b bila ketiga syarat ini terpenuhi:

```text
1. O_b(n) = max(O_b(n-3 ... n+3))                   maksimum setempat, +-35 ms
2. O_b(n) > delta + lambda * median(O_b(n-13 ... n+13))
                                                    delta = 0,05; lambda = 1; median +-150 ms
3. n - n_onset_terakhir_di_pita_b > 3               jarak minimal 35 ms
```

Bentuk syarat 1 dan 3 mengikuti pemilihan puncak [Böck dkk. (2012)](https://doi.org/10.5281/zenodo.1416036), yang memakai jendela maksimum 3 bingkai pada 100 bingkai per detik. [Dixon (2006)](https://dafx.de/paper-archive/details/_kscRgr98aSFW4l-j1YJuA) memakai susunan syarat serupa dengan w = 3 dan m = 3.

Setiap onset menjadi `MusicEvent` dengan `layer: 'onset'`, `band: b`, `strength: min(1, O_b(n))`, dan `t` berisi waktu tengah bingkai ditambah konstanta koreksi lag. Konstanta itu diukur di uji klik T07. Target T07, yaitu F-measure minimal 0,95 dalam jendela 50 ms untuk klik, sejalan dengan catatan Böck dan Widmer bahwa metode terbaik saat itu sudah melampaui F-measure 0,95 pada bunyi perkusif.

Detektor onset berbasis jaringan konvolusi mengungguli metode terbaik sebelumnya pada musik polifonik ([Schlüter dan Böck, 2014](https://doi.org/10.1109/ICASSP.2014.6854953)), tetapi memerlukan model terlatih. Ia masuk daftar peningkatan, bukan v0.1.

### 4.4 Tempo

Kekuatan onset gabungan untuk ritme adalah jumlah keempat pita, dihaluskan Gaussian selebar sekitar 20 ms dan dikurangi rata-rata setempatnya (setara filter lolos-tinggi 0,4 Hz), seperti amplop onset [Ellis (2007)](https://doi.org/10.1080/09298210701653344):

```text
O(n)   = O_0(n) + O_1(n) + O_2(n) + O_3(n)
TPS(t) = W(t) * jumlah_n O(n) * O(n - t)
W(t)   = exp(-0,5 * (log2(t / t0) / s)^2)        t0 = 0,5 s; s = 1,4 oktaf
```

Periode t dicari pada rentang 60 sampai 200 BPM (0,3 sampai 1,0 s). Periode dengan TPS terbesar menjadi periode ketukan τp, lalu diperhalus dengan interpolasi parabola. Bobot W membuat periode di sekitar 120 BPM lebih disukai. Ellis menyetel t0 dan s dari data ketukan 40 orang pada data latih MIREX-06; nilai terbaiknya 0,5 s dan 1,4 oktaf. Kesalahan tempo yang paling mungkin tetap kesalahan oktaf (setengah atau dua kali tempo), sehingga evaluasi memakai metrik yang memperhitungkan keduanya (bagian 10.2).

### 4.5 Ketukan dengan pemrograman dinamis

Pelacakan ketukan memakai fungsi tujuan [Ellis (2007)](https://doi.org/10.1080/09298210701653344): pilih deret ketukan yang jatuh di onset kuat sekaligus berjarak mendekati τp.

```text
C({t_i}) = jumlah O(t_i) + alpha * jumlah F(t_i - t_(i-1), tp)
F(dt, tp) = -(log(dt / tp))^2

C*(t) = O(t) + max { alpha * F(t - u, tp) + C*(u) }   untuk u dari t - 2*tp sampai t - tp/2
P*(t) = u yang memberi nilai maksimum itu
```

Ketukan terakhir diambil dari puncak `C*` di dekat akhir lagu, lalu deret ketukan ditelusuri mundur lewat `P*`. Rentang pendahulu 0,5 sampai 2 periode sama dengan kode contoh di makalah Ellis. α awal 400, nilai default Ellis. Pada data latih MIREX-06 nilai terbaiknya 680, tetapi Ellis mencatat data itu berisi potongan bertempo tunggal sehingga α ideal bisa tampak lebih besar daripada untuk musik pada umumnya. O dinormalisasi ke simpangan baku 1 sebelum pemrograman dinamis supaya α tidak bergantung pada volume.

Setelah itu:

- Setiap ketukan digeser ke puncak O terdekat dalam ±1 bingkai dengan interpolasi parabola.
- Ketukan lemah di awal dan akhir lagu (O di bawah 30% median kekuatan ketukan) dibuang, mirip opsi `trim` pada `beat_track` di [librosa](https://github.com/librosa/librosa).
- Tempo setempat dihitung dari median selang antarketukan tiap 8 birama. `TempoPoint` baru ditambahkan bila tempo berubah lebih dari 2% dari titik sebelumnya.

Batasannya, sistem Ellis umumnya hanya mampu mengikuti perubahan tempo sekitar ±10% dari tempo sasaran. Lagu dengan perubahan tempo besar atau rubato akan bergeser dari ketukan yang sebenarnya.

### 4.6 Nada bass dengan YIN

Sinyal mono 22.050 Hz difilter lolos-rendah 500 Hz (Butterworth orde 4), lalu didesimasi 4 kali menjadi 5.512,5 Hz. Tanpa desimasi, lag untuk 30 Hz mencapai 735 sampel. Desimasi memangkas kerja fungsi selisih sekitar 16 kali karena jendela dan rentang lag sama-sama menyusut 4 kali.

YIN ([de Cheveigné dan Kawahara, 2002](https://doi.org/10.1121/1.1458024)) mencari periode dari fungsi selisih yang dinormalisasi:

```text
d(L)  = jumlah untuk j = 1..W dari (x_j - x_(j+L))^2
d'(L) = d(L) / ((1/L) * jumlah untuk j = 1..L dari d(j)),   d'(0) = 1
L*    = lag terkecil dengan d'(L) < ambang, lalu turun ke minimum setempatnya
f0    = fs / L*   (L* diperhalus dengan interpolasi parabola)
```

| Parameter | Nilai awal | Alasan |
| --- | --- | --- |
| Laju sampel | 5.512,5 Hz | cukup untuk fundamental bass dan beberapa harmoniknya |
| Bingkai | 512 sampel (92,9 ms) | memuat 2,8 periode 30 Hz; [librosa](https://github.com/librosa/librosa) memperingatkan bila bingkai memuat kurang dari dua periode f0 terendah |
| Jendela integrasi W | 256 sampel (46,4 ms) | lebih panjang daripada periode terpanjang yang dicari |
| Rentang lag | 14 sampai 184 sampel | sekitar 394 sampai 30 Hz, MIDI 23 sampai 67 |
| Hop | 128 sampel (23,2 ms) | 43 perkiraan pitch per detik |
| Ambang d' | 0,15 | nilai awal, disetel dengan sinyal uji |

Untuk fungsi `pyin`, librosa merekomendasikan f0 minimum C2 (sekitar 65 Hz). Nilai itu lebih tinggi daripada nada bass yang ingin ditangkap, jadi Fantastic Beat menetapkan bingkainya sendiri.

Bingkai dianggap bersuara bila `d'(L*) < 0,15` dan RMS bingkai lolos-rendah berada di atas lantai adaptif, yaitu −35 dB dari persentil 95 RMS lagu. Langkah berikutnya:

1. Ubah f0 ke MIDI dengan m = 69 + 12 × log2(f0 / 440), lalu haluskan dengan median 5 bingkai (116 ms).
2. Koreksi oktaf: lompatan 12 ± 0,5 semitone yang hanya bertahan 3 bingkai atau kurang dikembalikan ke oktaf tetangganya.
3. Awal nada baru ditandai oleh salah satu dari tiga hal: bingkai bersuara setelah bingkai tak bersuara; nada bulat berubah minimal 1 semitone dan bertahan minimal 3 bingkai (70 ms); atau onset pita 0 atau 1 saat masih bersuara (nada yang sama dipetik ulang).
4. Akhir nada adalah 2 bingkai tak bersuara atau awal nada berikutnya. Nada di bawah 60 ms digabung ke tetangganya.
5. Waktu awal dirapatkan ke onset pita 0 atau 1 terdekat dalam ±35 ms, karena resolusi onset (11,6 ms) lebih halus daripada hop YIN (23,2 ms).
6. Nada yang kurang dari 60% bingkainya bersuara dibuang. Lajurnya nanti ditentukan dari pita (bagian 6.4).

Setiap nada menjadi `MusicEvent` dengan `layer: 'bass'`, `pitch` berisi median MIDI bulat, `dur` dari segmentasi, `strength` berisi RMS puncak yang dinormalisasi persentil lagu, dan `band: 0`.

YIN dirancang untuk sinyal satu nada. Di rekaman campuran, kick, gitar rendah, dan piano tangan kiri ikut masuk pita bass, sehingga oktaf bisa keliru dan nada bisa terlewat. Transkripsi garis bass dari musik polifonik adalah topik penelitian tersendiri ([Ryynänen dan Klapuri, 2008](https://doi.org/10.1162/comj.2008.32.3.72)), dan transkripsi rekaman bass solo pun masih diteliti ([Abeßer dan Schuller, 2017](https://doi.org/10.1109/TASLP.2017.2702384)). Sebagai gambaran tingkat kesulitannya, pembuat chart berbasis jaringan saraf STRUM melaporkan F1 bass 0,694 dengan toleransi ±100 ms pada 30 lagu ([Opria, 2026](https://arxiv.org/abs/2605.12135), pracetak). Pemetaan lajur hanya memerlukan arah naik turun, bukan nada yang tepat, sehingga kesalahan satu dua semitone masih menghasilkan chart yang masuk akal. PYIN ([Mauch dan Dixon, 2014](https://doi.org/10.1109/ICASSP.2014.6853678)) menambahkan ambang probabilistik dan penghalusan HMM pada YIN; ia kandidat perbaikan tanpa dependensi baru.

### 4.7 Downbeat, bagian, dan energi

Tahap ini dilaporkan sebagai `bagian` dan berjalan setelah nada bass diketahui, karena downbeat memakai perubahan nada bass.

Untuk downbeat, `beatsPerBar` ditetapkan 4 untuk semua lagu lokal di v0.1. Fase p di antara 0, 1, 2, dan 3 dipilih dari skor tertinggi:

```text
S(p) = jumlah untuk setiap ketukan i dengan i mod 4 = p dari [ O_0(beat_i) + B(beat_i) ]
B(beat_i) = 1 bila nada bass berpitch baru mulai dalam +-1/8 ketukan dari beat_i, selain itu 0
```

Ini asumsi kerja: kick dan pergantian nada bass sering menandai awal birama. Asumsi itu belum diuji pada koleksi lagu pemilik dan akan gagal pada birama 3/4 atau 6/8, lagu dengan birama sisipan, dan bass yang banyak sinkopasi. Metode yang lebih andal melacak ketukan dan downbeat sekaligus dengan jaringan saraf ([Böck dkk., 2016](https://doi.org/10.5281/zenodo.1415836); [Foscarin dkk., 2024](https://doi.org/10.5281/zenodo.14877490)); lihat bagian 11.3.

Bagian pertama mulai di `t = 0` dengan label "Bagian 1". Bagian berikutnya mulai setiap 8 birama sejak downbeat pertama ("Bagian 2", "Bagian 3", dan seterusnya). Pemisahan menurut struktur lagu yang sebenarnya, misalnya dengan spectral clustering ([McFee dan Ellis, 2014](https://doi.org/10.5281/zenodo.1415778); makalah ini belum dibaca untuk dokumen ini, belum terverifikasi), ditunda.

Energi dihitung per ketukan: RMS sinyal mono pada selang [beat_i, beat_(i+1)) dalam dB, dinormalisasi dengan persentil 5 dan 95 lagu, lalu dipotong ke 0 sampai 1. Ketukan terakhir memakai selang sampai akhir lagu atau satu periode, mana yang lebih pendek.

### 4.8 Durasi peristiwa

Durasi nada bass berasal dari segmentasi YIN. Untuk onset, energi pita yang sama diikuti sejak onset sampai turun di bawah 50% puncaknya atau sampai onset berikutnya di pita itu, maksimal 4 ketukan. Durasi di bawah 1/4 ketukan ditulis 0 (bunyi perkusif). Durasi hanya dipakai untuk calon hold. [Liang dkk. (2019)](https://doi.org/10.1007/978-3-030-34644-7_11) mencatat bahwa tombol tahan dalam game ritme umumnya berpasangan dengan bunyi panjang dalam musik, dan mereka memakai ekstraksi melodi untuk menemukannya.

### 4.9 Keluaran

Hasilnya `SongAnalysis` dengan `origin: 'analisis'` dan `generator: 'analisis@1'`, disimpan lewat `storage.putAnalysis('lokal:<sha1>', analysis)`. Main berikutnya memakai analisis tersimpan. Anggaran waktunya di bawah 10 detik di desktop dan di bawah 15 detik di iPhone 12 untuk lagu 4 menit ([04-ARSITEKTUR.md](04-ARSITEKTUR.md) bagian 9); belum diukur.

## 5. Generator chart (T05)

### 5.1 Profil tingkat kesulitan

Profil berikut diambil dari brief:

| Tingkat | Target nada per detik | Lajur dipakai | Kuantisasi | Akor | Hold minimal | Jarak minimal antar nada |
| --- | --- | --- | --- | --- | --- | --- |
| Mudah | 1,0 sampai 1,8 | 3 lajur pertama | 1/4 | tidak | 1,5 ketukan | 0,35 s |
| Sedang | 1,8 sampai 3,2 | 4 lajur pertama | 1/8 | jarang, 2 nada di aksen kuat | 1 ketukan | 0,20 s |
| Sulit | 3,2 sampai 5,0 | semua | 1/8, isian 1/16 | 2 nada pada aksen | 0,75 ketukan | 0,12 s |
| Ahli | 5,0 sampai 8,0 | semua | 1/16 | 2 sampai 3 nada (5 lajur) | 0,5 ketukan | 0,08 s |

Kuantisasi ditulis sebagai nilai not: 1/4 adalah not seperempat, yaitu satu ketukan; 1/8 setengah ketukan; 1/16 seperempat ketukan. Brief menulis "1/4 ketukan" untuk Mudah; yang dimaksud adalah grid satu ketukan, karena tingkat termudah memakai grid paling renggang.

Kepadatan dihitung sebagai jumlah waktu tekan (akor dihitung satu) dibagi panjang rentang aktif. Rentang aktif dimulai di nada pertama dan berakhir di nada terakhir, dikurangi jeda tanpa nada yang lebih panjang dari 4 birama.

Nilai turunan yang dipakai generator dan validasi:

| Tingkat | Langkah grid | Batas jack (lajur sama) | Hold minimal pada 120 BPM | Nada per akor |
| --- | --- | --- | --- | --- |
| Mudah | 1 ketukan | 0,44 s | 0,75 s | 1 |
| Sedang | 1/2 ketukan | 0,25 s | 0,50 s | sampai 2 |
| Sulit | 1/2 ketukan, isian 1/4 ketukan | 0,15 s | 0,375 s | sampai 2 |
| Ahli | 1/4 ketukan | 0,10 s | 0,25 s | sampai 2 (4 lajur) atau 3 (5 lajur) |

Batas jack adalah 1,25 kali jarak minimal antar nada. Nilai ini milik rancangan dokumen ini, bukan brief. Nada berulang di lajur yang sama butuh jari menekan ulang, jadi jaraknya dibuat sedikit lebih longgar daripada nada di lajur berbeda.

### 5.2 Sumber peristiwa per tingkat

| Tingkat | Lagu bawaan (lapisan) | Lagu lokal (pengganti dari analisis) | Spotify (grid) |
| --- | --- | --- | --- |
| Mudah | kick, nada bass yang jatuh di ketukan | onset pita 0 dan nada bass di ketukan | peristiwa grid di ketukan |
| Sedang | garis bass, snare | semua nada bass, onset pita 1 dan 2 | grid sampai setengah ketukan |
| Sulit | bass, snare, sorotan lead | ditambah onset pita 2 dan 3 yang kuat (persentil 75 ke atas) | grid sampai seperempat ketukan sebagai isian |
| Ahli | lead atau arpeggio, bass | nada bass dan semua onset pita 2 dan 3 | grid seperempat ketukan |

Sorotan lead adalah not lead dengan `strength` di persentil 75 ke atas atau not tertinggi dalam frasanya.

Setiap calon mendapat skor prioritas:

```text
skor = strength * bobot_lapisan * bobot_metrik + bonus_bass

bobot_lapisan  lapisan utama tingkat itu 1,0; lapisan pendamping 0,8
               (utama: Mudah kick dan bass; Sedang bass; Sulit bass dan lead; Ahli lead)
bobot_metrik   downbeat 1,0; ketukan 0,85; setengah ketukan 0,6; seperempat ketukan 0,4
bonus_bass     0,15 bila pitch nada bass berbeda dari nada bass sebelumnya
```

Bobot metrik membuat nada lebih mungkin jatuh di ketukan kuat. GenéLive!, model pembuat chart untuk Love Live!, memakai gagasan yang mirip: jaringannya diberi "beat guide" yang menandai awal birama dan ketukan lain, dan penulisnya melaporkan model itu mengungguli Dance Dance Convolution karena memperhitungkan struktur musik lewat ketukan dan skala waktu ([Takada dkk., 2023](https://doi.org/10.1609/aaai.v37i4.25657); [rincian metode di arXiv](https://arxiv.org/abs/2202.12823)).

### 5.3 Urutan kerja generator

1. Bentuk grid dari `beats`. Setiap selang ketukan dibagi 1, 2, atau 4 sesuai tingkat, sehingga grid ikut melentur bila tempo berubah.
2. Kumpulkan calon dari tabel 5.2. Calon diterima bila jaraknya ke titik grid terdekat paling jauh 1/4 langkah grid tingkat itu, dan waktunya diganti dengan waktu titik grid.
3. Gabungkan calon yang jatuh di titik grid sama: simpan `strength` terbesar, catat semua lapisannya, pertahankan pitch bass dan lead.
4. Hitung skor (5.2).
5. Tipiskan per jendela 2 birama. Target jumlah waktu tekan di jendela w adalah (min + (maks − min) × ē_w) × durasi_w, dengan ē_w rata-rata energi ketukan di jendela itu. Calon diambil dari skor tertinggi, dan calon yang melanggar jarak minimal terhadap calon terpilih dilewati. Di Sulit, posisi seperempat ketukan hanya boleh dipakai calon berskor persentil 75 ke atas, paling banyak dua berturut-turut.
6. Isi kekurangan. Bila jendela tetap di bawah target minimal karena calonnya kurang, tambahkan nada di ketukan dengan kekuatan onset gabungan tertinggi. Langkah ini dilewati untuk `komposisi` dan untuk jendela yang seluruh energinya di bawah 0,1 (jeda musik).
7. Bentuk hold (5.4) dan akor (5.5).
8. Tentukan lajur (bagian 6).
9. Validasi (bagian 7). Pelanggaran jarak, jack, dan hold diperbaiki dengan membuang nada berskor terendah, lalu validasi diulang. Generator tidak pernah mengembalikan chart yang gagal validasi.
10. Urutkan nada menurut `t` lalu `lane`, dan isi `id` dengan indeksnya. Bila `meta.songId` berawalan `spotify:`, nada sebelum detik ke-3 dibuang, apa pun origin analisisnya (`grid-ketuk`, `analisis` dari pasangan berkas lokal, atau `impor`), karena lagu Spotify tidak bisa dimulai dari waktu negatif ([04-ARSITEKTUR.md](04-ARSITEKTUR.md) bagian 4).

### 5.4 Hold

- Calon hold adalah peristiwa dengan `dur` minimal sebesar hold minimal tingkat. Ketukan diubah ke detik memakai selang ketukan setempat.
- Ujung hold dibulatkan turun ke titik grid tingkat itu. Bila ada nada berikutnya di lajur yang sama, ujung dimajukan agar tersisa celah 1/4 ketukan (1/16 not). Hold yang menjadi lebih pendek dari minimal diubah menjadi tap.
- Ujung hold tidak melewati awal bagian, supaya permainan dari checkpoint selalu dimulai bersih.
- Di Mudah dan Sedang tidak ada nada lain selama hold berlangsung. Di Sulit dan Ahli boleh ada nada di lajur lain.

Celah dan konversi itu mengikuti kebiasaan pembuat chart genre ini. Dokumentasi Rock Band Network meminta jarak minimal 1/32 not antara ujung sustain dan nada berikutnya dan menyebut 1/16 not sebagai standar ([Guitar and bass authoring, t.t.](https://web.archive.org/web/20261205062549/http://docs.c3universe.com/rbndocs/index.php?title=Guitar_and_Bass_Authoring)), dan tutorial komunitas mengubah sustain yang terlalu pendek menjadi nada biasa ([mariteaux, t.t.](https://mariteaux.somnolescent.net/modding/guitar-hero/tutorials/authoring-lower-difficulties/)). Yang diambil dari sumber itu hanya aturan jarak waktu; nama, warna, dan tampilan game lain tidak dipakai.

### 5.5 Akor

- Aksen kuat adalah titik grid berskor gabungan di persentil 90 ke atas yang juga downbeat atau awal bagian. Di Sulit dan Ahli, ketukan biasa berskor persentil 90 ke atas juga dihitung aksen.
- Batas frekuensi awal: Sedang paling banyak 1 akor per 2 birama, Sulit 1 per birama, Ahli 2 per birama.
- Nada utama akor memakai lajur hasil kontur (bagian 6). Nada kedua di lajur sebelahnya ke arah tengah. Nada ketiga (Ahli, 5 lajur) di sisi lain, sehingga ketiganya bersebelahan.
- Untuk lapisan `chord` berpitch, akor bernada dasar lebih tinggi ditempatkan lebih ke kanan, dan akor yang sama di satu bagian selalu memakai pasangan lajur yang sama. Dokumentasi Rock Band Network memberi saran serupa: gerak akor mengikuti tinggi nada, dan nada atau akor yang sama sebaiknya diwakili lajur yang sama sepanjang lagu bila memungkinkan.
- Mudah tidak punya akor. Panduan komunitas genre ini juga meniadakan akor di tingkat termudah dan hanya memakai tiga tombol ([mariteaux, t.t.](https://mariteaux.somnolescent.net/modding/guitar-hero/tutorials/authoring-lower-difficulties/)).

### 5.6 Determinisme

Seed chart diambil dari `meta.seed` bila diberikan. Bila tidak, seed dihitung dengan `hash(songId + '|' + difficulty + '|' + laneCount)` dari `src/core/hash.ts`. Semua pilihan acak memakai satu RNG berbenih dari `src/core/rng.ts` dengan urutan pemanggilan tetap, dan RNG hanya dipakai untuk memecah skor yang sama serta memilih lajur nada tanpa pitch. Generator tidak memakai `Math.random`, waktu sistem, atau urutan iterasi yang tidak pasti. Masukan dan seed yang sama selalu menghasilkan JSON chart yang identik.

## 6. Pemetaan lajur mengikuti pola bass

### 6.1 Prinsip

Brief menetapkan: nada naik digeser ke kanan, nada turun ke kiri, dan nada sama tetap di lajur yang sama kecuali terlalu rapat. Awal frasa ditempatkan menurut register (rendah di kiri, tinggi di kanan). Tanpa pitch, pita frekuensi menentukan kecenderungan, ditambah RNG berbenih. Aturan rinci di bawah menerjemahkan prinsip itu menjadi langkah yang bisa diuji.

### 6.2 Aturan rinci

1. Lajur yang tersedia: Mudah 0 sampai 2, Sedang 0 sampai 3, Sulit dan Ahli semua lajur. L adalah jumlah lajur yang tersedia.
2. Kontur dihitung per lapisan. Selisih pitch Δ dibandingkan dengan nada sebelumnya dari lapisan yang sama. Di Ahli, lead dan bass masing-masing punya kontur sendiri.
3. Frasa adalah deret nada berpitch dari satu lapisan yang tidak terputus jeda. Frasa baru dimulai bila jarak dari awal nada sebelumnya minimal 2 ketukan, atau di awal bagian.
4. Langkah kontur: Δ = 0 berarti 0 lajur; |Δ| 1 sampai 4 semitone berarti 1 lajur searah; |Δ| 5 semitone atau lebih berarti 2 lajur searah.
5. Posisi relatif setiap nada frasa adalah jumlah langkah sejak nada pertama. Bila selisih posisi relatif terbesar dan terkecil melebihi L − 1, frasa dibelah di lompatan pitch terbesarnya. Pembelahan diulang sampai setiap potongan muat.
6. Lajur awal potongan mengikuti register. pLow dan pHigh adalah persentil 10 dan 90 pitch semua peristiwa berpitch di lagu:

   ```text
   r              = clamp((p_awal - pLow) / (pHigh - pLow), 0, 1)
   lajur_register = round(r * (L - 1))
   lajur_awal     = clamp(lajur_register, -posisi_min, (L - 1) - posisi_maks)
   ```

   Batas kedua memastikan seluruh potongan muat tanpa menabrak tepi.
7. Lajur nada adalah lajur awal ditambah posisi relatifnya.
8. Nada yang mendarat di lajur yang sama dengan nada sebelumnya di lajur itu, dengan jarak kurang dari batas jack, dipindah ke lajur sebelah. Arahnya berlawanan dengan arah nada berikutnya (lihat satu nada ke depan). Bila nada berikutnya sama atau tidak ada, pindahnya ke arah tengah. Bila lajur itu di luar batas, pakai sisi lainnya. Nada berikutnya tetap dihitung dari lajur asal, bukan dari lajur pindahan.
9. Bila lajur pindahan juga melanggar batas jack, nada ulang itu dibuang.
10. Dua nada dari lapisan berbeda pada waktu yang sama yang mendapat lajur sama: bila tingkat itu boleh akor di titik tersebut, salah satunya digeser ke lajur sebelah menjadi akor; bila tidak, nada berskor lebih rendah dibuang.

### 6.3 Contoh bertahap

Contoh ini memakai garis bass dua birama pada 104 BPM, tempo Planet Xylo. Nadanya dikarang untuk contoh, bukan komposisi final T06. Satu ketukan sama dengan 60 / 104 = 0,577 s, dan setengah ketukan 0,288 s. Rentang pitch lagu dianggap pLow = 36 (C2) dan pHigh = 52 (E3).

Langkah 1: tulis nada, selisih, dan langkah kontur.

| No | Ketukan | Waktu (s) | Nada | MIDI | Δ | Langkah | Posisi relatif |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 1 | 0,000 | E2 | 40 | awal | awal | 0 |
| 2 | 1,5 | 0,288 | E2 | 40 | 0 | 0 | 0 |
| 3 | 2 | 0,577 | G2 | 43 | +3 | +1 | 1 |
| 4 | 3 | 1,154 | A2 | 45 | +2 | +1 | 2 |
| 5 | 3,5 | 1,442 | B2 | 47 | +2 | +1 | 3 |
| 6 | 4 | 1,731 | A2 | 45 | −2 | −1 | 2 |
| 7 | 4,5 | 2,019 | G2 | 43 | −2 | −1 | 1 |
| 8 | 5 | 2,308 | E2 | 40 | −3 | −1 | 0 |
| 9 | 6 | 2,885 | E3 | 52 | +12 | +2 | 2 |
| 10 | 6,5 | 3,173 | D3 | 50 | −2 | −1 | 1 |
| 11 | 7 | 3,462 | B2 | 47 | −3 | −1 | 0 |
| 12 | 8 | 4,038 | G2 | 43 | −4 | −1 | −1 |
| 13 | 8,5 | 4,327 | A2 | 45 | +2 | +1 | 0 |

Langkah 2, untuk Sedang dengan 4 lajur (L − 1 = 3): posisi relatif berkisar −1 sampai 3. Selisihnya 4, lebih dari 3, jadi frasa dibelah di lompatan terbesar, yaitu E2 ke E3 (+12) antara nada 8 dan 9.

- Potongan A (nada 1 sampai 8) berposisi 0, 0, 1, 2, 3, 2, 1, 0, jadi muat dalam 0 sampai 3. Lajur register E2: r = (40 − 36) / 16 = 0,25, dan round(0,25 × 3) = 1. Batas muatnya [0 − 0, 3 − 3] = [0, 0], jadi lajur awalnya 0.
- Potongan B (nada 9 sampai 13) dihitung ulang dari nada 9 dan berposisi 0, −1, −2, −3, −2, jadi muat dalam −3 sampai 0. Lajur register E3: r = 1, jadi lajur 3. Batas muatnya [3, 3], jadi lajur awalnya 3.

Langkah 3: lajur sama dengan lajur awal ditambah posisi. Potongan A menjadi 0, 0, 1, 2, 3, 2, 1, 0, dan potongan B menjadi 3, 2, 1, 0, 1.

Langkah 4: periksa jack. Nada 1 dan 2 sama-sama di lajur 0 dengan jarak 0,288 s, di atas batas jack Sedang 0,25 s, jadi keduanya tetap di lajur 0.

Langkah 5: periksa jarak dan kepadatan. Jarak terdekat 0,288 s, di atas jarak minimal Sedang 0,20 s. Ada 13 waktu tekan dalam 4,615 s, yaitu 2,8 nada per detik, di dalam target Sedang 1,8 sampai 3,2.

Hasilnya, dengan waktu mengalir ke bawah:

```text
waktu (s)  nada   lajur 0  1  2  3
0,000      E2           ●  .  .  .
0,288      E2           ●  .  .  .
0,577      G2           .  ●  .  .
1,154      A2           .  .  ●  .
1,442      B2           .  .  .  ●
1,731      A2           .  .  ●  .
2,019      G2           .  ●  .  .
2,308      E2           ●  .  .  .
2,885      E3           .  .  .  ●   lompatan oktaf, potongan baru
3,173      D3           .  .  ●  .
3,462      B2           .  ●  .  .
4,038      G2           ●  .  .  .
4,327      A2           .  ●  .  .
```

Bass yang naik dari E2 ke B2 tampak sebagai tangga ke kanan, turunnya sebagai tangga ke kiri, dan lompatan oktaf ke E3 sebagai loncatan ke lajur paling kanan.

Untuk Mudah (3 lajur, grid 1 ketukan), hanya nada yang jatuh di ketukan dipakai: nada 1, 3, 4, 6, 8, 9, 11, dan 12. Langkahnya +1, +1, 0, −2, +2, −2, −1, sehingga posisinya 0, 1, 2, 2, 0, 2, 0, −1. Rentang −1 sampai 2 berselisih 3, melebihi L − 1 = 2, jadi frasa dibelah di E2 ke E3. Potongan kedua (E3, B2, G2) masih terlalu lebar dan dibelah lagi di lompatan E3 ke B2 (−5). Lajur akhirnya 0, 1, 2, 2, 0, 2, 1, 0. Delapan nada dalam 4,615 s berarti 1,73 nada per detik, jarak terdekatnya 0,577 s, dan A2 yang berulang di lajur 2 berjarak 0,577 s, di atas batas jack Mudah 0,44 s.

Untuk melihat aturan nada ulang yang terlalu rapat, misalkan Sulit menambah isian A2 di ketukan 3,25 (t = 1,298 s), di antara nada 4 dan 5. Dengan 4 lajur, potongan A berposisi 0, 0, 1, 2, 2, 3, 2, 1, 0 dan tetap muat, jadi lajur awalnya 0. A2 isian mendarat di lajur 2, sama dengan nada 4, dengan jarak 0,144 s, di bawah batas jack Sulit 0,15 s. Nada berikutnya (B2) naik, maka isian dipindah ke arah berlawanan, yaitu lajur 1. B2 tetap dihitung dari lajur asal 2 sehingga mendarat di lajur 3. Urutan lajur 2, 1, 3 dimainkan sebagai pola bolak-balik pendek yang lalu naik.

### 6.4 Nada tanpa pitch

Lajur kecenderungan untuk pita b adalah round(b / 3 × (L − 1)):

| Pita | 3 lajur | 4 lajur | 5 lajur |
| --- | --- | --- | --- |
| 0 | 0 | 0 | 0 |
| 1 | 1 | 1 | 1 |
| 2 | 1 | 2 | 3 |
| 3 | 2 | 3 | 4 |

Lajur nada adalah lajur kecenderungan ditambah g. Nilai g (−1, 0, atau +1) diambil dari RNG berbenih dengan peluang 0,25, 0,5, dan 0,25, lalu dibatasi ke lajur yang tersedia. Bila hasilnya melanggar batas jack atau bertabrakan dengan nada lain di waktu yang sama, pilihan lain dicoba dengan urutan 0, +1, −1. Bila tiga nada tanpa pitch terakhir berada di lajur yang sama, g = 0 tidak dipakai, supaya pola tidak monoton.

### 6.5 Dasar rancangan

TaikoNation mendefinisikan patterning sebagai "the placement of game objects in relation to each other to form congruent patterns based on events in the song" dan menyebutnya penanda penting mutu chart ([Halina dan Guzdial, 2021](https://arxiv.org/abs/2107.12506)). Mengikuti kontur bass adalah cara sederhana untuk membuat pola yang berhubungan dengan isi lagu.

Pedoman Rock Band Network meminta nada yang sama diwakili lajur yang sama sepanjang lagu bila memungkinkan, dan akor bergerak ke kanan saat nadanya naik. Aturan 5 dan 6 menjaga konsistensi itu di dalam satu potongan frasa. Di antara potongan, konsistensi dikorbankan supaya arah naik turun tetap benar.

Pendekatan berbasis pembelajaran mesin (Dance Dance Convolution, GenéLive!, TaikoNation, dan [Liang dkk., 2019](https://doi.org/10.1007/978-3-030-34644-7_11)) memerlukan banyak chart buatan manusia sebagai data latih; Liang dkk. memakai 1.655 beatmap dari sekitar 300 pembuat. Fantastic Beat tidak punya data semacam itu, dan chart orang lain adalah karya pembuatnya. Aturan eksplisit juga lebih mudah dijelaskan kepada pemain dan diuji.

## 7. Aturan validasi chart

`charts.validate(chart)` mengembalikan daftar pelanggaran; daftar kosong berarti chart sah. Setiap pesan diawali kode aturan, misalnya `V08 nada 41 (12,345 s): jarak 0,150 s ke waktu tekan sebelumnya, minimal 0,200 s`. Dua waktu dianggap sama bila selisihnya di bawah 1 ms. Ketukan diubah ke detik memakai selang ketukan setempat dari `chart.beats`.

| Kode | Aturan |
| --- | --- |
| V01 | `notes` urut menurut `t` lalu `lane`, dan `id` sama dengan indeksnya. |
| V02 | `lane` dari 0 sampai `laneCount - 1` dan berada dalam batas tingkat: Mudah paling besar 2, Sedang paling besar 3. |
| V03 | `t ≥ 0` dan `t + dur ≤ durationSec`. Bila `meta.songId` berawalan `spotify:`, `t ≥ 3` (lead-in Spotify). |
| V04 | Tidak ada dua nada dengan `lane` dan `t` yang sama. |
| V05 | `dur` bernilai 0 atau minimal sebesar hold minimal tingkat. |
| V06 | Nada berikutnya di lajur yang sama mulai paling cepat 1/4 ketukan setelah ujung hold, sehingga tidak ada nada di dalam hold. |
| V07 | Di Mudah dan Sedang, tidak ada nada di lajur lain selama hold berlangsung. |
| V08 | Dua waktu tekan berurutan berjarak minimal sebesar jarak minimal tingkat; nada akor dihitung satu waktu tekan. |
| V09 | Dua nada berurutan di lajur yang sama berjarak minimal sebesar batas jack (1,25 kali jarak minimal). |
| V10 | Jumlah nada per waktu tekan: Mudah 1; Sedang dan Sulit paling banyak 2; Ahli paling banyak 2 pada 4 lajur dan 3 pada 5 lajur. |
| V11 | Kepadatan rentang aktif berada dalam target tingkat dengan toleransi 10% (definisi di 5.1). |
| V12 | Ujung hold tidak melewati awal bagian. |
| V13 | `beats`, `downbeats`, dan `sections` urut naik; setiap downbeat ada di `beats`; panjang `energy` sama dengan `beats`; nilai energi 0 sampai 1. |
| V14 | `laneCount` bernilai 4 atau 5, `difficulty` anggota `DIFFICULTIES`, dan semua angka berhingga. |

## 8. Grid ketukan untuk lagu Spotify

### 8.1 Mengapa audio Spotify tidak dianalisis

Kebijakan Developer Spotify, pada versi yang berlaku mulai 7 Januari 2027, memuat larangan "Do not analyze the Spotify Content or the Spotify Service for any purpose" di butir III.13 ([Spotify Developer Policy](https://developer.spotify.com/policy)). Endpoint Audio Features dan Audio Analysis, yang dulu memberi tempo dan posisi ketukan, tidak bisa dipakai aplikasi baru yang didaftarkan sejak 27 November 2024 maupun aplikasi mode pengembangan lama yang tidak mengajukan perpanjangan ([Spotify, 2024](https://developer.spotify.com/blog/2024-11-27-changes-to-the-web-api)). Karena itu Fantastic Beat tidak mengunduh, merekam, atau menganalisis audio Spotify. Nada untuk lagu Spotify dibuat dari grid yang dibangun dari ketukan pemain.

Kebijakan yang sama melarang pembuatan game (III.2) dan sinkronisasi rekaman suara dengan media visual (III.6). Pemilik proyek memutuskan tetap membuat integrasi Spotify untuk pemakaian pribadi setelah mengetahui larangan itu. Grid ketukan menghindari analisis audio, tetapi tidak menghapus pelanggaran III.2 dan III.6, sehingga Spotify tetap bisa menonaktifkan Client ID aplikasi kapan saja. Keputusan lengkap, kewajiban yang menyertainya, dan alternatif yang tidak dipilih ada di [05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md). Bila Client ID dinonaktifkan, jalur grid ketukan di bawah tetap bisa dipakai tanpa API Spotify, misalnya untuk Mode Musik Luar yang tercatat di roadmap.

### 8.2 Estimasi tempo dari ketukan pemain

`charts.estimateTempoFromTaps(tapTimesSec)` menerima waktu-lagu setiap ketukan pemain. Layar persiapan meminta pemain mulai mengetuk di hitungan "satu" sebuah birama, minimal 8 kali (brief). Langkahnya:

1. Hitung selang antarketukan dan mediannya, T0.
2. Beri nomor ketukan: k_0 = 0, lalu k_i = k_(i−1) + max(1, round(selang_i / T0)). Ketukan yang terlewat menaikkan nomor sebanyak 2. Ketukan ganda, yaitu selang di bawah 0,5 T0, dibuang.
3. Cocokkan garis lurus t_i = a + T × k_i dengan kuadrat terkecil.
4. Buang ketukan dengan sisa lebih dari 3 kali MAD atau lebih dari 60 ms, lalu cocokkan ulang satu kali.
5. Kembalikan `bpm = 60 / T`; `firstBeatSec = a`, yaitu waktu hasil regresi untuk ketukan pertama yang dianggap hitungan satu; `stabilityMs` berisi simpangan baku sisa dalam ms; dan `count` berisi jumlah ketukan yang dipakai.

Regresi lebih teliti daripada membagi selang total dengan jumlah ketukan, karena semua ketukan ikut menentukan kemiringan garis. Untuk N ketukan berurutan dengan getaran σ, galat baku periodenya adalah:

```text
SE(T) = sigma / sqrt(N * (N^2 - 1) / 12)
```

Dengan σ = 20 ms seperti uji T05, pada 120 BPM:

| Jumlah ketukan N | SE(T) | SE(BPM) | Geser 3 menit kemudian (1 SE) |
| --- | --- | --- | --- |
| 8 | 3,09 ms | 0,74 | 1,1 s |
| 16 | 1,08 ms | 0,26 | 0,39 s |
| 32 | 0,38 ms | 0,09 | 0,14 s |
| 64 | 0,14 ms | 0,03 | 0,05 s |

Tabel ini memperlihatkan dua hal. Uji T05 (16 ketukan bergetar 20 ms meleset kurang dari 1 BPM) akan lulus dengan longgar. Namun galat 0,26 BPM tetap menumpuk menjadi geser sekitar 0,4 detik di akhir lagu 3 menit, karena grid mengandaikan tempo tetap. Akibatnya bagi rancangan:

- 8 ketukan cukup untuk mulai, tetapi layar persiapan sebaiknya mengajak pemain terus mengetuk sampai sekitar 32 ketukan. Layar itu juga bisa menampilkan perkiraan geser di akhir lagu, dihitung dari `stabilityMs`, `count`, dan durasi lagu dengan rumus di atas.
- Sinkron adaptif ([04-ARSITEKTUR.md](04-ARSITEKTUR.md) bagian 4) sebaiknya tetap menyala untuk lagu Spotify (default ya, `settings.spotify.adaptiveSync`); bila dimatikan, geser grid tidak dikoreksi. Dengan koreksi paling banyak 40 ms per jendela 16 penilaian, sinkron itu bisa mengejar geser sekitar 5 ms per detik bila pemain menekan 2 nada per detik.
- Saran BPM dari layanan pihak ketiga (`source: 'layanan-tempo'`, dibahas di [05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md)) tetap memerlukan fase dari ketukan pemain. Bila BPM itu dibulatkan ke bilangan bulat, galat pembulatan sampai 0,5 BPM pada 120 BPM sudah menggeser grid sekitar 0,75 detik dalam 3 menit, jadi BPM layanan sebaiknya hanya dipakai sebagai T0 di langkah 2.
- Lagu yang direkam tanpa metronom atau berubah tempo tetap akan bergeser dari grid. Untuk lagu seperti itu, pasangan berkas lokal atau paket impor lebih cocok.

### 8.3 Asinkroni negatif rata-rata

Saat orang mengetuk mengikuti bunyi yang teratur, ketukannya cenderung mendahului bunyi. Aschersleben merangkumnya sebagai "Taps usually precede clicks by several tens of milliseconds", dan gejala ini disebut negative mean asynchrony atau NMA ([Aschersleben, 2002](https://doi.org/10.1006/brcg.2001.1304)). Ulasan van der Steen dan Keller menambahkan bahwa besarnya berbeda antarkondisi dan antarkelompok, dengan perbedaan antarindividu yang biasanya besar ([van der Steen dan Keller, 2013](https://doi.org/10.3389/fnhum.2013.00253)). Ulasan Repp tentang literatur ketukan sinkron membahas NMA sebagai salah satu dari delapan bagiannya ([Repp, 2005](https://doi.org/10.3758/BF03206433); lanjutannya [Repp dan Su, 2013](https://doi.org/10.3758/s13423-012-0371-2)). Sebuah pracetak lintas budaya bahkan melaporkan bahwa NMA tidak muncul pada semua kelompok manusia ([Lagarde, 2021](https://arxiv.org/abs/2107.03971)). Angka rentang NMA yang lebih rinci, misalnya perbedaan antara pemusik dan bukan pemusik, belum terverifikasi untuk dokumen ini.

Akibatnya bagi grid ketukan:

1. Fase dari ketukan pemain cenderung lebih awal beberapa puluh milidetik daripada ketukan yang benar-benar terdengar.
2. Fase itu tidak dikoreksi dengan angka tetap. Pemain yang sama mengetuk di layar persiapan dan menekan saat bermain, dan keduanya diubah ke waktu-lagu lewat `toSongTime` yang sama. Bias itu muncul di kedua sisi dan sebagian besar saling meniadakan. Koreksi tetap justru menambah galat bagi pemain yang asinkroninya berbeda dari angka koreksi.
3. Sisa perbedaan ditangani sinkron adaptif. Contohnya persiapan dibuat satu orang lalu dimainkan temannya, atau cara mengetuk pemain berubah antara layar persiapan (hanya mendengar) dan saat bermain (melihat nada datang).
4. Kalibrasi offset mengukur selisih rata-rata ketukan pemain terhadap klik metronom yang waktunya diketahui. Angka itu sudah memuat asinkroni pemain dan berlaku sama untuk ketukan persiapan dan tekanan saat bermain, jadi tidak perlu koreksi NMA terpisah.

### 8.4 Membangun analisis dari grid

`charts.analysisFromGrid({ durationSec, bpm, firstBeatSec, beatsPerBar, seed })` bekerja sebagai berikut:

- T = 60 / bpm. `beats` berisi firstBeatSec + k × T untuk setiap bilangan bulat k dengan 0 ≤ t < durationSec, termasuk ketukan sebelum ketukan pertama pemain.
- `downbeats` berisi ketukan dengan k kelipatan `beatsPerBar`, karena ketukan pertama pemain dihitung "satu".
- `tempo` berisi `[{ t: 0, bpm }]`. `energy` bernilai 0,6 untuk setiap ketukan karena tidak ada informasi audio.
- `sections` dimulai di `t = 0`, lalu setiap 8 birama sejak downbeat pertama.
- `events` diisi pola metrik sintetis, bukan isi lagu. Untuk 4/4: downbeat pita 0 kekuatan 1,0; ketukan ketiga pita 0 kekuatan 0,8; ketukan kedua dan keempat pita 2 kekuatan 0,8; setengah ketukan pita 3 kekuatan 0,5; seperempat ketukan pita 3 kekuatan 0,3. Untuk birama lain: downbeat pita 0 kekuatan 1,0 dan ketukan lain pita 2 kekuatan 0,7. RNG berbenih mengubah kekuatan sebesar ±0,1 per pola 2 birama, dan pola yang sama diulang di dalam satu bagian supaya chart terasa tersusun. Awal birama terakhir tiap bagian mendapat peristiwa pita 1 berdurasi 2 ketukan sebagai calon hold.
- `origin` bernilai `grid-ketuk` dan `generator` bernilai `grid-ketuk@1`.

Chart dari grid mengikuti ketukan, tetapi tidak mengikuti melodi, garis bass, atau jeda lagu. Ini batas mode Spotify yang perlu diketahui pemain.

Pasangan berkas lokal (`source: 'pasangan-lokal'`) memakai analisis dari berkas lokal lagu yang sama, sementara audionya tetap diputar Spotify. Versi lokal dan versi Spotify bisa berbeda panjang hening di awalnya, jadi pemain mengetuk 8 kali saat lagu Spotify diputar. Median selisih antara ketukan hasil regresi dan ketukan analisis terdekat menjadi geseran yang ditambahkan ke semua waktu analisis. Aplikasi memperingatkan bahwa versinya mungkin berbeda bila salah satu kriteria ini terpenuhi: durasi berkas berbeda lebih dari 2 detik dari `durationMs` lagu Spotify, atau BPM hasil ketukan berbeda lebih dari 1% dari BPM analisis. Teks peringatannya ada di [03-LAYAR-DAN-ALUR.md](03-LAYAR-DAN-ALUR.md) bagian 13. Tidak ada kontrol geser fase manual di v0.1.

### 8.5 Sinkron saat bermain

Mode Spotify memakai toleransi Santai dan efek suara mati (brief). Jam diperkirakan dari state pemutar ditambah sinkron adaptif, seperti di [04-ARSITEKTUR.md](04-ARSITEKTUR.md) bagian 4.

Usulan untuk T12 dan T14 yang belum masuk kontrak: setelah lagu Spotify selesai dimainkan, cocokkan garis lurus antara `deltaMs` penilaian (selain Meleset) dan waktu-lagu. Kemiringan garis itu memperkirakan sisa galat tempo. Perbaiki `bpm` dan `firstBeatSec` di `SpotifyPrep`, lalu simpan dengan `updatedAt` baru, sehingga main berikutnya lebih pas tanpa pemain perlu mengetuk ulang. Kolom yang dibutuhkan sudah ada di `SpotifyPrep`.

## 9. Paket chart

Paket berisi `SongAnalysis`, bukan `Chart`. Penerima bisa membuat chart untuk semua tingkat dan jumlah lajur, dan hasilnya sama persis dengan milik pengirim selama versi generatornya sama, karena generator deterministik. Paket tidak pernah berisi audio.

```json
{
  "format": "fantastic-beat-pack",
  "version": 1,
  "songId": "lokal:0123456789abcdef0123456789abcdef01234567",
  "title": "Contoh Lagu",
  "artist": "Contoh Artis",
  "analysis": {
    "version": 1,
    "durationSec": 4.0,
    "tempo": [{ "t": 0, "bpm": 120 }],
    "beats": [0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5],
    "downbeats": [0.5, 2.5],
    "beatsPerBar": 4,
    "sections": [{ "t": 0, "label": "Bagian 1" }],
    "events": [
      { "t": 0.5, "dur": 0.45, "layer": "bass", "strength": 0.9, "pitch": 40, "band": 0 },
      { "t": 0.5, "dur": 0, "layer": "onset", "strength": 1.0, "band": 0 },
      { "t": 1.0, "dur": 0, "layer": "onset", "strength": 0.7, "band": 2 },
      { "t": 1.5, "dur": 0.45, "layer": "bass", "strength": 0.8, "pitch": 43, "band": 0 }
    ],
    "energy": [0.8, 0.6, 0.7, 0.6, 0.8, 0.6, 0.7],
    "origin": "analisis",
    "generator": "analisis@1"
  }
}
```

Aturan paket:

- `songId` memakai bentuk kontrak: `bawaan:<id>`, `lokal:<sha1>`, atau `spotify:<trackId>`.
- `exportPack` menulis JSON tanpa spasi berlebih. Nama berkas yang disarankan `<judul>.fbpack.json`, dibagikan lewat `platform.shareText`.
- `importPack` memeriksa bahwa JSON sah; `format` dan `version` cocok; `analysis.version` bernilai 1; semua angka berhingga; `durationSec` lebih dari 0; `beats`, `downbeats`, `sections`, dan `events` urut; setiap downbeat ada di `beats`; panjang `energy` sama dengan `beats`; `layer` dikenal; `pitch` 0 sampai 127; `band` 0 sampai 3; `strength` dan `energy` 0 sampai 1; dan ukuran teksnya paling besar 5 MB. Kolom tak dikenal diabaikan.
- Paket yang gagal ditolak dengan `AppError` berpesan Indonesia yang menyebut kolom bermasalah, tanpa menyentuh data lama. Kontrak belum punya kode galat khusus paket, jadi sementara dipakai `tidak-dikenal`.
- Setelah impor, `analysis.origin` diganti `impor`, sedangkan `analysis.generator` dipertahankan sebagai jejak asal.
- Ekspor tersedia di Detail lagu untuk lagu lokal dan lagu Spotify yang persiapan ketukannya sudah ada. Impor hanya ada di Persiapan ketukan lagu Spotify ([03-LAYAR-DAN-ALUR.md](03-LAYAR-DAN-ALUR.md) bagian 13), dan hasilnya disimpan sebagai `SpotifyPrep` dengan `source: 'impor'`. Paket ber-`songId` `lokal:` dari teman dipakai dengan cara yang sama: pemain memilih lagu Spotify yang cocok secara manual, lalu mengetuk 8 kali untuk menyamakan awal lagu. v0.1 tidak punya impor paket untuk lagu lokal, karena berkas lokal yang sama selalu bisa dianalisis ulang.
- Versi format naik bila bentuk `ChartPack` atau `SongAnalysis` berubah, dan `importPack` menolak versi yang tidak dikenal dengan pesan yang jelas.

## 10. Rencana evaluasi

### 10.1 Uji otomatis

Kriteria selesai T05 dan T07 di [TUGAS.md](TUGAS.md) menjadi uji wajib. Uji tambahan yang diusulkan:

- Klik 60, 120, dan 180 BPM: tempo tidak jatuh ke setengah atau dua kali lipat.
- Klik dengan getaran acak: deret ketukan hasil pemrograman dinamis tetap utuh.
- Klik dengan aksen di ketukan pertama tiap birama: fase downbeat benar.
- Sinus bass yang naik lalu turun: urutan nada dan arah lajurnya benar.
- Contoh bertahap di bagian 6.3 dijadikan uji, dan lajur hasil generator harus sama persis.
- Lima lagu bawaan dengan empat tingkat serta 4 dan 5 lajur (40 chart) lolos `validate`, dan kepadatannya dicatat di STATUS.md.

### 10.2 Metrik mir_eval

[mir_eval](https://github.com/mir-evaluation/mir_eval) adalah pustaka Python berlisensi MIT yang mengimplementasikan metrik MIR yang umum dipakai ([Raffel dkk., 2014](https://doi.org/10.5281/zenodo.1416528)). Rilis terakhirnya 0.8.2 (25 Februari 2025). Nilai bawaan di bawah dibaca dari kode sumbernya.

| Yang diukur | Fungsi | Jendela bawaan | Catatan |
| --- | --- | --- | --- |
| Onset | `onset.f_measure` | ±50 ms (`window=0.05`) | sama dengan target T07 |
| Ketukan | `beat.f_measure` | ±70 ms (`f_measure_threshold=0.07`) | `beat.evaluate` membuang ketukan sebelum detik ke-5 (`min_beat_time=5.0`) |
| Ketukan | `beat.cemgil` | σ = 40 ms | galat Gaussian per ketukan, juga terhadap variasi tingkat metrik |
| Ketukan | `beat.continuity` (CMLc, CMLt, AMLc, AMLt) | ambang fase dan periode 0,175 | AML juga menerima offbeat, dua kali tempo, dan setengah tempo |
| Ketukan | `beat.p_score` | 0,2 | dicatat sebagai pembanding |
| Ketukan | `beat.information_gain` | 41 bin | dicatat sebagai pembanding |
| Tempo | `tempo.detection` | ±8% (`tol=0.08`) | memerlukan dua tempo rujukan beserta bobotnya |
| Nada bass | `transcription.precision_recall_f1_overlap` | onset ±50 ms, pitch ±50 sen, ujung 20% durasi (minimal 50 ms) | untuk lajur cukup onset dan pitch (`offset_ratio=None`) |

mir_eval berjalan di Python, jadi evaluasi lengkap dilakukan manual di mesin pengembang: analisis diekspor sebagai JSON lalu dibandingkan dengan rujukan. Hasilnya dicatat di STATUS.md dan tidak menjadi bagian build. Uji Vitest cukup memakai versi TypeScript sederhana dari F-measure onset dengan jendela yang sama.

Jendela-jendela ini lebih lebar daripada jendela Sempurna di toleransi Ketat (±35 ms). Lolos ±50 ms belum berarti nada terasa pas, jadi uji main tetap perlu.

### 10.3 Lagu bawaan sebagai kunci jawaban

Lagu bawaan dirender dari komposisi yang waktunya pasti. Bila lagu itu dirender, dianalisis dengan pipeline lagu lokal, lalu hasilnya dibandingkan dengan peristiwa komposisinya, kita mendapat kunci jawaban tanpa anotasi manual dan tanpa masalah hak cipta: ketukan dari BPM, onset dari kick, snare, dan hat, serta nada bass dari lapisan bass. Musik sintetis yang bersih lebih mudah dianalisis daripada rekaman sungguhan, jadi angka dari sini adalah batas atas. Untuk rekaman nyata, pemilik proyek bisa memakai beberapa lagu miliknya sendiri yang ketukannya ditandai dengan mengetuk lalu dikoreksi manual. Berkas itu tidak masuk repo.

### 10.4 Mutu chart dan uji main

Ukuran otomatis per chart, dicatat di STATUS.md:

- Kepadatan per tingkat dan per jendela 2 birama.
- Persentase perpindahan lajur yang searah dengan arah pitch. Pengecualian yang wajar hanya di titik belah frasa dan di pindahan jack.
- Jumlah pindahan jack dan jumlah nada yang dibuang.
- Sebaran pemakaian lajur. Lajur yang tidak dipakai selama lebih dari 8 birama di Sulit dan Ahli perlu diperiksa.
- Inklusi antartingkat, yaitu persentase waktu nada di tingkat lebih mudah yang juga ada di tingkat di atasnya. Pada chart Love Live! buatan manusia, lebih dari 97% nada tingkat mudah juga ada di tingkat yang lebih sulit ([Takada dkk., 2023](https://arxiv.org/abs/2202.12823)). Angka ini dipantau, bukan diwajibkan, karena brief menetapkan sumber peristiwa yang berbeda untuk tiap tingkat.

Untuk uji main, pemilik proyek dan temannya memainkan kelima lagu bawaan dan beberapa lagu lokal di tiap tingkat, lalu mencatat bagian yang terasa tidak nyambung dengan musik, pola yang canggung di jari, dan tingkat yang terasa terlalu mudah atau terlalu sulit. Catatan itu menjadi dasar penyetelan parameter di dokumen ini.

## 11. Lisensi pustaka dan jalur peningkatan

### 11.1 Pustaka yang ditimbang untuk v0.1

v0.1 menulis sendiri spectral flux, pelacakan ketukan, dan YIN dalam TypeScript. Algoritmenya pendek dan terdokumentasi di makalahnya, sehingga repo tetap berlisensi MIT dan semuanya bisa diuji di Node. Data versi dan lisensi di bawah diambil dari registri npm dan GitHub pada 9 Desember 2026.

| Pustaka | Versi terakhir (terbit) | Lisensi | Keputusan v0.1 |
| --- | --- | --- | --- |
| [essentia.js](https://www.npmjs.com/package/essentia.js) | 0.1.3 (24 Juni 2021) | AGPL-3.0 | tidak dipakai; lihat 11.2 |
| [aubiojs](https://github.com/qiuxiang/aubiojs) | 0.2.1 (8 November 2022) | kolom lisensi npm kosong; repo GitHub MIT, tetapi ia mengompilasi [aubio](https://github.com/aubio/aubio) yang berlisensi GPL-3.0 dengan Emscripten | tidak dipakai; build yang menyertakannya ikut terikat GPL-3.0 |
| [pitchfinder](https://github.com/peterkhayes/pitchfinder) | 2.3.4 (16 Desember 2025) | "GNU v3" di package.json | tidak dipakai; YIN ditulis sendiri dari makalahnya |
| [meyda](https://www.npmjs.com/package/meyda) | 5.6.3 (21 April 2024) | MIT | tidak perlu; spectral flux per pita cukup ditulis sendiri |
| [pitchy](https://www.npmjs.com/package/pitchy) | 4.1.0 (4 Januari 2024) | MIT | tidak perlu |
| [web-audio-beat-detector](https://www.npmjs.com/package/web-audio-beat-detector) | 8.2.39 (26 Agustus 2026) | MIT | tidak dipakai; README-nya menjelaskan `analyze()` yang mengembalikan tempo, sedangkan generator butuh deret ketukan dan downbeat |
| [realtime-bpm-analyzer](https://www.npmjs.com/package/realtime-bpm-analyzer) | 6.3.1 (27 November 2026) | Apache-2.0 | tidak perlu |
| [@spotify/basic-pitch](https://www.npmjs.com/package/@spotify/basic-pitch) | 1.0.1 (5 Agustus 2022) | Apache-2.0 | peningkatan, lihat 11.3 |
| [onnxruntime-web](https://www.npmjs.com/package/onnxruntime-web) | 1.31.1 (26 Oktober 2026) | MIT | peningkatan, lihat 11.3 |
| [@tensorflow/tfjs](https://www.npmjs.com/package/@tensorflow/tfjs) | 4.22.0 (21 Oktober 2024) | Apache-2.0 | hanya bila Basic Pitch dipakai |

### 11.2 Implikasi lisensi Essentia.js untuk repo MIT

Essentia.js berlisensi AGPL-3.0. Halaman lisensi Essentia menyebut pustakanya tersedia di bawah Affero GPLv3 "for non-commercial applications" dan menawarkan lisensi komersial, sedangkan model terlatihnya berlisensi CC BY-NC-SA 4.0 untuk penggunaan nonkomersial ([Music Technology Group, t.t.](https://essentia.upf.edu/licensing_information.html)).

Dua pasal AGPL-3.0 relevan ([GNU AGPL versi 3](https://www.gnu.org/licenses/agpl-3.0.html)):

- Pasal 5(c) berbunyi "You must license the entire work, as a whole, under this License to anyone who comes into possession of a copy." Bila Essentia.js dibundel ke build web, APK, atau aplikasi iOS, karya gabungan yang dibagikan harus berlisensi AGPL-3.0 secara keseluruhan. Berkas kode Fantastic Beat sendiri tetap boleh berlabel MIT, tetapi rilisnya tidak lagi bisa disebut berlisensi MIT saja.
- Pasal 13 mewajibkan versi yang dimodifikasi menawarkan kode sumber lengkapnya kepada semua pengguna yang memakainya lewat jaringan. Ini relevan untuk versi web yang diunggah ke hosting.

Repo Fantastic Beat memang publik, jadi menyediakan kode sumber bukan beban besar. Masalahnya ada pada label lisensi, pada rilis APK dan iOS yang harus membawa ketentuan AGPL, pada model berlisensi CC BY-NC-SA, dan pada rilis terakhir Essentia.js yang terbit Juni 2021. Karena itu v0.1 tidak memakai Essentia.js. Bila suatu saat diperlukan, pilihannya adalah memindahkan seluruh proyek ke AGPL-3.0 atau memperoleh lisensi komersial dari Music Technology Group, Universitat Pompeu Fabra. Rangkuman ini disusun dari teks lisensi dan bukan nasihat hukum.

### 11.3 Peningkatan setelah v0.1

| Peningkatan | Mengganti atau menambah | Lisensi | Ukuran dan beban |
| --- | --- | --- | --- |
| Beat This! | tahap tempo, ketukan, dan downbeat | kode dan bobot MIT | final0 sekitar 78 MB, small0 sekitar 8,1 MB (checkpoint PyTorch) |
| Basic Pitch | peristiwa lead dan akor, pitch bass di campuran | Apache-2.0 | berkas model sekitar 0,9 MB di paket npm, ditambah TF.js |
| Demucs v4 lewat WebAssembly atau ONNX | memisahkan bass dan drum sebelum analisis | kode MIT, lisensi bobot tidak jelas | bobot 81 MB (htdemucs) atau 53 MB (htdemucs_6s) |
| CREPE | pelacak pitch satu nada untuk stem bass | MIT | model demo TF.js sekitar 2 MB |
| PYIN | YIN dengan ambang probabilistik dan HMM | algoritme, tanpa dependensi | ringan |

Beat This! adalah pelacak ketukan dan downbeat dari ISMIR 2024 yang tidak memerlukan pascaproses DBN; pascaproses minimalnya mengambil puncak per bingkai dan membuang puncak yang berdekatan ([Foscarin dkk., 2024](https://doi.org/10.5281/zenodo.14877490); [repo](https://github.com/CPJKU/beat_this)). README-nya menyatakan kode dan bobot yang dipublikasikan berlisensi MIT, sambil mengingatkan bahwa sebagian data latihnya berhak cipta penuh atau berlisensi Creative Commons terbatas, dan penilaian dampaknya diserahkan kepada pengguna. Masukannya spektrogram log-mel 22.050 Hz dengan n_fft 1.024, hop 441 (20 ms), dan 128 pita mel dari 30 sampai 11.000 Hz. Ekspor ONNX komunitas untuk final0 ([shiwano/beat-this-onnx](https://github.com/shiwano/beat-this-onnx), MIT) memakai fp32 dan opset 17, dengan keluaran logit ketukan dan downbeat per bingkai 20 ms. Di browser, model itu dijalankan [onnxruntime-web](https://www.npmjs.com/package/onnxruntime-web) 1.31.1 (MIT), yang berkas WASM-nya berukuran 14,85 sampai 29,52 MB. Ukuran ini berat untuk HP dan kecepatannya di iPhone 12 belum diukur. Kandidat yang realistis adalah model small yang diekspor sendiri dan hanya dijalankan bila pemain memintanya.

Basic Pitch adalah model transkripsi nada polifonik yang tidak terikat instrumen, terbit di ICASSP 2022 ([Bittner dkk., 2022](https://doi.org/10.1109/ICASSP43922.2022.9746549)). Paket TypeScript-nya, [@spotify/basic-pitch](https://www.npmjs.com/package/@spotify/basic-pitch) 1.0.1 ([repo](https://github.com/spotify/basic-pitch-ts)), menerima audio mono 22.050 Hz dengan hop 256 (86 bingkai per detik), sama dengan laju dan hop analisis v0.1. Makalahnya berfokus pada rekaman polifonik satu kelas instrumen, dan modelnya tidak dilatih pada campuran banyak instrumen, jadi mutunya pada lagu lengkap perlu diuji. Pada uji makalahnya, berkas 7 menit 45 detik diproses dalam 24 detik dengan memori puncak 951 MB di MacBook Pro 2017, angka yang menandakan beban berat untuk HP. Basic Pitch adalah pustaka riset buatan Spotify, tetapi memakainya tidak melibatkan API atau konten Spotify; ia hanya akan menganalisis berkas lokal.

Demucs v4 (Hybrid Transformer Demucs; [Rouard dkk., 2023](https://doi.org/10.1109/ICASSP49357.2023.10096956)) memisahkan lagu menjadi drum, bass, vokal, dan sisanya. Repo lamanya, [facebookresearch/demucs](https://github.com/facebookresearch/demucs), sudah diarsipkan, dan pengembangan berlanjut di [adefossez/demucs](https://github.com/adefossez/demucs) (MIT). README-nya menyatakan lisensi bobot tidak jelas: MusDB berisi data yang hanya boleh dipakai untuk riset, dan varian 6 sumber dilatih dengan data internal Meta. Port C++ [demucs.cpp](https://github.com/sevagh/demucs.cpp) (MIT) bisa dikompilasi ke WebAssembly. Demo browsernya, [free-music-demixer](https://github.com/sevagh/free-music-demixer) (sudah diarsipkan), tidak menyertakan bobot; bobot float16 berukuran 81 MB untuk htdemucs dan 53 MB untuk htdemucs_6s, dan satu lagu sekitar 7 menit memakan waktu sekitar 41 menit. Dengan angka itu, pemisahan sumber di HP tidak layak untuk v0.x. Jalan yang masuk akal setelah v0.1 adalah fitur analisis dari stem: pemain memilih berkas stem bass hasil pemisahan di komputer untuk dianalisis, sementara audio yang diputar tetap berkas lagu lengkapnya. Bobot Demucs tidak boleh masuk repo atau rilis.

CREPE adalah pelacak pitch satu nada berbasis jaringan konvolusi ([Kim dkk., 2018](https://doi.org/10.1109/ICASSP.2018.8461329); [repo](https://github.com/marl/crepe), MIT). Model bekerja pada 16 kHz dengan langkah 10 ms dan 360 bin pitch selebar 20 sen. Model demo TF.js di cabang gh-pages repo itu berukuran total sekitar 2 MB. CREPE cocok untuk stem bass yang bersih dan kurang cocok untuk campuran penuh.

Pembuatan chart dengan pembelajaran mesin (Dance Dance Convolution, GenéLive!, TaikoNation, STRUM, dan pendekatan transfer learning [An dkk., 2026](https://arxiv.org/abs/2610.14955)) tidak direncanakan; alasannya ada di bagian 6.5.

## 12. Daftar pustaka

### 12.1 Makalah

Abeßer, J., dan Schuller, G. (2017). Instrument-centered music transcription of solo bass guitar recordings. *IEEE/ACM Transactions on Audio, Speech, and Language Processing*, *25*(9), 1741–1750. <https://doi.org/10.1109/TASLP.2017.2702384>

An, S., Pruyne, N., Donahue, C., dan Jeong, D. (2026). *Transfer learning for rhythm game chart generation from music transcription and across games* (arXiv:2610.14955) [Pracetak]. arXiv. <https://arxiv.org/abs/2610.14955>

Aschersleben, G. (2002). Temporal control of movements in sensorimotor synchronization. *Brain and Cognition*, *48*(1), 66–79. <https://doi.org/10.1006/brcg.2001.1304>

Bello, J. P., Daudet, L., Abdallah, S., Duxbury, C., Davies, M., dan Sandler, M. B. (2005). A tutorial on onset detection in music signals. *IEEE Transactions on Speech and Audio Processing*, *13*(5), 1035–1047. <https://doi.org/10.1109/TSA.2005.851998>

Bittner, R. M., Bosch, J. J., Rubinstein, D., Meseguer-Brocal, G., dan Ewert, S. (2022). A lightweight instrument-agnostic model for polyphonic note transcription and multipitch estimation. Dalam *ICASSP 2022: 2022 IEEE International Conference on Acoustics, Speech and Signal Processing* (hlm. 781–785). IEEE. <https://doi.org/10.1109/ICASSP43922.2022.9746549>

Böck, S., Krebs, F., dan Schedl, M. (2012). Evaluating the online capabilities of onset detection methods. Dalam *Proceedings of the 13th International Society for Music Information Retrieval Conference*. <https://doi.org/10.5281/zenodo.1416036>

Böck, S., Krebs, F., dan Widmer, G. (2016). Joint beat and downbeat tracking with recurrent neural networks. Dalam *Proceedings of the 17th International Society for Music Information Retrieval Conference*. <https://doi.org/10.5281/zenodo.1415836>

Böck, S., dan Widmer, G. (2013). Maximum filter vibrato suppression for onset detection. Dalam *Proceedings of the 16th International Conference on Digital Audio Effects (DAFx-13)* (hlm. 55–61). <https://dafx.de/paper-archive/details/0oee-99Z88WL7pSo749gcA>

de Cheveigné, A., dan Kawahara, H. (2002). YIN, a fundamental frequency estimator for speech and music. *The Journal of the Acoustical Society of America*, *111*(4), 1917–1930. <https://doi.org/10.1121/1.1458024>

Dixon, S. (2006). Onset detection revisited. Dalam *Proceedings of the 9th International Conference on Digital Audio Effects (DAFx-06)* (hlm. 133–137). <https://dafx.de/paper-archive/details/_kscRgr98aSFW4l-j1YJuA>

Donahue, C., Lipton, Z. C., dan McAuley, J. (2017). Dance Dance Convolution. Dalam *Proceedings of the 34th International Conference on Machine Learning* (PMLR 70). <https://arxiv.org/abs/1703.06891>

Ellis, D. P. W. (2007). Beat tracking by dynamic programming. *Journal of New Music Research*, *36*(1), 51–60. <https://doi.org/10.1080/09298210701653344>

Foscarin, F., Schlüter, J., dan Widmer, G. (2024). Beat this! Accurate beat tracking without DBN postprocessing. Dalam *Proceedings of the 25th International Society for Music Information Retrieval Conference*. <https://doi.org/10.5281/zenodo.14877490>

Halina, E., dan Guzdial, M. (2021). TaikoNation: Patterning-focused chart generation for rhythm action games. Dalam *Proceedings of the 12th Workshop on Procedural Content Generation*. <https://doi.org/10.1145/3472538.3472589>

Kim, J. W., Salamon, J., Li, P., dan Bello, J. P. (2018). CREPE: A convolutional representation for pitch estimation. Dalam *2018 IEEE International Conference on Acoustics, Speech and Signal Processing (ICASSP)* (hlm. 161–165). IEEE. <https://doi.org/10.1109/ICASSP.2018.8461329>

Lagarde, J. (2021). *The classical mean negative asynchrony in sensorimotor synchronization is not universal in humans. A cross-cultural study* (arXiv:2107.03971) [Pracetak]. arXiv. <https://arxiv.org/abs/2107.03971>

Liang, Y., Li, W., dan Ikeda, K. (2019). Procedural content generation of rhythm games using deep learning methods. Dalam *Entertainment Computing and Serious Games: ICEC-JCSG 2019* (Lecture Notes in Computer Science, Vol. 11863, hlm. 134–145). Springer. <https://doi.org/10.1007/978-3-030-34644-7_11>

Mauch, M., dan Dixon, S. (2014). PYIN: A fundamental frequency estimator using probabilistic threshold distributions. Dalam *2014 IEEE International Conference on Acoustics, Speech and Signal Processing (ICASSP)* (hlm. 659–663). IEEE. <https://doi.org/10.1109/ICASSP.2014.6853678>

McFee, B., dan Ellis, D. P. W. (2014). Analyzing song structure with spectral clustering. Dalam *Proceedings of the 15th International Society for Music Information Retrieval Conference*. <https://doi.org/10.5281/zenodo.1415778> (belum dibaca untuk dokumen ini, belum terverifikasi)

Opria, J. (2026). *STRUM: A spectral transcription and rhythm understanding model for end-to-end generation of playable rhythm-game charts* (arXiv:2605.12135) [Pracetak]. arXiv. <https://arxiv.org/abs/2605.12135>

Raffel, C., McFee, B., Humphrey, E. J., Salamon, J., Nieto, O., Liang, D., dan Ellis, D. P. W. (2014). mir_eval: A transparent implementation of common MIR metrics. Dalam *Proceedings of the 15th International Society for Music Information Retrieval Conference*. <https://doi.org/10.5281/zenodo.1416528>

Repp, B. H. (2005). Sensorimotor synchronization: A review of the tapping literature. *Psychonomic Bulletin and Review*, *12*(6), 969–992. <https://doi.org/10.3758/BF03206433>

Repp, B. H., dan Su, Y.-H. (2013). Sensorimotor synchronization: A review of recent research (2006–2012). *Psychonomic Bulletin and Review*, *20*(3), 403–452. <https://doi.org/10.3758/s13423-012-0371-2>

Rouard, S., Massa, F., dan Défossez, A. (2023). Hybrid transformers for music source separation. Dalam *ICASSP 2023: 2023 IEEE International Conference on Acoustics, Speech and Signal Processing* (hlm. 1–5). IEEE. <https://doi.org/10.1109/ICASSP49357.2023.10096956>

Ryynänen, M. P., dan Klapuri, A. P. (2008). Automatic transcription of melody, bass line, and chords in polyphonic music. *Computer Music Journal*, *32*(3), 72–86. <https://doi.org/10.1162/comj.2008.32.3.72>

Schlüter, J., dan Böck, S. (2014). Improved musical onset detection with convolutional neural networks. Dalam *2014 IEEE International Conference on Acoustics, Speech and Signal Processing (ICASSP)* (hlm. 6979–6983). IEEE. <https://doi.org/10.1109/ICASSP.2014.6854953>

Takada, A., Yamazaki, D., Yoshida, Y., Ganbat, N., Shimotomai, T., Hamada, N., Liu, L., Yamamoto, T., dan Sakurai, D. (2023). GenéLive! Generating rhythm actions in Love Live! *Proceedings of the AAAI Conference on Artificial Intelligence*, *37*(4), 5266–5275. <https://doi.org/10.1609/aaai.v37i4.25657>

van der Steen, M. C., dan Keller, P. E. (2013). The ADaptation and Anticipation Model (ADAM) of sensorimotor synchronization. *Frontiers in Human Neuroscience*, *7*, 253. <https://doi.org/10.3389/fnhum.2013.00253>

Wu, C.-W., Dittmar, C., Southall, C., Vogl, R., Widmer, G., Hockman, J., Müller, M., dan Lerch, A. (2018). A review of automatic drum transcription. *IEEE/ACM Transactions on Audio, Speech, and Language Processing*, *26*(9), 1457–1483. <https://doi.org/10.1109/TASLP.2018.2830113>

### 12.2 Dokumentasi, lisensi, dan perangkat lunak

aubio. (t.t.). *aubio* [Perangkat lunak]. GitHub. Diakses 9 Desember 2026, dari <https://github.com/aubio/aubio>

CPJKU. (t.t.). *beat_this* [Perangkat lunak]. GitHub. Diakses 9 Desember 2026, dari <https://github.com/CPJKU/beat_this>

Défossez, A. (2026). *Demucs* [Perangkat lunak]. GitHub. <https://github.com/adefossez/demucs>

Free Software Foundation. (2007). *GNU Affero General Public License* (Versi 3). <https://www.gnu.org/licenses/agpl-3.0.html>

Guitar and bass authoring. (t.t.). Dalam *RBN Docs*. C3 Universe. Salinan arsip 5 Desember 2026, <https://web.archive.org/web/20261205062549/http://docs.c3universe.com/rbndocs/index.php?title=Guitar_and_Bass_Authoring>

librosa development team. (2026). *librosa* (Versi 1.0.1) [Perangkat lunak]. GitHub. <https://github.com/librosa/librosa>

mariteaux. (t.t.). *Authoring lower difficulties* [Tutorial komunitas, draf]. Diakses 9 Desember 2026, dari <https://mariteaux.somnolescent.net/modding/guitar-hero/tutorials/authoring-lower-difficulties/>

MARL. (t.t.). *crepe* [Perangkat lunak]. GitHub. Diakses 9 Desember 2026, dari <https://github.com/marl/crepe>

Microsoft. (2026). *onnxruntime-web* (Versi 1.31.1) [Perangkat lunak]. npm. <https://www.npmjs.com/package/onnxruntime-web>

mir_eval developers. (2025). *mir_eval* (Versi 0.8.2) [Perangkat lunak]. GitHub. <https://github.com/mir-evaluation/mir_eval>

Music Technology Group. (2021). *essentia.js* (Versi 0.1.3) [Perangkat lunak]. GitHub. <https://github.com/MTG/essentia.js>

Music Technology Group, Universitat Pompeu Fabra. (t.t.). *Licensing information*. Essentia. Diakses 9 Desember 2026, dari <https://essentia.upf.edu/licensing_information.html>

peterkhayes. (2025). *pitchfinder* (Versi 2.3.4) [Perangkat lunak]. GitHub. <https://github.com/peterkhayes/pitchfinder>

qiuxiang. (2022). *aubiojs* (Versi 0.2.1) [Perangkat lunak]. GitHub. <https://github.com/qiuxiang/aubiojs>

sevagh. (2026). *demucs.cpp* [Perangkat lunak]. GitHub. <https://github.com/sevagh/demucs.cpp>

sevagh. (2026). *free-music-demixer* [Perangkat lunak, diarsipkan]. GitHub. <https://github.com/sevagh/free-music-demixer>

shiwano. (2026). *beat-this-onnx* [Perangkat lunak]. GitHub. <https://github.com/shiwano/beat-this-onnx>

Spotify. (2022). *@spotify/basic-pitch* (Versi 1.0.1) [Perangkat lunak]. npm. <https://www.npmjs.com/package/@spotify/basic-pitch>

Spotify. (2024, 27 November). *Introducing some changes to our Web API*. Spotify for Developers. <https://developer.spotify.com/blog/2024-11-27-changes-to-the-web-api>

Spotify. (t.t.). *Spotify Developer Policy* [Berlaku 7 Januari 2027]. Diakses 9 Desember 2026, dari <https://developer.spotify.com/policy>
