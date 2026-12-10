# Desain game

Dokumen ini berisi aturan main Fantastic Beat: lajur dan kontrol, penilaian, skor, energi, Daya Panggung, karakter dan gitar, tingkat kesulitan, checkpoint, tutorial, pengaturan, aksesibilitas, dan batas orisinalitas. Pembacanya pemilik proyek dan pelaksana T04 (logika permainan), T05 (generator chart), T08 (renderer), T09 (karakter dan gitar), T10 (input), T11 (penyimpanan), T14 (antarmuka), dan T15 (tutorial).

Angka di sini sama dengan brief keputusan tanggal 2026-12-09. Bila dokumen ini perlu mengisi hal yang belum diatur brief, isian itu ditandai "(aturan dokumen ini)" dan dirangkum di bagian 19. Tipe dan nama nilai seperti `sempurna` atau `gema-ganda` mengikuti kontrak di [04-ARSITEKTUR.md](04-ARSITEKTUR.md) Lampiran A. Cara lagu diubah menjadi nada ada di [06-PIPELINE-BEATMAP.md](06-PIPELINE-BEATMAP.md), dan arah visual ada di [../DESIGN.md](../DESIGN.md).

Klaim tentang game lain, standar aksesibilitas, dan hukum diberi tautan sumber di dekatnya. Ringkasan temuannya ada di [RISET.md](RISET.md).

## 1. Inti permainan

Kristal nada meluncur di jalur 3D menuju garis gerbang. Pemain menekan lajur yang sesuai tepat saat kristal menyentuh gerbang. Makin tepat tekanannya, makin besar poinnya. Tekanan tepat yang beruntun membangun combo, combo menaikkan pengali skor, dan permainan yang rapi mengisi Energi Fantastis untuk memakai skill karakter. Kesalahan mengurangi Daya Panggung; bila habis, panggung padam.

Latarnya luar angkasa elektrik: orbit dengan planet bercincin, planet asing berkristal dengan penonton alien, dan awan badai listrik. Tidak ada panggung konser.

### 1.1 Loop di dalam satu lagu

1. Lead-in minimal 3 detik sebelum nada pertama ([04-ARSITEKTUR.md](04-ARSITEKTUR.md) bagian 4).
2. Nada datang; pemain menekan, menahan, atau menekan beberapa lajur sekaligus.
3. Setiap nada menghasilkan penilaian, poin, perubahan combo, energi, dan Daya Panggung.
4. Saat energi penuh, pemain memakai skill aktif karakternya.
5. Setiap awal bagian lagu menyimpan checkpoint otomatis.
6. Lagu selesai (layar hasil) atau Daya Panggung habis (layar gagal dengan pilihan lanjut dari checkpoint).

### 1.2 Loop di luar lagu

Pilih lagu di pustaka (Bawaan, Lokal, Spotify), pilih tingkat dan jumlah lajur, atur loadout (karakter dan gitar), main, lihat hasil, lalu coba lagi untuk rekor yang lebih tinggi atau berlatih bagian yang sulit. Semua karakter dan gitar sudah terbuka di v0.1, jadi tidak ada sistem buka kunci.

## 2. Lajur dan kontrol

### 2.1 Mode lajur, warna, dan simbol

Ada mode 4 lajur dan 5 lajur. Default 4 lajur. Warna lajur hanya dipakai pada kristal nada dan gerbang, urut dari dingin ke hangat, kiri ke kanan. Setiap warna punya simbol. Simbol selalu tampil tipis di gerbang; opsi Simbol lajur menambahkannya di muka setiap kristal ([../DESIGN.md](../DESIGN.md) bagian Warna lajur dan simbolnya).

| Posisi (5 lajur) | Nama warna | Hex | Simbol | Dipakai di 4 lajur |
| --- | --- | --- | --- | --- |
| 1 | Toska | `#2EE6C5` | segitiga | lajur 1 |
| 2 | Langit | `#4DA8FF` | bulat | lajur 2 |
| 3 | Anggrek | `#C77DFF` | belah ketupat | tidak dipakai |
| 4 | Koral | `#FF6B5A` | kotak | lajur 3 |
| 5 | Emas | `#FFC53D` | plus | lajur 4 |

Jadi mode 4 lajur memakai Toska, Langit, Koral, Emas. Lajur tengah 5 lajur (Anggrek) adalah lajur tambahan, sehingga pemain yang pindah dari 4 ke 5 lajur tetap melihat warna yang sama di jari yang sama.

### 2.2 Keyboard

Tombol dibaca dari `KeyboardEvent.code`, sehingga posisinya tetap walau tata letak keyboard berbeda. Pengulangan tombol saat ditahan diabaikan.

| Aksi | 4 lajur | 5 lajur |
| --- | --- | --- |
| Lajur 1 sampai 4 atau 5 | `KeyD` `KeyF` `KeyJ` `KeyK` | `KeyD` `KeyF` `Space` `KeyJ` `KeyK` |
| Skill | `Enter` atau `ShiftRight` | sama |
| Jeda | `Escape` atau `KeyP` | sama |

Semua tombol bisa diatur ulang di Pengaturan > Kontrol. Saat mengatur ulang, game menunggu satu tombol; `Escape` membatalkan. Bila tombol baru sudah dipakai aksi lain di mode yang sama, layar menampilkan bentrok itu dan meminta pemain memilih: tukar kedua tombol atau batal.

### 2.3 Sentuh

- Setiap lajur adalah kolom yang lebarnya mengikuti lebar lajur di garis gerbang (`renderer.laneScreenBounds()`).
- Zona sentuh default `bawah`: dari garis gerbang sampai bawah layar. Opsi `penuh`: seluruh tinggi kolom.
- Multi-sentuh dipakai untuk akor. Setiap jari dicatat terpisah; jari yang bergeser ke kolom lain melepas lajur lama lalu menekan lajur baru; jari yang bergeser keluar jalur hanya melepas.
- Tombol skill (bola energi) dan tombol jeda berukuran minimal 48 × 48 px CSS. Halaman W3C Understanding 2.5.8 menyebut ambang 24 × 24 px CSS untuk WCAG 2.5.8 (AA) dan 44 × 44 px CSS untuk WCAG 2.5.5 (AAA); angka 48 px ada di atas keduanya ([W3C, Understanding 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)). Angka itu juga di atas 44 × 44 pt yang dianjurkan Apple untuk kontrol game yang sering dipakai ([Apple HIG, Game controls](https://developer.apple.com/design/human-interface-guidelines/game-controls)), dan sama dengan 48 dp yang dianjurkan Google, sekitar 9 mm secara fisik ([Android Accessibility Help, Touch target size](https://support.google.com/accessibility/android/answer/7101858)).
- Kolom lajur jauh lebih lebar dari 48 px, jadi tidak ada masalah ukuran target di area permainan.

### 2.4 Gamepad

Gamepad dibaca lewat Gamepad API dengan pemetaan standar W3C. Indeks tombol di bawah adalah nilai default kontrak `Bindings`; arti posisinya mengikuti tabel pemetaan standar ([W3C Gamepad, Remapping](https://w3c.github.io/gamepad/#remapping)).

| Aksi | Indeks default | Posisi fisik menurut W3C |
| --- | --- | --- |
| 4 lajur | `6, 4, 5, 7` | tombol depan kiri bawah, depan kiri atas, depan kanan atas, depan kanan bawah (umumnya LT, LB, RB, RT) |
| 5 lajur | `6, 4, 0, 5, 7` | seperti di atas, dengan tombol bawah klaster kanan (umumnya A) sebagai lajur tengah |
| Skill | `3` | tombol atas klaster kanan (umumnya Y) |
| Jeda | `9` | tombol kanan klaster tengah (umumnya Start) |

Catatan: brief menulis "RB atau RT untuk skill", sedangkan kontrak memakai RB dan RT sebagai lajur dan tombol 3 untuk skill. Dokumen ini mengikuti kontrak karena RB dan RT tidak bisa sekaligus menjadi lajur dan skill. Perbedaan ini dicatat di bagian 19.

### 2.5 Mode kidal

Mode kidal membalik urutan lajur: lajur paling kiri di chart tampil dan dimainkan di paling kanan. Pembalikan dilakukan di renderer dan input, bukan di chart, sehingga rekor tetap sebanding. Warna ikut berpindah bersama lajurnya. YARG menyediakan opsi serupa bernama `LeftyFlip` di profil pemain ([YargProfile.cs](https://github.com/YARC-Official/YARG.Core/blob/HEAD/YARG.Core/Game/YargProfile.cs), commit 2026-12-05).

## 3. Jenis nada

| Jenis | Cara main | Penilaian |
| --- | --- | --- |
| Tap | Tekan sekali saat kristal di gerbang. | Satu penilaian. |
| Hold | Tekan saat kepala tiba, tahan sampai ekor. | Kepala dinilai seperti tap. Selama ditahan, poin bertambah tiap 0,1 detik. |
| Akor | Beberapa tap pada waktu yang sama di lajur berbeda (Sulit dan Ahli; Sedang jarang). | Setiap nada akor dinilai sendiri. |

Rincian hold:

- Kepala meleset berarti seluruh nada meleset (satu penilaian Meleset, tanpa poin hold).
- Melepas lebih dari 150 ms sebelum ekor menghentikan poin hold, tanpa memutus combo dan tanpa mengurangi Daya Panggung. Hold itu tercatat tidak lengkap.
- Melepas dalam 150 ms terakhir sebelum ekor dianggap menahan sampai habis.
- Hold hanya menghasilkan satu penilaian (kepala). Tick hold tidak menambah combo, energi, atau Daya Panggung (aturan dokumen ini).
- Ujung hold tidak pernah melewati awal bagian lagu ([06-PIPELINE-BEATMAP.md](06-PIPELINE-BEATMAP.md) bagian 5.4), sehingga checkpoint selalu dimulai bersih.

## 4. Penilaian ketepatan

### 4.1 Jendela per toleransi

Angka adalah selisih maksimal dalam milidetik ke arah cepat maupun lambat.

| Toleransi | Sempurna | Bagus | Oke | Batas meleset |
| --- | --- | --- | --- | --- |
| Ketat | ±35 | ±70 | ±105 | 140 |
| Normal (default) | ±50 | ±90 | ±130 | 170 |
| Santai | ±70 | ±120 | ±170 | 210 |

Lagu Spotify selalu memakai Santai, apa pun pilihan pemain, karena jam pemutarnya hanya perkiraan ([04-ARSITEKTUR.md](04-ARSITEKTUR.md) bagian 4).

### 4.2 Aturan penilaian

- Tekanan di dalam jendela Sempurna, Bagus, atau Oke mendapat penilaian itu.
- Batas meleset hanya berlaku ke arah cepat. Tekanan yang lebih cepat dari jendela Oke tetapi masih di dalam batas meleset menghabiskan nada itu dengan penilaian Meleset.
- Tekanan tanpa nada di dalam batas meleset diabaikan, tanpa penalti.
- Nada yang lewat lebih dari jendela Oke tanpa ditekan dinilai Meleset.
- Bila di satu lajur ada lebih dari satu nada di dalam batas meleset, tekanan dinilai terhadap nada paling awal yang belum dinilai (aturan dokumen ini). Di Ahli, nada berulang di lajur yang sama boleh berjarak 0,10 detik ([06-PIPELINE-BEATMAP.md](06-PIPELINE-BEATMAP.md) bagian 5.1), lebih rapat dari batas meleset, jadi aturan ini perlu ditetapkan.
- Indikator Cepat atau Lambat tampil di bawah kata penilaian untuk Bagus, Oke, dan Meleset karena tekan terlalu cepat. Sempurna tidak diberi indikator. Opsi ini bisa dimatikan. DDR punya fitur serupa yang menandai tekanan non-Marvelous sebagai cepat atau lambat ([DDR Guide, Glossary](https://ddrguide.com/glossary/)).

### 4.3 Jendela efektif

Gitar dan skill Gravitasi Nol mengubah lebar semua jendela, termasuk batas meleset:

```text
jendela_efektif = (jendela_toleransi + 2 ms × Presisi) × (1,4 bila Gravitasi Nol aktif, selain itu 1)
```

Urutan ini (tambah dulu, lalu kali) adalah aturan dokumen ini. Contoh pada toleransi Normal:

| Loadout | Sempurna | Bagus | Oke | Batas meleset |
| --- | --- | --- | --- | --- |
| Gitar Petir atau Kuasar (Presisi 2) | ±54 | ±94 | ±134 | 174 |
| Gitar Komet (Presisi 3) | ±56 | ±96 | ±136 | 176 |
| Gitar Aurora (Presisi 5) | ±60 | ±100 | ±140 | 180 |
| Aurora, Gravitasi Nol aktif | ±84 | ±140 | ±196 | 252 |

### 4.4 Perbandingan dengan game lain

| Game dan pengaturan | Tingkat penilaian (± ms) | Sumber |
| --- | --- | --- |
| Fantastic Beat Ketat | 35 / 70 / 105, batas 140 | brief |
| Fantastic Beat Normal | 50 / 90 / 130, batas 170 | brief |
| Fantastic Beat Santai | 70 / 120 / 170, batas 210 | brief |
| osu!mania, OD 5 | 16 / 49 / 82 / 112 / 136, miss 173 | rumus wiki osu!: 16 tetap, lalu 64, 97, 127, 151, 188 dikurangi 3 × OD ([osu! wiki](https://osu.ppy.sh/wiki/en/Gameplay/Judgement/osu!mania)) |
| Quaver (4K, default) | 18 / 43 / 76 / 106 / 127, miss 164 | kode sumber [ScoreProcessorKeys.cs](https://github.com/Quaver/Quaver.API/blob/HEAD/Quaver.API/Maps/Processors/Scoring/ScoreProcessorKeys.cs), commit 2026-11-11 |
| ITGmania tema Simply Love, mode ITG | 21,5 / 43 / 102 / 135 / 180 (ditambah 1,5) | [SL_Init.lua](https://github.com/Simply-Love/Simply-Love-SM5/blob/HEAD/Scripts/SL_Init.lua), commit 2026-06-28 |
| YARG gitar 5 fret, preset Default | satu jendela kena atau meleset, ±70 (lebar penuh 140) | [EnginePreset.Instruments.cs](https://github.com/YARC-Official/YARG.Core/blob/HEAD/YARG.Core/Game/Presets/EnginePreset.Instruments.cs), commit 2026-12-05 |
| YARG gitar 5 fret, preset Precision | jendela dinamis ±20 sampai ±60 (lebar penuh 40 sampai 120) | [EnginePreset.Defaults.cs](https://github.com/YARC-Official/YARG.Core/blob/HEAD/YARG.Core/Game/Presets/EnginePreset.Defaults.cs), commit 2026-09-04 |
| Arcaea | 25 / 50 / 100 | wiki komunitas ([wikiwiki.jp](https://wikiwiki.jp/rhythmgame/Arcaea)) |
| Phigros | 80 / 160 / 180 | wiki komunitas, sumber lain menulis Good 80 sampai 180 ([wikiwiki.jp](https://wikiwiki.jp/rhythmgame/Phigros), [Moegirl](https://zh.moegirl.org.cn/en/Phigros)) |
| DDR | sekitar 16,7 / 33,3 / 92 / 142 | perkiraan komunitas, tidak jelas apakah ± atau lebar penuh ([DDR Guide](https://ddrguide.com/glossary/)) |

Yang bisa dibaca dari tabel:

- Batas luar Normal (170) dekat dengan Quaver (164), osu!mania OD 5 (173), dan ITG (180).
- Jendela Sempurna Normal (±50) lebih lebar dari tingkat teratas game kompetitif (16 sampai 43). Ini disengaja: pemain utama bermain di layar sentuh HP, dan tingkat teratas Fantastic Beat dipakai untuk peringkat S, bukan untuk membedakan pemain kompetitif.
- Santai (±70 untuk Sempurna) sama lebarnya dengan satu-satunya jendela YARG Default, sehingga cocok untuk lagu Spotify yang jamnya diperkirakan.
- Ketat (±35) berada di kisaran Arcaea dan Quaver, cukup untuk pemain yang ingin tantangan.

Riset tidak menemukan masalah yang mengharuskan angka brief diubah.

## 5. Skor, combo, pengali, akurasi, peringkat

### 5.1 Poin

| Penilaian | Poin dasar | Bobot akurasi |
| --- | --- | --- |
| Sempurna | 100 | 1 |
| Bagus | 70 | 0,7 |
| Oke | 40 | 0,4 |
| Meleset | 0 | 0 |

```text
poin_nada = bulat(poin_dasar × pengali × (1 + 0,01 × Daya) × pengali_skill)
poin_tick_hold = bulat(10 × pengali × (1 + 0,01 × Daya) × pengali_hold × pengali_skill)
```

- `pengali_skill` bernilai 2 saat Gema Ganda aktif, selain itu 1.
- `pengali_hold` bernilai 1,25 untuk Nara (Napas Panjang), selain itu 1.
- Tick hold terjadi tiap 0,1 detik selama hold ditahan.
- Pembulatan ke bilangan bulat terdekat per nada dan per tick adalah aturan dokumen ini, agar skor selalu bilangan bulat dan hasil uji deterministik.

Contoh: gitar Petir (Daya 5), pengali x4, Sempurna menghasilkan 100 × 4 × 1,05 = 420 poin. Dengan Gema Ganda aktif, 840 poin.

### 5.2 Combo dan pengali

- Sempurna, Bagus, dan Oke menambah combo 1. Meleset mengembalikan combo ke 0, kecuali ditahan Perisai Kilat.
- Pengali = min(4, 1 + bulat_bawah(combo / langkah)). Langkah default 10, sehingga x2 di combo 10, x3 di 20, x4 di 30. Dengan Zuzu (langkah 8): x2 di 8, x3 di 16, x4 di 24.
- Saat combo putus, pengali kembali x1.
- HUD menampilkan kemajuan menuju tingkat pengali berikutnya (`multiplierProgress`).

Aturan naik tiap 10 nada sampai x4 adalah konvensi genre. Manual Clone Hero menulis pengali naik tiap 10 nada beruntun dari x1 sampai x4 ([Clone Hero wiki, How to Play](https://wiki.clonehero.net/books/clone-hero-manual/page/how-to-play)), dan YARG menghitung `Math.Min((Combo / 10) + 1, MaxMultiplier)` dengan maksimum default 4 ([BaseEngine.cs](https://github.com/YARC-Official/YARG.Core/blob/HEAD/YARG.Core/Engine/BaseEngine.cs), commit 2026-12-01).

### 5.3 Akurasi

Akurasi adalah rata-rata bobot dari nada yang sudah dinilai: (Sempurna × 1 + Bagus × 0,7 + Oke × 0,4) dibagi jumlah nada yang dinilai. Sebelum ada nada yang dinilai, akurasi 100%. Tick hold tidak masuk akurasi.

Contoh: 100 nada dengan 90 Sempurna, 8 Bagus, 2 Meleset menghasilkan (90 + 5,6) / 100 = 95,6%.

### 5.4 Peringkat dan label

| Peringkat | Syarat |
| --- | --- |
| S | akurasi 95% ke atas |
| A | 90% ke atas |
| B | 80% ke atas |
| C | 70% ke atas |
| D | di bawah 70% |
| Gagal | Daya Panggung habis saat Tanpa gagal mati |

Ambang ini sama dengan osu!mania (S di atas 95%, A di atas 90%, B di atas 80%, C di atas 70%) ([osu! wiki, Grade](https://osu.ppy.sh/wiki/en/Gameplay/Grade)). Peringkat dihitung dari akurasi tanpa pembulatan.

Label tambahan di hasil dan rekor:

- Full Combo: tidak ada satu pun Meleset. Meleset yang ditahan Perisai Kilat tetap dihitung Meleset (aturan dokumen ini), jadi perisai tidak menghasilkan Full Combo.
- Semua Sempurna: semua nada Sempurna. Bila tercapai, label ini tampil menggantikan Full Combo.
- Dibantu: permainan memakai muat atau checkpoint (bagian 13.4).

## 6. Kata umpan balik

Teks di bawah ditulis persis seperti yang tampil ke pemain. Semuanya disimpan di `src/ui/teks.ts`.

| Peristiwa | Teks |
| --- | --- |
| Penilaian nada | Sempurna, Bagus, Oke, Meleset |
| Indikator waktu | Cepat, Lambat |
| Combo 10 | Lanjutkan! |
| Combo 25 | Mantap! |
| Combo 50 | Luar biasa! |
| Combo 100, lalu 200, 300, dan seterusnya | Fantastis! |
| Combo putus setelah mencapai 10 ke atas | Ayo, bangkit lagi |
| Daya Panggung habis | Panggung padam |
| Tutorial, setelah percobaan berhasil | Bagus, lanjutkan |

Pengali tampil sebagai `x2`, `x3`, `x4`.

Letak di layar: lanskap dan desktop memakai panel kiri (pengali, combo, bola energi dan tombol skill, Daya Panggung) dan panel kanan (skor, akurasi, kata umpan balik). Potret memakai bilah atas (skor, akurasi, progres), jalur sempit kiri (pengali dan energi) dan kanan (Daya Panggung), dengan kata penilaian di atas gerbang. Rincian tata letak ada di [03-LAYAR-DAN-ALUR.md](03-LAYAR-DAN-ALUR.md).

## 7. Energi Fantastis dan skill aktif

### 7.1 Mengisi energi

Meter energi bernilai 0 sampai 100 dan mulai dari 0.

| Sumber | Tambahan dasar |
| --- | --- |
| Sempurna | +2 |
| Bagus | +1 |
| Oke | +0,5 |
| Setiap kelipatan 25 combo | +5 |

Semua tambahan dikali pengali energi: (1 + 0,05 × Arus gitar) × 1,2 bila karakternya Volta. Energi berhenti di 100.

| Gitar | Pengali energi | Dengan Volta |
| --- | --- | --- |
| Komet (Arus 3) | 1,15 | 1,38 |
| Petir (Arus 2) | 1,10 | 1,32 |
| Aurora (Arus 2) | 1,10 | 1,32 |
| Kuasar (Arus 5) | 1,25 | 1,50 |

Dengan semua nada Sempurna, energi penuh setelah sekitar 43 nada (pengali 1,10), 38 nada (1,25), atau 31 nada (1,50). Ini hitungan dari aturan di atas, bukan hasil uji main.

### 7.2 Memakai skill

- Skill aktif hanya bisa dipakai saat energi tepat 100. Setelah dipakai, energi kembali 0.
- Pemicu: tombol skill keyboard, tombol skill gamepad, atau ketuk bola energi di layar sentuh.
- Selama skill aktif, energi tidak bertambah (aturan dokumen ini). Tanpa aturan ini, di Ahli dengan Volta dan Kuasar energi bisa penuh lagi sekitar 5 detik setelah skill 10 detik dimulai, sehingga Gema Ganda bisa menyala hampir sepanjang lagu.
- Bola energi menyala saat penuh dan HUD menampilkan sisa waktu skill.

## 8. Daya Panggung dan Tanpa gagal

Daya Panggung adalah nyawa pemain, bernilai 0 sampai 100, mulai dari 60.

| Peristiwa | Perubahan |
| --- | --- |
| Sempurna | +2 |
| Bagus | +1,5 |
| Oke | +0,5 |
| Meleset | −8 × faktor kesulitan × pengali karakter |

| Tingkat | Faktor | Kehilangan per Meleset | Dengan Bimo (×0,75) | Meleset beruntun dari 60 sampai padam | Dengan Bimo |
| --- | --- | --- | --- | --- | --- |
| Mudah | 0,5 | 4 | 3 | 15 | 20 |
| Sedang | 0,75 | 6 | 4,5 | 10 | 14 |
| Sulit | 1 | 8 | 6 | 8 | 10 |
| Ahli | 1,25 | 10 | 7,5 | 6 | 8 |

Bila Daya Panggung mencapai 0, panggung padam dan pemain gagal. Dari layar gagal pemain bisa lanjut dari checkpoint terakhir (permainan ditandai dibantu) atau keluar.

Tanpa gagal (Pengaturan > Permainan) membuat permainan berjalan terus walau Daya Panggung 0. Opsi ini tidak mengurangi skor dan tidak menandai dibantu. Pembandingnya: Clone Hero mengaktifkan No Fail secara default ([Clone Hero wiki, How to Play](https://wiki.clonehero.net/books/clone-hero-manual/page/how-to-play)), sedangkan osu! mengalikan skor 0,5 saat No Fail dipakai ([osu! wiki, No Fail](https://osu.ppy.sh/wiki/en/Gameplay/Game_modifier/No_Fail)). Fantastic Beat dimainkan pemilik proyek dan teman dekatnya tanpa papan peringkat daring, jadi brief tidak memberi penalti.

Perbandingan keseimbangan: di YARG, Meleset mengurangi meter 1/42 dan nada kena menambah seperempatnya, dengan nilai awal 0,833 ([EngineManager.FailMeter.cs](https://github.com/YARC-Official/YARG.Core/blob/HEAD/YARG.Core/Engine/EngineManager.FailMeter.cs), commit 2026-12-01; [RockMeterPreset.cs](https://github.com/YARC-Official/YARG.Core/blob/HEAD/YARG.Core/Game/Presets/RockMeterPreset.cs)). Rasio kena banding meleset 1 : 4 itu sama dengan Sempurna banding Meleset di Sulit pada Fantastic Beat. Bedanya, YARG butuh sekitar 35 Meleset beruntun dari awal untuk gagal, sedangkan Fantastic Beat 6 sampai 15. Kegagalan lebih cepat ini diimbangi checkpoint yang bisa dilanjutkan dan opsi Tanpa gagal. Uji main perlu memeriksa apakah angka ini terasa adil di HP.

## 9. Karakter dan gitar

Pembagiannya: karakter membawa skill, gitar membawa stat. Keduanya membentuk loadout (`Loadout`). Semua terbuka di v0.1.

### 9.1 Karakter

| id | Nama | Asal | Skill pasif | Skill aktif (energi penuh) |
| --- | --- | --- | --- | --- |
| `nara` | Nara | astronaut gitaris, visor bercahaya | Napas Panjang: poin hold ×1,25 | Gravitasi Nol: 8 detik, semua jendela waktu ×1,4 |
| `bimo` | Bimo | mekanik stasiun orbit, jaket berlapis pelat | Semangat Baja: kehilangan Daya Panggung saat meleset ×0,75 | Perisai Kilat: 6 Meleset berikutnya dalam 12 detik tidak memutus combo dan tidak mengurangi Daya Panggung |
| `zuzu` | Zuzu | alien ramah dari Planet Xylo, tiga mata, dua antena | Ritme Alien: pengali naik tiap 8 nada | Gema Ganda: 10 detik, poin ×2 |
| `volta` | Volta | robot drumer bertenaga petir | Pengisi Daya: energi ×1,2 | Pemulihan: Daya Panggung +40 seketika, lalu 10 detik penambahan Daya Panggung ×2 |

Nilai skill aktif dalam kontrak (`ActiveSkillSpec`):

| `kind` | `durationSec` | `magnitude` |
| --- | --- | --- |
| `gravitasi-nol` | 8 | 1,4 (pengali jendela) |
| `perisai-kilat` | 12 | 6 (jumlah perisai) |
| `gema-ganda` | 10 | 2 (pengali poin) |
| `pemulihan` | 10 | 40 (tambahan Daya Panggung seketika) |

Perisai Kilat berakhir saat 6 perisai terpakai atau 12 detik lewat, mana yang lebih dulu. Daya Panggung tidak bisa melewati 100, termasuk saat Pemulihan.

### 9.2 Gitar

Stat bernilai 1 sampai 5, total 9 per gitar.

| id | Nama | Daya | Presisi | Arus | Watak |
| --- | --- | --- | --- | --- | --- |
| `komet` | Komet | 3 | 3 | 3 | seimbang |
| `petir` | Petir | 5 | 2 | 2 | skor |
| `aurora` | Aurora | 2 | 5 | 2 | ketepatan |
| `kuasar` | Kuasar | 2 | 2 | 5 | energi |

### 9.3 Konversi stat

| Stat | Efek per poin | Komet | Petir | Aurora | Kuasar |
| --- | --- | --- | --- | --- | --- |
| Daya | bonus skor 1% | +3% | +5% | +2% | +2% |
| Presisi | +2 ms ke semua jendela waktu | +6 ms | +4 ms | +10 ms | +4 ms |
| Arus | +5% penambahan energi | +15% | +10% | +10% | +25% |

Gabungan karakter dan gitar menjadi `SessionModifiers`:

| Field | Rumus |
| --- | --- |
| `windowBonusMs` | 2 × Presisi |
| `scoreMultiplier` | 1 + 0,01 × Daya |
| `energyGainMultiplier` | (1 + 0,05 × Arus) × (1,2 bila Volta) |
| `multiplierStep` | 8 bila Zuzu, selain itu 10 |
| `holdScoreMultiplier` | 1,25 bila Nara, selain itu 1 |
| `missLifeDrainMultiplier` | 0,75 bila Bimo, selain itu 1 |
| `skill` | skill aktif karakter (tabel 9.1) |

T09 menguji 16 kombinasi karakter dan gitar terhadap tabel ini.

### 9.4 Alasan keseimbangan

- Total stat sama (9) untuk semua gitar, jadi tidak ada gitar yang lebih kuat di semua sisi. Gitar hanya menggeser kekuatan ke satu arah: skor, ketepatan, atau energi.
- Efek gitar sengaja kecil. Bonus skor terbesar 5%, tambahan jendela terbesar 10 ms (20% dari jendela Sempurna Normal). Pemain yang lebih tepat tetap mengalahkan pemain yang hanya memilih gitar berbeda.
- Karakter memberi pilihan gaya main: Zuzu untuk skor, Bimo dan Volta untuk bertahan, Nara untuk ketepatan dan lagu yang banyak hold.
- Skill skor dan skill bertahan tidak setara di angka skor, dan itu memang tujuannya. Perkiraan kasar: lagu 110 detik di Sedang dengan 2,5 nada per detik (sekitar 275 nada), semua Sempurna, gitar Komet, Zuzu. Energi penuh tiap sekitar 40 nada, Gema Ganda menggandakan sekitar 25 nada per pemakaian, dan dengan aturan 7.2 terjadi sekitar 4 kali. Sekitar 100 dari 275 nada mendapat poin ganda, jadi skor naik kira-kira 35%. Bimo dan Volta tidak menambah skor sama sekali tetapi membuat pemain jauh lebih jarang gagal. Angka ini hitungan di atas kertas dengan asumsi di atas, bukan hasil uji.
- Karena perbedaan itu, rekor selalu menyimpan loadout (9.5) supaya teman yang membandingkan skor bisa melihat karakter dan gitar yang dipakai.

Pembanding desain: game ritme lain juga memakai karakter atau kartu yang mengubah aturan. Kartu Project Sekai punya skill Scorer (tambahan skor 5 detik), Healer (memulihkan nyawa), dan Perfect Locker (penilaian di bawah Perfect dihitung Perfect) ([Sekaipedia, Cards](https://www.sekaipedia.org/wiki/Cards)). Karakter Muse Dash punya efek seperti melindungi combo atau melonggarkan penilaian ([wiki komunitas Muse Dash](https://wikiwiki.jp/musedash/%E3%82%AD%E3%83%A3%E3%83%A9)). Fantastic Beat hanya mengambil gagasan umum skill yang mengubah aturan; nama, efek persis, dan angka skillnya dirancang sendiri.

### 9.5 Cara hasil menyimpan loadout

- Setiap `ScoreRecord` menyimpan `loadout` yang dipakai, beserta skor, akurasi, combo maksimal, peringkat, label, jumlah tiap penilaian, tanda dibantu, dan waktu main.
- Layar hasil dan daftar rekor di detail lagu menampilkan nama karakter dan gitar di samping skor.
- `SavedGame` menyimpan loadout saat permainan disimpan. Memuat permainan memakai loadout itu, bukan loadout profil saat ini, karena keadaan sesi (energi, perisai) bergantung pada loadout.
- `Profile.loadout` menyimpan pilihan terakhir pemain sebagai default untuk lagu berikutnya.
- Kunci rekor adalah lagu, tingkat, dan jumlah lajur. Rekor baru hanya menggantikan skor yang lebih rendah.

## 10. Tingkat kesulitan

Tingkat kesulitan adalah profil generator chart. Rincian dan nilai turunannya ada di [06-PIPELINE-BEATMAP.md](06-PIPELINE-BEATMAP.md) bagian 5.

| Tingkat | Target nada per detik | Lajur dipakai | Kuantisasi | Akor | Hold minimal | Jarak minimal antar nada |
| --- | --- | --- | --- | --- | --- | --- |
| Mudah | 1,0 sampai 1,8 | 3 lajur pertama | grid 1 ketukan | tidak | 1,5 ketukan | 0,35 s |
| Sedang | 1,8 sampai 3,2 | 4 lajur pertama | 1/8 | jarang, 2 nada di aksen kuat | 1 ketukan | 0,20 s |
| Sulit | 3,2 sampai 5,0 | semua | 1/8, isian 1/16 | 2 nada pada aksen | 0,75 ketukan | 0,12 s |
| Ahli | 5,0 sampai 8,0 | semua | 1/16 | 2 sampai 3 nada (5 lajur) | 0,5 ketukan | 0,08 s |

Brief menulis kuantisasi Mudah "1/4 ketukan"; maksudnya grid satu ketukan (not seperempat), seperti dijelaskan di 06-PIPELINE-BEATMAP bagian 5.1.

Sumber peristiwa per tingkat: Mudah memakai kick dan nada bass yang jatuh di ketukan; Sedang garis bass dan snare; Sulit bass, snare, dan sorotan lead; Ahli lead atau arpeggio ditambah bass.

Pemetaan lajur mengikuti pola bass dan melodi: nada naik digeser ke kanan, nada turun ke kiri, nada sama tetap di lajurnya kecuali terlalu rapat. Awal frasa ditempatkan menurut register (rendah di kiri, tinggi di kanan). Tanpa pitch, pita frekuensi menentukan kecenderungan, dibantu RNG berbenih agar bervariasi tetapi deterministik.

Pembatasan lajur di tingkat rendah (3 lajur di Mudah, 4 di Sedang) adalah konvensi genre: pada game gitar plastik, tingkat Easy hanya memakai tiga tombol pertama dan Medium menambah tombol keempat ([Wikipedia, Guitar controller](https://en.wikipedia.org/wiki/Guitar_controller)).

Di mode 4 lajur, "semua" berarti 4 lajur dan "4 lajur pertama" sama dengan semua lajur.

## 11. Panggung

| id | Nama | Isi |
| --- | --- | --- |
| `orbit-neon` | Orbit Neon | ruang angkasa, planet bercincin, kabut nebula, bintang |
| `planet-xylo` | Planet Xylo | permukaan planet asing berkristal, dua bulan, siluet penonton alien di kejauhan |
| `badai-listrik` | Badai Listrik | awan badai dengan kilat yang menyambar mengikuti ketukan, dibatasi untuk keamanan fotosensitif (bagian 17.1) |

Lagu bawaan memakai panggungnya sendiri (bagian 12). Lagu lokal dan Spotify mendapat panggung yang dipilih dari `songId` dengan RNG berbenih, sehingga lagu yang sama selalu tampil di panggung yang sama (aturan dokumen ini).

Panggung bereaksi pada ketukan (denyut kamera di ketukan birama) dan pada energi musik. Reaksi ini mati saat Kurangi gerakan aktif.

## 12. Lagu bawaan

Lima lagu orisinal, disintesis kode tanpa berkas audio. Artis tampil sebagai "Fantastic Beat". Audio dirender saat persiapan lagu dengan OfflineAudioContext (stereo 44,1 kHz), dan chart dibuat dari peristiwa komposisi yang waktunya diketahui pasti.

| id | Judul | BPM | Panggung | Durasi | Catatan |
| --- | --- | --- | --- | --- | --- |
| `langkah-pertama` | Langkah Pertama | 92 | orbit-neon | sekitar 60 s | lagu tutorial, pola sederhana |
| `orbit-neon` | Orbit Neon | 118 | orbit-neon | sekitar 110 s | synthwave, A minor |
| `planet-xylo` | Planet Xylo | 104 | planet-xylo | sekitar 110 s | groove funk alien, garis bass menonjol untuk pamer pola bass |
| `badai-listrik` | Badai Listrik | 128 | badai-listrik | sekitar 115 s | electro house, F minor |
| `hujan-meteor` | Hujan Meteor | 150 | badai-listrik | sekitar 110 s | cepat, untuk Sulit dan Ahli |

Setiap lagu bisa dimainkan di keempat tingkat dan di 4 maupun 5 lajur. Angka kesulitan 1 sampai 10 per tingkat (`BuiltinSongInfo.levels`) ditetapkan T06 setelah chart jadi dan tampil sebagai "Kesulitan {n}" di Detail lagu, tanpa ikon bintang ([../DESIGN.md](../DESIGN.md) bagian Ikon antarmuka).

## 13. Checkpoint, jeda, simpan, muat, latihan

### 13.1 Bagian lagu dan checkpoint

- Lagu dibagi menjadi bagian tiap 8 birama, atau mengikuti bagian dari komposisi untuk lagu bawaan.
- Saat permainan melewati awal bagian, sesi membuat snapshot dan menyimpannya ke slot `otomatis`. Itulah checkpoint.
- Checkpoint tidak menandai permainan sebagai dibantu. Memakainya yang menandai.

### 13.2 Menu jeda dan melanjutkan

Menu jeda berisi:

1. Lanjutkan
2. Ulang dari checkpoint
3. Simpan permainan (3 slot)
4. Muat permainan
5. Pengaturan cepat: volume, offset, kecepatan nada
6. Keluar ke pustaka

Cara Lanjutkan bekerja:

1. Hitung mundur 3, 2, 1 dalam keadaan hening, satu detik per angka (durasi per angka adalah aturan dokumen ini).
2. Audio diputar lagi dari 2 detik sebelum titik jeda.
3. Nada sebelum titik jeda tidak muncul dan tidak dinilai. Nada pertama yang dinilai adalah nada di titik jeda atau sesudahnya.
4. Hold yang sedang ditahan saat jeda dianggap selesai di titik jeda: poinnya sampai titik itu tetap, combo tidak putus (aturan dokumen ini).

osu! memakai pola serupa: hitung mundur tiga hitungan sebelum lanjut, dan jeda ulang ditahan selama 1 detik setelah jeda terakhir ([DelayedResumeOverlay.cs](https://github.com/ppy/osu/blob/HEAD/osu.Game/Screens/Play/DelayedResumeOverlay.cs), commit 2024-05-01; [Player.cs](https://github.com/ppy/osu/blob/HEAD/osu.Game/Screens/Play/Player.cs), commit 2026-10-26). Hitung mundur osu! berdurasi 2 detik total; Fantastic Beat memakai 3 detik karena HP perlu waktu untuk posisi jari kembali ke layar.

Lagu Spotify dilanjutkan dengan memutar ulang pemutar di posisi 2 detik sebelum titik jeda; jamnya dikunci ulang dari polling seperti di awal lagu.

### 13.3 Simpan dan muat

- Simpan permainan menulis `SavedGame` (lagu, tingkat, jumlah lajur, loadout, snapshot sesi) ke salah satu dari 3 slot. Slot yang terisi menampilkan judul lagu, tingkat, dan waktu simpan, dan menimpanya memerlukan konfirmasi.
- Muat permainan tersedia dari menu jeda dan dari menu utama ("Lanjutkan permainan tersimpan", tampil bila ada simpanan). Daftar menampilkan slot `otomatis` dan tiga slot manual.
- Memuat memulihkan snapshot, lalu melanjutkan dengan alur yang sama seperti Lanjutkan (13.2).
- Ulang dari checkpoint memulihkan snapshot di slot `otomatis`.

### 13.4 Penanda dibantu

Permainan yang memakai muat, ulang dari checkpoint, atau lanjut dari checkpoint setelah gagal ditandai "dibantu" di layar hasil dan di rekor (`assisted`). Tanda ini tidak menghapus rekor; ia hanya memberi tahu bahwa skor itu tidak dicapai dalam sekali jalan. Menyimpan tanpa memuat tidak menandai dibantu.

### 13.5 Latihan

- Tersedia untuk lagu bawaan dan lokal (pemutar buffer). Lagu Spotify tidak punya Latihan karena pemutarnya tidak bisa diperlambat.
- Pemain memilih bagian awal dan kecepatan 75% atau 100%.
- Latihan otomatis Tanpa gagal dan tidak menyimpan rekor (aturan dokumen ini). Rock Band 4 juga tidak menyimpan Best % dari mode latihannya ([Harmonix, 20 Mei 2016](https://www.harmonixmusic.com/blog/practice-makes-perfect-practice-mode-comes-to-rock-band-4)).
- Jendela penilaian tetap dihitung dalam waktu-lagu, sehingga di kecepatan 75% jendela terasa sekitar 1,33 kali lebih longgar dalam waktu nyata. Ini membuat latihan lebih ramah tanpa perubahan kontrak.
- Pembanding: Clone Hero membolehkan memilih satu atau beberapa bagian dan mengubah kecepatan saat bermain ([Clone Hero wiki](https://wiki.clonehero.net/books/clone-hero-manual/page/how-to-play)); Rock Band 4 menyediakan 100% sampai 70% dengan langkah 10% (sumber Harmonix di atas).

### 13.6 Jeda otomatis

Bila aplikasi berpindah ke latar belakang saat bermain dan opsi Jeda otomatis aktif (default), permainan dijeda dan menu jeda tampil saat pemain kembali. Lagu Spotify ikut dijeda.

## 14. Tutorial

Tutorial ditawarkan pada pembukaan pertama setelah profil dibuat (layar Profil baru, [03-LAYAR-DAN-ALUR.md](03-LAYAR-DAN-ALUR.md) bagian 3), bisa dilewati, dan bisa diulang dari menu utama. Lagunya `langkah-pertama`. Selama tutorial (`SessionConfig.tutorial`), Meleset tidak mengurangi Daya Panggung dan pemain tidak bisa gagal.

| Langkah | Isi | Pemain melakukan |
| --- | --- | --- |
| 1. Pengenalan | Kamera terbang menyusuri jalur menuju gerbang. | Menonton; ketuk untuk lanjut. |
| 2. Demonstrasi | Tangan bayangan (sentuh) atau tombol yang menyala (keyboard dan gamepad) menekan 4 nada otomatis. Teks: "Ketuk saat kristal menyentuh gerbang". | Menonton. |
| 3. Coba sendiri | 8 nada mudah, tanpa gagal. Langkah lanjut setelah pemain berhasil. Umpan balik: "Bagus, lanjutkan". | Menekan 8 nada. |
| 4. Nada hold | Demonstrasi hold, lalu giliran pemain. | Menahan hold sampai ekor. |
| 5. Pengali dan energi | Combo menaikkan pengali; energi penuh, lalu pakai skill. | Membangun combo dan menekan tombol skill. |
| 6. Selesai | Arahkan ke lagu Orbit Neon tingkat Mudah. | Memilih Main atau kembali ke menu. |

Teks tutorial menampilkan tombol yang benar-benar terpasang (misalnya `D F J K` atau nama tombol gamepad), bukan teks tetap. Selesai atau dilewati, `Profile.tutorialDone` menjadi `true` dan tawaran tutorial tidak muncul lagi.

Dasar rancangan:

- Apple menganjurkan onboarding yang interaktif, singkat, dan opsional; bila dilewati, jangan tampilkan lagi saat aplikasi dibuka berikutnya, tetapi tetap mudah ditemukan ([Apple HIG, Onboarding](https://developer.apple.com/design/human-interface-guidelines/onboarding)).
- Studi terhadap lebih dari 45.000 pemain di tiga game menemukan tutorial menaikkan waktu bermain sampai 29% hanya di game yang paling kompleks, dan hampir tidak berpengaruh di game yang mirip game lain di genrenya ([Andersen dkk., CHI 2012](https://grail.cs.washington.edu/projects/game-abtesting/chi2012/chi2012.pdf)). Genre jalur nada sudah dikenal, jadi tutorial dibuat pendek, enam langkah, dengan praktik langsung, bukan bacaan.

## 15. Lagu Spotify di dalam permainan

Aturan main untuk lagu Spotify sedikit berbeda:

- Toleransi otomatis Santai.
- Efek suara ketukan mati, karena audio game tidak boleh bercampur dengan audio Spotify.
- Nada dibuat dari grid ketukan hasil ketukan pemain (minimal 8 ketukan), atau dari berkas lokal lagu yang sama, atau dari paket chart. Audio Spotify tidak pernah diunduh, direkam, atau dianalisis.
- Nada pertama paling cepat di detik ke-3, karena lagu Spotify tidak bisa dimulai dari waktu negatif.
- Sinkron adaptif bisa menggeser jam sedikit demi sedikit berdasarkan rata-rata selisih tekanan pemain.
- Tidak ada Latihan.

Catatan risiko: pemilik proyek memilih integrasi Spotify penuh untuk pemakaian pribadi setelah diberi tahu bahwa Kebijakan Developer Spotify melarang pembuatan game (III.2) dan sinkronisasi rekaman suara dengan media visual (III.6) ([Spotify Developer Policy](https://developer.spotify.com/policy)). Spotify bisa menonaktifkan aplikasi developer (Client ID) kapan saja. Bila itu terjadi, tab Spotify berhenti berfungsi, sedangkan lagu bawaan, lagu lokal, dan rekor yang tersimpan di perangkat tidak terpengaruh. Rincian, batas akun, dan alternatif yang patuh ada di [05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md).

## 16. Pengaturan

Pengaturan disimpan di localStorage (`fb.settings.v1`) dengan bentuk `Settings` dari kontrak. Label di kolom kedua sama dengan teks final di [03-LAYAR-DAN-ALUR.md](03-LAYAR-DAN-ALUR.md) bagian 11; bila keduanya berbeda, 03 yang berlaku.

### 16.1 Permainan (`gameplay`)

| Kunci | Label | Nilai | Default |
| --- | --- | --- | --- |
| `noteSpeed` | Kecepatan nada | 1 sampai 4 | 2 |
| `tolerance` | Toleransi | Ketat, Normal, Santai | Normal |
| `noFail` | Tanpa gagal | ya, tidak | tidak |
| `laneCount` | Jumlah lajur bawaan | 4, 5 | 4 |
| `difficulty` | Tingkat bawaan | Mudah, Sedang, Sulit, Ahli | Mudah |
| `showEarlyLate` | Tampilkan Cepat atau Lambat | ya, tidak | ya |
| `haptics` | Getar | ya, tidak | ya |
| `autoPause` | Jeda otomatis | ya, tidak | ya |
| `hitSounds` | Efek suara ketukan | ya, tidak | tidak |

Kecepatan nada menentukan berapa lama kristal terlihat sebelum mencapai gerbang. Usulan pemetaan: waktu tampak = 3 detik dibagi `noteSpeed`, sehingga 1 berarti 3 detik, 2 berarti 1,5 detik, 4 berarti 0,75 detik (aturan dokumen ini). Kecepatan nada hanya mengubah tampilan, bukan penilaian.

Efek suara ketukan selalu mati untuk lagu Spotify. Getar memakai `platform.haptic`: `ringan` saat tonggak combo dan naik pengali, `sedang` saat skill dimulai dan saat panggung padam (aturan dokumen ini). Getar tidak dipakai per nada, supaya polanya tetap punya arti; Apple menganjurkan getar yang konsisten dan selalu terhubung dengan sebab yang jelas ([Apple HIG, Playing haptics](https://developer.apple.com/design/human-interface-guidelines/playing-haptics)).

### 16.2 Kontrol (`controls`)

| Kunci | Label | Default |
| --- | --- | --- |
| `lanes4` | Tombol lajur, 4 lajur | `KeyD KeyF KeyJ KeyK` |
| `lanes5` | Tombol lajur, 5 lajur | `KeyD KeyF Space KeyJ KeyK` |
| `skill` | Tombol skill | `Enter`, `ShiftRight` |
| `jeda` | Tombol jeda | `Escape`, `KeyP` |
| `gamepadLanes4` | Gamepad lajur, 4 lajur | `6, 4, 5, 7` |
| `gamepadLanes5` | Gamepad lajur, 5 lajur | `6, 4, 0, 5, 7` |
| `gamepadSkill` | Gamepad skill | `3` |
| `gamepadJeda` | Gamepad jeda | `9` |
| `leftHanded` | Mode kidal | tidak |
| `touchZone` | Zona sentuh | `bawah` (pilihan lain `penuh`) |

### 16.3 Audio (`audio`)

| Kunci | Label | Nilai | Default |
| --- | --- | --- | --- |
| `music` | Volume musik | 0 sampai 1 | 0,9 |
| `sfx` | Volume efek | 0 sampai 1 | 0,6 |
| `audioOffsetMs` | Offset audio | ms, positif berarti audio terdengar lebih lambat | 0 |
| `visualOffsetMs` | Offset visual | ms, menggeser gambar nada tanpa mengubah penilaian | 0 |

Kedua offset diisi lewat layar Kalibrasi. Kalibrasi penting di HP karena headset Bluetooth menambah jeda yang besar: pengukuran yang dilaporkan MacRumors mendapati AirPods generasi pertama 274 ms, AirPods 2 178 ms, dan AirPods Pro 144 ms ([MacRumors, 23 Desember 2019](https://www.macrumors.com/2019/12/23/airpods-pro-bluetooth-latency/)), dan jeda itu bisa berubah selama pemakaian ([Apple Developer Forums](https://developer.apple.com/forums/thread/126277)). Clone Hero juga memisahkan offset audio dan offset video ([Clone Hero wiki, Calibrating audio and video](https://wiki.clonehero.net/books/guides-and-tutorials/page/calibrating-audio-and-video)).

### 16.4 Grafis (`graphics`)

| Kunci | Label | Nilai | Default |
| --- | --- | --- | --- |
| `quality` | Kualitas | Otomatis, Rendah, Sedang, Tinggi | Otomatis |
| `fpsCap` | Batas FPS | 30, 60, tanpa batas (`0`) | 60 |
| `flashes` | Efek kilat | ya, tidak | ya |
| `reducedMotion` | Kurangi gerakan | Ikuti sistem, Ya, Tidak | Ikuti sistem |
| `showFps` | Tampilkan FPS | ya, tidak | tidak |

### 16.5 Tampilan (`display`)

| Kunci | Label | Nilai | Default |
| --- | --- | --- | --- |
| `colorblindGlyphs` | Simbol lajur | ya, tidak | tidak |
| `hudScale` | Ukuran HUD | angka skala | 1 |

Kontrak belum menetapkan rentang `hudScale`. Usulan: 0,8 sampai 1,4 dengan langkah 0,1 (aturan dokumen ini).

### 16.6 Spotify (`spotify`, di Akun dan Koneksi)

| Kunci | Label | Nilai | Default |
| --- | --- | --- | --- |
| `clientIdOverride` | Client ID Spotify | teks | kosong (memakai nilai build) |
| `preferredPlayer` | Pemutar | Otomatis, Browser, Spotify Connect | Otomatis |
| `adaptiveSync` | Sinkron adaptif | ya, tidak | ya |

### 16.7 Pengaturan di luar `Settings`

Bagian Data berisi ekspor cadangan, impor cadangan, dan hapus semua data (`StorageService`). Pengaturan cepat di menu jeda mengubah `music`, `sfx`, `audioOffsetMs`, dan `noteSpeed` langsung, tanpa keluar dari lagu.

## 17. Aksesibilitas

### 17.1 Fotosensitif

- Layar peringatan fotosensitif tampil sekali saat aplikasi pertama dibuka (`Profile.photosensitivityAcknowledged`). Isinya menyebut adanya kilat di panggung Badai Listrik dan letak opsi Efek kilat.
- Peringatan saja tidak cukup. Panduan Xbox menyebut sekitar 1 dari 4.000 orang bisa mengalami kejang akibat kilatan atau pola tertentu, dan menyatakan bahwa menghilangkan pemicu lebih diutamakan daripada layar peringatan ([XAG 118](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/118), diperbarui 2026-12-02). Karena itu batas kilat dipasang di renderer, bukan diserahkan ke pemain.
- WCAG 2.3.1 menyatakan halaman web tidak boleh memuat sesuatu yang berkedip lebih dari tiga kali dalam satu detik, kecuali kilatannya di bawah ambang luas dan luminans; kilatan umum didefinisikan sebagai sepasang perubahan luminans relatif 10% atau lebih, dan ambang luasnya 25% dari medan pandang 10 derajat ([W3C, Understanding 2.3.1](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html)).
- Aturan Fantastic Beat: kilatan area besar paling banyak 3 per detik dalam keadaan apa pun. Pada 150 BPM (Hujan Meteor) ketukan jatuh 2,5 kali per detik, jadi kilat per ketukan masih di bawah batas, tetapi kilat per setengah ketukan akan melanggar dan harus dilewati.
- Efek kilat mati: kilatan area besar tidak ada sama sekali. Tampilan kilat pengganti mengikuti [../DESIGN.md](../DESIGN.md) bagian Kilatan dan keamanan fotosensitif.
- Umpan balik Meleset tidak memakai kilatan layar penuh berwarna merah atau Koral. Meleset ditandai di gerbang lajur itu saja.

### 17.2 Buta warna

- Identitas lajur utamanya adalah posisi. Warna adalah penanda kedua, dan simbol (segitiga, bulat, belah ketupat, kotak, plus) menjadi penanda ketiga saat Simbol lajur aktif. Pedoman aksesibilitas game menganjurkan informasi penting tidak disampaikan dengan warna saja, dan memakai warna sebagai cadangan untuk teks, simbol, atau bentuk ([Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/ensure-no-essential-information-is-conveyed-by-a-fixed-colour-alone/)).
- Apple menyebut pasangan merah dan hijau serta biru dan oranye sulit dibedakan bagi sebagian penyandang buta warna, dan menganjurkan penanda bentuk atau ikon di samping warna ([Apple HIG, Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)). Palet lajur memuat Langit (biru) dan Emas (kuning jingga), jadi simbol lajur perlu diuji dengan simulator buta warna di T08.
- Penilaian selalu tampil sebagai kata, bukan warna saja. Daya Panggung rendah ditandai sel heksagon yang tersisa dan label "Daya rendah", dengan Koral sebagai penanda tambahan.

### 17.3 Kurangi gerakan

- Nilai `sistem` mengikuti `prefers-reduced-motion`, yang didukung Chrome 74, Firefox 63, dan Safari 10.1 ke atas ([MDN browser-compat-data](https://github.com/mdn/browser-compat-data/blob/HEAD/css/at-rules/media.json), dibaca 2026-12-09).
- Saat aktif: denyut kamera di ketukan mati, kilat mati, kamera menu diam, transisi layar memakai pudar, bukan geser atau zoom. Gerak kristal di jalur tetap ada karena itu inti permainan.
- Dasar: Apple menganjurkan game mengurangi animasi otomatis dan berulang, termasuk zoom, skala, dan gerak di tepi pandang, saat Reduce Motion aktif ([Apple HIG, Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)). Panduan Xbox meminta pemain bisa menghentikan atau mengurangi konten yang bergerak dan mengatur gerak kamera ([XAG 117](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/117)).

### 17.4 Kidal, sentuh, getar, dan kalibrasi

- Mode kidal (2.5) membalik urutan lajur di layar. Tombol keyboard, gamepad, dan sentuh ikut dicerminkan, jadi kontrol paling kiri selalu memicu lajur yang tampil paling kiri.
- Target sentuh di 2.3.
- `navigator.vibrate` tidak didukung Safari, termasuk Safari iOS ([MDN browser-compat-data, Navigator](https://github.com/mdn/browser-compat-data/blob/HEAD/api/Navigator.json)). Di web iPhone, opsi Getar tidak berefek; aplikasi native memakai `@capacitor/haptics`, yang tidak melakukan apa-apa di perangkat tanpa Taptic Engine atau vibrator ([Capacitor Haptics](https://capacitorjs.com/docs/apis/haptics)).
- Kalibrasi offset (16.3) membantu pemain dengan headset nirkabel.

## 18. Pagar orisinalitas

Ahmad mengirim referensi berupa tangkapan layar Guitar Hero 2 dan 3, game gitar mobile, osu!mania 4K, dan game 7 tombol. Yang diambil hanya mekanik genre.

### 18.1 Dasar hukum yang dipakai

- Di Indonesia, Pasal 41 huruf b UU 28 Tahun 2014 tentang Hak Cipta menyatakan hak cipta tidak melindungi "setiap ide, prosedur, sistem, metode, konsep, prinsip, temuan atau data walaupun telah diungkapkan, dinyatakan, digambarkan, dijelaskan, atau digabungkan dalam sebuah Ciptaan" ([Wikisumber, UU 28/2014 halaman 20](https://id.wikisource.org/wiki/Halaman:UU_No._28_Tahun_2014.djvu/20); transkripsi, belum dicocokkan dengan Lembaran Negara).
- Di Amerika Serikat, Copyright Office menyatakan hak cipta tidak melindungi gagasan, metode, dan sistem, dan bahwa nama, judul, dan frasa pendek tidak bisa dilindungi hak cipta, walau dalam keadaan tertentu bisa dilindungi hukum merek ([Circular 33, revisi 03/2021](https://www.copyright.gov/circs/circ33.pdf)).
- Batasnya ada pada ekspresi dan tampilan. Dalam Tetris Holding v. Xio Interactive (D.N.J., 30 Mei 2012), pengadilan menyatakan aturan dasar Tetris tidak dilindungi, tetapi tampilan spesifiknya dilindungi, dan Mino yang meniru tampilan itu dinyatakan melanggar hak cipta dan trade dress ([Wikipedia](https://en.wikipedia.org/wiki/Tetris_Holding,_LLC_v._Xio_Interactive,_Inc.)).
- Nama dilindungi merek. GUITAR HERO terdaftar atas nama Activision Publishing (registrasi 3299080, status aktif dan diperpanjang) ([USPTO TSDR](https://tsdr.uspto.gov/statusview/sn78613665)). Pada 2007 Activision mengirim surat yang menyebut nama "Piano Hero" melanggar merek mereka, dan pengembangnya mengganti nama ([Synthesia, riwayat](https://www.synthesiagame.com/support/history/cease)).

Bagian ini bukan nasihat hukum. Tujuannya membuat Fantastic Beat jelas berbeda dari game lain, bukan mencari batas paling tipis.

### 18.2 Konvensi genre yang dipakai

| Mekanik | Contoh di game lain |
| --- | --- |
| Jalur nada yang bergerak menuju garis tekan | umum di genre, termasuk osu!mania dan Clone Hero |
| Penilaian bertingkat berdasarkan selisih waktu | osu!mania, Quaver, ITG, Arcaea (bagian 4.4) |
| Combo dan pengali naik tiap 10 nada sampai x4 | Clone Hero, YARG (bagian 5.2) |
| Nada hold dan akor | umum di genre |
| Meter nyawa dan opsi tanpa gagal | YARG, Clone Hero (bagian 8) |
| Meter yang diisi lalu dipakai untuk efek sementara | Clone Hero mewajibkan meter setengah penuh untuk mengaktifkan efeknya ([Clone Hero wiki, Dictionary](https://wiki.clonehero.net/books/general-info/page/dictionary)) |
| Tingkat rendah memakai lebih sedikit lajur | game gitar plastik (bagian 10) |
| Peringkat dari akurasi | osu!mania (bagian 5.4) |
| Indikator Cepat atau Lambat | DDR (bagian 4.2) |
| Latihan per bagian dengan kecepatan lebih lambat | Rock Band 4, Clone Hero (bagian 13.5) |
| Mode kidal | YARG (bagian 2.5) |
| Kalibrasi offset audio dan visual | Clone Hero (bagian 16.3) |

### 18.3 Yang dihindari

| Hal | Yang tidak boleh | Yang dipakai Fantastic Beat |
| --- | --- | --- |
| Nama | "Hero" atau nama produk game lain di judul, mode, atau fitur | Fantastic Beat |
| Nama mekanik | "Star Power", "Rock Meter", dan nama khas game lain ([Wikipedia, Guitar Hero](https://en.wikipedia.org/wiki/Guitar_Hero_(video_game))) | Energi Fantastis, Daya Panggung |
| Urutan warna | hijau, merah, kuning, biru, oranye dari kiri ke kanan, urutan khas tombol gitar plastik ([Wikipedia, Guitar controller](https://en.wikipedia.org/wiki/Guitar_controller)) | Toska, Langit, Anggrek, Koral, Emas, dingin ke hangat |
| Bentuk nada dan gerbang | bentuk nada dan garis tekan yang meniru game lain | kristal heksagon dan gerbang bergaya kristal |
| Meteran | tiruan bentuk meteran performa atau meteran efek khusus game lain | deret 10 sel heksagon Daya Panggung dan bola energi |
| Latar | panggung konser, penonton manusia di arena | luar angkasa, planet asing, badai listrik |
| Karakter | rocker bergaya karakter game lain | Nara, Bimo, Zuzu, Volta |
| Aset | aset GUI, font, logo, atau lagu dari game lain; Clone Hero misalnya memakai aset GUI dari game Guitar Hero ([Wikipedia, Clone Hero](https://en.wikipedia.org/wiki/Clone_Hero)) | semua aset dibuat sendiri, font OFL |
| Impor chart | pengimpor lagu dari cakram game lain, seperti yang dulu ada di Frets on Fire ([readme Frets on Fire](https://github.com/skyostil/fretsonfire/blob/HEAD/readme.txt)) | paket chart format sendiri (`fantastic-beat-pack`) |

Nama "Star Power" sudah diperiksa: penelusuran tidak menemukan pendaftaran merek atas nama Activision untuk frasa itu (belum terverifikasi langsung di basis data USPTO). Fantastic Beat tetap tidak memakainya, karena frasa itu identik dengan seri tersebut; Activision sendiri mengganti namanya menjadi "Hero Powers" di Guitar Hero Live ([GameSpot](https://www.gamespot.com/articles/guitar-hero-live-sees-star-power-return-but-with-a/1100-6428694/)).

Catatan jujur tentang warna: rona lajur Fantastic Beat dekat dengan set rona tombol gitar plastik di beberapa tempat. Di mode 5 lajur, kedua ujungnya sejajar dengan ujung urutan itu: Toska (hijau kebiruan) di kiri seperti tombol hijau, dan Emas (kuning jingga) di kanan seperti tombol oranye. Di mode 4 lajur, keempat rona (Toska, Langit, Koral, Emas) mendekati empat dari lima rona set itu (hijau, biru, merah, kuning), walau urutannya berbeda. Koral di lajur 4 juga dipakai antarmuka sebagai warna bahaya. Warna lajur berasal dari brief, jadi pilihan untuk menjauhkannya (menggeser Toska ke arah sian dan Emas ke arah kuning lemon, atau mengganti Koral di mode 4 lajur dengan rona di luar set itu) menunggu keputusan pemilik proyek dan dicatat di [STATUS.md](STATUS.md). Sampai diputuskan, T08 dan DESIGN.md menjaga Toska tetap terbaca sebagai toska, bukan hijau murni.

## 19. Aturan yang ditambahkan dokumen ini

Brief tidak mengatur hal-hal berikut, jadi dokumen ini menetapkannya. Semua perlu disetujui pemilik proyek dan, bila perlu, dimasukkan ke brief atau kontrak.

1. Tekanan dinilai terhadap nada paling awal yang belum dinilai di lajur itu (4.2).
2. Jendela efektif = (jendela toleransi + bonus Presisi) × 1,4 saat Gravitasi Nol (4.3).
3. Poin per nada dan per tick hold dibulatkan ke bilangan bulat terdekat; Gema Ganda juga menggandakan tick hold (5.1).
4. Meleset yang ditahan Perisai Kilat tetap Meleset untuk akurasi dan Full Combo (5.4).
5. Tick hold tidak menambah combo, energi, atau Daya Panggung (3).
6. Energi tidak bertambah selama skill aktif (7.2).
7. Hold yang sedang ditahan saat jeda dianggap selesai di titik jeda; hitung mundur satu detik per angka (13.2).
8. Latihan otomatis Tanpa gagal dan tidak menyimpan rekor; jendela tetap dalam waktu-lagu (13.5).
9. Panggung lagu lokal dan Spotify dipilih dari `songId` dengan RNG berbenih (11).
10. Waktu tampak nada = 3 detik / `noteSpeed` (16.1).
11. Rentang `hudScale` 0,8 sampai 1,4 (16.5).
12. Pola getar: `ringan` di tonggak combo dan naik pengali, `sedang` saat skill dan panggung padam (16.1).
13. Tombol skill gamepad mengikuti kontrak (indeks 3), bukan brief (RB atau RT) (2.4).
