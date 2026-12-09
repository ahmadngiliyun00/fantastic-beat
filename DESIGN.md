# Arah desain Fantastic Beat

Berkas ini dibaca agen dan orang yang mengerjakan antarmuka, HUD, panggung 3D, ikon, dan teks yang tampil ke pemain. Isinya adalah data desain: identitas, dial, palet, tipografi, motif, gerak, dan suara teks. Aturan antislop (mode DURING) tetap berlaku sebagai filter di atasnya. Bila ada isi berkas ini yang bertabrakan dengan aturan antislop, sebutkan bagian dan aturannya, lalu tanyakan ke pemilik proyek.

Sumber keputusan: brief keputusan 2026-12-09 (dirangkum di [docs/01-VISI-DAN-LINGKUP.md](docs/01-VISI-DAN-LINGKUP.md)). Layar dan teksnya ada di [docs/03-LAYAR-DAN-ALUR.md](docs/03-LAYAR-DAN-ALUR.md).

## Identitas

Fantastic Beat adalah game ritme 3D tentang kristal nada yang meluncur di jalur bercahaya menuju gerbang. Panggungnya bukan konser, melainkan ruang angkasa elektrik: orbit dengan planet bercincin, permukaan planet asing berkristal dengan penonton alien di kejauhan, dan awan badai yang menyambar mengikuti ketukan.

Ciri tampilan Fantastic Beat:

- Bentuk kristal heksagon. Nada, gerbang, tombol utama, panel, dan logo memakai bentuk yang sama: heksagon atau persegi dengan sudut terpancung 45 derajat.
- Retakan kilat. Garis zig-zag yang hanya muncul di logo dan pada saat pengali naik, sehingga tetap terasa istimewa.
- Warna lajur dingin ke hangat. Kiri ke kanan bergerak dari toska ke emas, dan setiap warna punya simbol sendiri.

Pemainnya Ahmad dan teman dekatnya, bermain terutama di HP. Desain mengutamakan nada yang terbaca jelas di layar kecil, bukan kemegahan menu.

## Design Read dan dial

Membaca ini sebagai: game ritme 3D untuk HP dan desktop, untuk pemain kasual (pemilik proyek dan teman dekat), dengan bahasa visual panggung kosmik elektrik, dial ENERGY 3 / RHYTHM 2 / MOTION 3 saat bermain dan MOTION 2 di menu.

| Dial | Nilai | Artinya di Fantastic Beat |
| --- | --- | --- |
| ENERGY | 3 | Panggung 3D, kristal bercahaya, dan kata umpan balik besar memberi energi. Energi itu datang dari permainan, bukan dari hiasan menu. |
| RHYTHM | 2 | Layar menu memakai pola yang konsisten (daftar, panel, tombol aksi di bawah) dengan beberapa pengecualian yang disengaja: judul, hasil, dan Karakter dan Gitar memakai komposisi sendiri. |
| MOTION | 3 saat bermain, 2 di menu | Saat bermain kamera berdenyut di ketukan birama, kristal pecah saat kena, dan kilat menyambar di Badai Listrik. Di menu hanya ada transisi layar pendek dan panggung latar yang bergerak pelan. |

Satu titik fokus per layar:

| Layar | Titik fokus |
| --- | --- |
| Judul | logo kristal |
| Menu utama | tombol Main |
| Pustaka | daftar lagu |
| Detail lagu | tombol Main |
| Permainan | garis gerbang |
| Hasil | peringkat |
| Karakter dan Gitar | pratinjau 3D |
| Pengaturan | daftar pengaturan pada tab aktif |

## Palet

### Warna antarmuka

Tema gelap adalah keputusan fungsional: latarnya ruang angkasa, dan kristal nada butuh kontras setinggi mungkin terhadap jalur. Tidak ada mode terang di v0.1, jadi tidak ada sakelar tema yang harus dirawat.

| Token | Nama | Hex | Peran | Tidak dipakai untuk |
| --- | --- | --- | --- | --- |
| `--malam` | Malam Orbit | `#070B1A` | latar dasar semua layar, alas jalur 3D, teks di atas tombol terang | |
| `--lambung` | Lambung | `#10172E` | panel, kartu lagu, menu jeda, panel HUD (opasitas 92%) | |
| `--garis` | Garis | `#24304F` | pemisah antarbaris dan antarbagian yang hanya hiasan | batas kontrol (kontrasnya hanya 1,36 sampai 1,50) |
| `--garis-tegas` | Garis Tegas | `#5A6A91` | batas kotak isian, trek slider, sakelar dalam keadaan mati, kartu yang bisa dipilih | teks |
| `--teks` | Teks Utama | `#EAF2FF` | judul, isi, angka HUD | |
| `--teks-kedua` | Teks Kedua | `#A9B6D3` | keterangan, label kecil, status "Segera hadir" | teks yang wajib dibaca saat bermain |
| `--toska` | Aurora Toska | `#2EE6C5` | warna inti: cincin fokus, pilihan aktif, tab aktif, sakelar menyala, isi progres | tombol aksi utama |
| `--emas` | Emas Gamelan | `#FFC53D` | satu aksen: tombol Main, naik pengali, rekor baru | tautan, ikon umum, latar panel |
| `--koral` | Koral | `#FF6B5A` | status bahaya saja: Daya Panggung rendah, kata Meleset, galat | hiasan, tombol biasa |

`--garis-tegas` adalah tambahan di luar brief. Garis `#24304F` dari brief hanya mencapai 1,50:1 terhadap Malam Orbit, di bawah 3:1 yang diminta WCAG 2.2 butir 1.4.11 untuk batas komponen yang perlu dikenali ([W3C, Understanding 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)). Garis tetap dipakai untuk pemisah hiasan, dan batas kontrol memakai Garis Tegas.

Hitungan palet: dua warna inti (Toska dan netral Malam ke Lambung) ditambah satu aksen (Emas), sesuai batas R-29. Koral adalah warna status, bukan warna dekorasi.

Kebijakan Developer Spotify bagian VI meminta aplikasi pihak ketiga terlihat berbeda dari layanan Spotify ([Spotify Developer Policy](https://developer.spotify.com/policy), "Visual Differentiation"). Palet ini tidak memakai hijau Spotify dan tidak meniru tata letak aplikasinya.

### Warna lajur dan simbolnya

Warna lajur adalah sistem fungsional yang terpisah dari palet antarmuka. Warna ini hanya muncul di kristal nada, gerbang, dan efek kena pada lajurnya. Menu tidak memakai warna lajur, kecuali pratinjau pengaturan tombol yang memang menunjukkan lajur.

| Lajur (5) | Lajur (4) | Nama | Hex | Simbol |
| --- | --- | --- | --- | --- |
| 1 | 1 | Toska | `#2EE6C5` | segitiga |
| 2 | 2 | Langit | `#4DA8FF` | bulat |
| 3 | tidak dipakai | Anggrek | `#C77DFF` | belah ketupat |
| 4 | 3 | Koral | `#FF6B5A` | kotak |
| 5 | 4 | Emas | `#FFC53D` | plus |

Mode kidal membalik urutan lajur di layar dan di input. Warna dan simbol ikut berpindah bersama lajurnya.

Identitas lajur pertama-tama ditentukan posisinya (kiri ke kanan). Warna membantu, simbol menjamin. Pedoman aksesibilitas game meminta informasi penting tidak disampaikan lewat warna saja ([Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/ensure-no-essential-information-is-conveyed-by-a-fixed-colour-alone/)). Pasangan yang paling mirip bagi sebagian pemain buta warna adalah Toska dengan Langit dan Koral dengan Emas. Karena itu:

- Pengaturan Simbol lajur (`display.colorblindGlyphs`, default mati) menampilkan simbol di muka setiap kristal nada dan di tengah setiap gerbang.
- Saat pengaturan itu mati, gerbang tetap menampilkan simbolnya sebagai garis tipis berwarna lajur, dan kristal tampil polos.
- Simbol digambar gelap (`#070B1A`) di atas kristal terang. Kontrasnya 7,00:1 sampai 12,41:1 (lihat tabel kontras).

Koral dan Emas juga dipakai antarmuka sebagai warna bahaya dan aksen. Bentrokan ini diterima karena konteksnya berbeda: warna lajur hanya ada di jalur 3D, sedangkan Koral dan Emas antarmuka hanya ada di panel HUD dan menu. Kata Meleset selalu ditulis, tidak pernah hanya berupa warna.

### Kontras yang dihitung

Semua rasio di bawah dihitung dengan rumus luminans relatif WCAG 2.x ([W3C, definisi contrast ratio](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)) memakai skrip di akhir bagian ini. Ambangnya 4,5:1 untuk teks biasa, 3:1 untuk teks besar dan batas komponen.

Panel HUD dan alas jalur digambar di atas panggung 3D yang warnanya berubah. Rasionya dihitung untuk kasus terburuk, yaitu piksel panggung putih penuh di belakang panel:

- `hud` = Lambung dengan opasitas 92% di atas putih = `#232A3F`.
- `alas-jalur` = Malam Orbit dengan opasitas 85% di atas putih = `#2C303C`.

| Teks atau elemen | Latar | Rasio | Dipakai untuk | Ambang |
| --- | --- | --- | --- | --- |
| Teks Utama `#EAF2FF` | Malam `#070B1A` | 17,39 | isi layar | lulus 4,5 |
| Teks Utama | Lambung `#10172E` | 15,75 | isi panel | lulus 4,5 |
| Teks Utama | hud `#232A3F` | 12,64 | angka HUD | lulus 4,5 |
| Teks Kedua `#A9B6D3` | Malam | 9,63 | keterangan | lulus 4,5 |
| Teks Kedua | Lambung | 8,71 | keterangan di panel | lulus 4,5 |
| Teks Kedua | hud | 7,00 | label HUD | lulus 4,5 |
| Toska `#2EE6C5` | Malam | 12,35 | tab aktif, nilai terpilih | lulus 4,5 |
| Toska | Lambung | 11,18 | pilihan aktif di panel | lulus 4,5 |
| Toska | hud | 8,98 | bola energi, label skill | lulus 4,5 |
| Emas `#FFC53D` | Malam | 12,41 | label rekor baru | lulus 4,5 |
| Emas | Lambung | 11,24 | pengali di panel | lulus 4,5 |
| Emas | hud | 9,02 | pengali di HUD | lulus 4,5 |
| Koral `#FF6B5A` | Malam | 7,00 | pesan galat | lulus 4,5 |
| Koral | Lambung | 6,34 | galat di panel | lulus 4,5 |
| Koral | hud | 5,09 | kata Meleset, Daya Panggung rendah | lulus 4,5 |
| Malam `#070B1A` | Emas | 12,41 | label tombol Main | lulus 4,5 |
| Malam | Toska | 12,35 | label tombol pilihan aktif | lulus 4,5 |
| Garis Tegas `#5A6A91` | Malam | 3,64 | batas kotak isian | lulus 3 |
| Garis Tegas | Lambung | 3,30 | batas kontrol di panel | lulus 3 |
| Garis `#24304F` | Malam | 1,50 | pemisah hiasan saja | tidak untuk kontrol |
| Garis | Lambung | 1,36 | pemisah hiasan saja | tidak untuk kontrol |
| Kristal Toska | alas-jalur | 8,30 | nada lajur 1 | lulus 3 |
| Kristal Langit `#4DA8FF` | alas-jalur | 5,24 | nada lajur 2 | lulus 3 |
| Kristal Anggrek `#C77DFF` | alas-jalur | 4,89 | nada lajur 3 (5 lajur) | lulus 3 |
| Kristal Koral | alas-jalur | 4,70 | nada lajur Koral | lulus 3 |
| Kristal Emas | alas-jalur | 8,34 | nada lajur Emas | lulus 3 |
| Simbol Malam | Langit | 7,80 | simbol di kristal | lulus 3 |
| Simbol Malam | Anggrek | 7,28 | simbol di kristal | lulus 3 |
| Simbol Malam | Koral | 7,00 | simbol di kristal | lulus 3 |

Akibatnya bagi implementasi:

- Panel HUD minimal 92% opak. Pada 88%, kata Meleset berwarna Koral turun ke 4,48:1 dan gagal.
- Jalur 3D selalu punya alas gelap minimal 85% opak di bawah kristal, apa pun panggungnya. Langit-langit terang, kilat, dan planet boleh terlihat di luar jalur, tidak di bawah nada.
- Teks tidak pernah diletakkan langsung di atas panggung 3D tanpa panel.
- Status nonaktif ("Segera hadir") memakai Teks Kedua, bukan warna yang lebih redup. WCAG membebaskan kontrol nonaktif dari syarat kontras, tetapi labelnya tetap harus terbaca.

Skrip hitung (jalankan dengan `python3`):

```python
def lin(c):
    c /= 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def lum(h):
    r, g, b = (int(h[i:i + 2], 16) for i in (1, 3, 5))
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)

def ratio(a, b):
    hi, lo = sorted((lum(a), lum(b)), reverse=True)
    return (hi + 0.05) / (lo + 0.05)

def mix(fg, bg, alpha):
    f = [int(fg[i:i + 2], 16) for i in (1, 3, 5)]
    g = [int(bg[i:i + 2], 16) for i in (1, 3, 5)]
    return '#' + ''.join(f'{round(alpha * x + (1 - alpha) * y):02X}' for x, y in zip(f, g))

hud = mix('#10172E', '#FFFFFF', 0.92)         # '#232A3F'
alas_jalur = mix('#070B1A', '#FFFFFF', 0.85)  # '#2C303C'
print(round(ratio('#FF6B5A', hud), 2))        # 5.09
```

Setiap warna atau opasitas baru wajib dihitung ulang dengan skrip ini sebelum dipakai, dan hasilnya ditambahkan ke tabel.

## Tipografi

| Peran | Huruf | Ketebalan | Alasan |
| --- | --- | --- | --- |
| Judul layar, angka HUD, skor, peringkat, kata penilaian | Chakra Petch | 600, 700 | Dirancang dengan metode garis lurus dan sudut 45 derajat tanpa lengkungan ([Cadson Demak, repo Chakra Petch](https://github.com/cadsondemak/Chakra-Petch)), sehingga hurufnya satu keluarga dengan motif sudut terpancung. |
| Teks isi, tombol, label, pengaturan | Plus Jakarta Sans | 400, 600, 700 | Dirancang Gumpita Rahayu (Tokotype) untuk identitas +Jakarta City of Collaboration tahun 2020 ([repo Plus Jakarta Sans](https://github.com/tokotype/PlusJakartaSans)). Bentuknya terbuka dan terbaca di layar kecil, dan asalnya cocok untuk game berbahasa Indonesia. |

Keduanya berlisensi SIL Open Font License 1.1 (tercantum di kedua repo di atas) dan dibundel lokal lewat Fontsource. Tidak ada font yang dimuat dari CDN, supaya game tetap jalan tanpa jaringan.

Skala huruf (px CSS, `clamp` antara HP potret dan desktop):

| Token | Ukuran | Huruf | Untuk |
| --- | --- | --- | --- |
| `--huruf-raksasa` | `clamp(40px, 9vw, 72px)` | Chakra Petch 700 | peringkat di layar hasil, hitung mundur |
| `--huruf-judul` | `clamp(26px, 5vw, 36px)` | Chakra Petch 700 | judul layar |
| `--huruf-subjudul` | `clamp(19px, 3vw, 24px)` | Chakra Petch 600 | judul bagian, judul lagu di detail |
| `--huruf-isi` | 16px | Plus Jakarta Sans 400 | isi, deskripsi |
| `--huruf-tombol` | 16px | Plus Jakarta Sans 600 | label tombol |
| `--huruf-kecil` | 14px | Plus Jakarta Sans 400 | keterangan, metadata lagu |
| `--huruf-hud-skor` | `clamp(24px, 6vw, 40px)` | Chakra Petch 700 | skor |
| `--huruf-hud-kata` | `clamp(28px, 7vw, 48px)` | Chakra Petch 700 | Sempurna, Bagus, Oke, Meleset, kata semangat |
| `--huruf-hud-label` | 13px | Plus Jakarta Sans 600 | label kecil HUD seperti "Daya" |

Aturan:

- Ukuran terkecil 14px untuk teks yang dibaca di menu. Satu-satunya pengecualian adalah label HUD 13px yang selalu berdampingan dengan angka atau ikon besar. Ukuran HUD di Tampilan (`display.hudScale`, 80% sampai 140%) mengalikan semua ukuran HUD.
- Angka skor dan akurasi memakai `font-variant-numeric: tabular-nums` supaya lebarnya tidak melompat setiap kali berubah. Apakah Chakra Petch punya fitur `tnum` belum terverifikasi. Bila tidak ada, T14 menaruh setiap digit skor di kotak selebar `1ch` tetap.
- Huruf kapital semua tidak dipakai untuk label. Kata penilaian ditulis dengan huruf besar di awal saja ("Sempurna"), supaya tidak berteriak dan tetap cepat dibaca.
- Format angka Indonesia: titik ribuan (`12.480`), koma desimal (`97,2%`). Pakai `Intl.NumberFormat('id-ID')`.

## Motif kristal heksagon dan sudut terpancung

Motif ini adalah satu-satunya bahasa bentuk Fantastic Beat. Bentuknya berasal dari kristal nada di jalur dan diulang di antarmuka supaya menu dan permainan terasa satu dunia.

| Elemen | Bentuk | Ukuran potongan |
| --- | --- | --- |
| Kristal nada | prisma heksagon datar, ujung runcing menghadap pemain | mengikuti lebar lajur |
| Gerbang | garis tipis per lajur dengan heksagon kosong di tengah, tempat simbol lajur | mengikuti lebar lajur |
| Tombol utama (Main, Lanjutkan) | heksagon memanjang: sisi kiri dan kanan runcing | 12px |
| Tombol biasa | persegi dengan sudut kiri atas dan kanan bawah terpancung | 8px |
| Kartu lagu, panel, menu jeda | persegi dengan sudut kanan atas dan kiri bawah terpancung | 14px |
| Kotak isian, chip tingkat, tab | persegi dengan satu sudut kanan bawah terpancung | 6px |
| Bola energi | lingkaran, satu-satunya bentuk bulat di HUD | 56px di HP |
| Pip stat gitar | heksagon kecil, 5 buah per stat | 12px |
| Daya Panggung | deret 10 sel heksagon: kolom bertumpuk tegak di potret, baris mendatar di lanskap | mengikuti tinggi jalur di potret, lebar panel di lanskap |

Aturan:

- Tidak ada `border-radius` di antarmuka. Lengkungan hanya ada di bola energi dan simbol lajur bulat. Sudut terpancung menggantikan sudut membulat. Satu pengecualian: sampul lagu Spotify memakai radius 4 px di HP dan 8 px di layar besar dan tidak dipotong dengan `clip-path`, sesuai pedoman merek Spotify ([docs/05-SUMBER-MUSIK-DAN-SPOTIFY.md](docs/05-SUMBER-MUSIK-DAN-SPOTIFY.md) bagian 2.20).
- Potongan dibuat dengan `clip-path: polygon(...)`. Karena `clip-path` ikut memotong `outline`, cincin fokus digambar elemen pembungkus dengan poligon yang sama, 3px lebih besar, berisi Toska. Cincin fokus tidak boleh hilang.
- Potongan diagonal dua arah (kiri atas dengan kanan bawah untuk tombol, kanan atas dengan kiri bawah untuk panel) membuat tombol dan panel bisa dibedakan dari bentuknya, bukan hanya dari warnanya.
- Retakan kilat hanya ada di logo dan di efek naik pengali. Tidak dipakai sebagai ikon, pemisah, atau latar.

## Ikon aplikasi dan logo

Konsep dipilih pemilik proyek: kristal nada heksagon dengan retakan kilat listrik di tengahnya, di atas langit kosmik biru tua.

- Kristal: heksagon ujung atas runcing, tiga bidang terang ke gelap memakai Toska (`#2EE6C5`), Toska yang digelapkan 25%, dan Langit (`#4DA8FF`). Bidang datar tanpa gradasi, supaya tetap tajam di ukuran 48px.
- Retakan: satu garis zig-zag tiga ruas dari atas ke bawah kristal. Inti `#EAF2FF`, tepi Emas `#FFC53D`. Tebal minimal 1/12 lebar kristal supaya tidak hilang di ukuran kecil.
- Langit: Malam Orbit `#070B1A` di tepi menuju biru tua `#13235C` di belakang kristal, ditambah 5 sampai 7 titik bintang. Gradasi ini satu-satunya gradasi di identitas, tujuannya memisahkan kristal dari latar. Langit biru tua `#13235C` hanya dipakai di ikon dan layar pembuka (splash).
- Tanpa teks di ikon. Nama "Fantastic Beat" muncul sebagai wordmark Chakra Petch 700 di layar judul, di bawah logo.
- Ikon adaptif Android memakai kristal di lapisan depan dan langit di lapisan belakang, dengan kristal di dalam zona aman tengah. Lapisan monokrom untuk ikon bertema Android disiapkan bila `@capacitor/assets` mendukungnya (belum terverifikasi).
- Berkas sumber ikon dan splash ada di `resources/` dan dibuat di T13.

## Skala spasi dan ukuran sentuh

Skala berbasis 4px:

| Token | Nilai | Dipakai untuk |
| --- | --- | --- |
| `--ruang-1` | 4px | jarak ikon dan label di dalam tombol |
| `--ruang-2` | 8px | jarak antarbaris di daftar padat, jarak minimum antartarget sentuh |
| `--ruang-3` | 12px | padding dalam chip dan tab |
| `--ruang-4` | 16px | tepi layar di HP, padding kartu |
| `--ruang-5` | 24px | jarak antarbagian di HP, padding panel |
| `--ruang-6` | 32px | tepi layar di desktop |
| `--ruang-7` | 48px | jarak antarbagian di desktop |
| `--ruang-8` | 64px | jarak logo ke tombol di layar judul |

Ukuran target sentuh:

- Minimum 48 x 48px untuk semua kontrol. Ini memenuhi 44 x 44pt dari Apple Human Interface Guidelines ([Apple, Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)) dan 48 x 48dp dari panduan aksesibilitas Android ([Google, Touch target size](https://support.google.com/accessibility/android/answer/7101858)). Satu ukuran untuk dua platform lebih mudah dijaga.
- Tombol jeda dan tombol skill saat bermain: 56 x 56px, karena ditekan dengan ibu jari yang sedang sibuk.
- Zona sentuh lajur. Layar iPhone 12 berukuran 2532 x 1170 piksel pada 460 ppi ([Apple, spesifikasi iPhone 12](https://support.apple.com/en-us/111876)), jadi lebar fisik layar potret sekitar 64,6 mm. Bila zona lajur membentang selebar layar di bawah garis gerbang, satu lajur selebar sekitar 16,2 mm (4 lajur) atau 12,9 mm (5 lajur). Keduanya di atas 9,6 mm, ukuran yang disarankan Parhi, Karlson, dan Bederson untuk ketukan beruntun dengan ibu jari ([Parhi dkk., 2006](https://doi.org/10.1145/1152215.1152260)). Karena itu zona sentuh lajur paling kiri dan paling kanan diperlebar sampai tepi layar, meskipun gambar jalurnya lebih sempit.
- Jarak minimum antartarget di menu: 8px.
- Semua tata letak menghormati `env(safe-area-inset-*)` untuk poni dan bilah gestur.

## Anggaran glow dan bayangan

Glow adalah sinyal "ini bisa kamu tekan sekarang" di dalam permainan. Karena itu glow dijatah ketat:

| Boleh bercahaya | Kapan |
| --- | --- |
| Kristal nada | selalu, sebagai warna emisif lajur |
| Gerbang | hanya saat lajurnya ditekan atau nada kena, 80 sampai 150 ms |
| Bola energi | hanya saat energi penuh (100) |

Semua yang lain matte: menu, kartu, tombol (termasuk tombol Main), panel HUD, ikon, cincin fokus. Cincin fokus berupa garis Toska padat 3px, bukan glow.

Bloom pascaproses hanya aktif di kualitas tinggi. Di kualitas rendah dan sedang, cahaya nada dibuat dengan material emisif dan satu sprite aditif per nada, supaya anggaran draw call di [docs/04-ARSITEKTUR.md](docs/04-ARSITEKTUR.md) bagian 9 tetap terjaga.

Bayangan hanya satu tingkat: dialog dan menu jeda yang muncul di atas permainan memakai `0 8px 24px rgba(0, 0, 0, 0.5)` ditambah tirai Malam Orbit 70%. Alasannya, hanya lapisan itu yang benar-benar berada di atas permainan yang sedang berhenti. Kartu dan panel lain datar.

## Gerak

| Gerak | Durasi dan kurva | Tujuan |
| --- | --- | --- |
| Transisi antarlayar menu | 180 ms (rentang 160 sampai 220 ms), `cubic-bezier(0.2, 0, 0, 1)`, geser 16px ditambah pudar | menunjukkan arah masuk dan kembali |
| Buka dan tutup dialog | 160 ms, pudar ditambah skala 0,98 ke 1 | menandai lapisan baru |
| Kata penilaian | muncul 0 ms, skala 1,08 ke 1 dalam 120 ms, hilang setelah 400 ms | terbaca sekilas tanpa menutupi nada berikutnya |
| Gerbang ditekan | menyala 80 ms | umpan balik tekanan, bahkan tanpa nada |
| Kristal kena | pecah menjadi maksimal 6 serpih heksagon, 200 ms | konfirmasi kena |
| Naik pengali | retakan kilat Emas melintasi kotak pengali, 300 ms | menandai tonggak combo |
| Denyut kamera | kamera maju sekitar 0,6% di setiap ketukan pertama birama, kembali dalam 180 ms | menandai ketukan pertama birama |
| Panggung latar menu | bintang dan planet bergerak sangat pelan | memberi kedalaman tanpa menarik perhatian |
| Hitung mundur lanjut | 3, 2, 1 masing-masing satu detik | memberi waktu menaruh jari |

Tidak ada animasi berulang tanpa akhir di antarmuka DOM. Panggung 3D di menu bergerak terus, tetapi itu latar, dan berhenti total saat kurangi gerakan aktif.

### Kurangi gerakan

Pengaturan Kurangi gerakan (`graphics.reducedMotion`) punya tiga nilai: Ikuti sistem (memakai `prefers-reduced-motion`), Ya, Tidak. Saat aktif:

- Denyut kamera mati.
- Kilat di Badai Listrik mati. Awan tetap ada, tanpa sambaran.
- Panggung latar menu diam (bintang statis, planet tidak berputar).
- Transisi layar menjadi pudar 120 ms tanpa geser.
- Kata penilaian dan naik pengali tampil tanpa skala dan tanpa retakan. Angka pengali tetap berubah dan berwarna Emas sesaat.
- Kristal kena memudar tanpa serpih.
- Gerak kristal di jalur tetap jalan, karena itu inti permainan. Pemain yang butuh gerak lebih lambat memakai Kecepatan nada yang lebih rendah.

Pedoman Xbox meminta pemain bisa menghentikan atau mengurangi gerak yang tidak dipicu input dan gerak kamera yang bisa memicu mabuk gerak ([Microsoft, XAG 117](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/117)). Daftar di atas mengikuti arah itu.

### Kilatan dan keamanan fotosensitif

WCAG 2.3.1 melarang konten yang berkedip lebih dari tiga kali dalam satu detik kecuali di bawah ambang luas dan luminans ([W3C, Understanding 2.3.1](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html)). Pedoman Xbox 118 menyebut kejang fotosensitif bisa dialami pemain yang belum pernah punya riwayat epilepsi, dan lebih memilih menghilangkan pemicunya daripada hanya memasang peringatan ([Microsoft, XAG 118](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/118)).

Aturan Fantastic Beat:

- Kilatan area besar adalah perubahan luminans 10% atau lebih yang menutupi lebih dari 10% layar. Contohnya sambaran kilat yang menerangi langit dan kilatan saat skill aktif.
- Pembatas kilatan di renderer menjamin jarak minimal 350 ms antarkilatan area besar, sehingga tidak pernah lebih dari 3 kilatan per detik, berapa pun BPM lagunya. Kilat yang mengikuti ketukan dilewati bila jaraknya belum cukup.
- Tidak ada kilatan merah jenuh berarea besar. Koral tidak dipakai untuk kilatan.
- Opsi Efek kilat (`graphics.flashes`) mematikan semua kilatan area besar. Kilat Badai Listrik berubah menjadi garis cahaya tipis yang tidak menerangi langit.
- Peringatan fotosensitif tampil sekali saat aplikasi pertama dibuka, dengan pilihan langsung untuk mematikan Efek kilat. Teksnya ada di [docs/03-LAYAR-DAN-ALUR.md](docs/03-LAYAR-DAN-ALUR.md).
- Pola garis atau kotak bergantian yang bergerak cepat tidak dipakai di latar.

## Ikon antarmuka

Ikon dibuat sendiri sebagai SVG sederhana, bukan diambil dari pustaka ikon bawaan. Alasannya, garis ikon harus mengikuti sudut 45 derajat yang sama dengan Chakra Petch dan motif terpancung. Pustaka ikon umum memakai sudut membulat yang langsung terlihat asing di sini.

Aturan gambar:

- Kanvas 24 x 24, garis 2px, sambungan `miter`, ujung `square`. Tidak ada lengkungan kecuali ikon yang memang bulat (simbol lajur bulat, rekam).
- Warna mengikuti `currentColor`. Ikon tidak pernah membawa warna sendiri.
- Ikon tidak pernah berdiri sendiri tanpa nama yang bisa diakses: tombol ikon saja diberi `aria-label`, dan ikonnya `aria-hidden="true"`.
- Hanya ikon yang dibutuhkan layar. Daftar awal:

| Ikon | Bentuk | Dipakai di |
| --- | --- | --- |
| jeda | dua batang tegak | HUD |
| lanjut | segitiga | menu jeda |
| ulang | panah melingkar bersudut | menu jeda, hasil |
| simpan | kotak dengan potongan sudut dan garis | menu jeda |
| muat | kotak dengan panah keluar | menu jeda, menu utama |
| pengaturan | mur heksagon dengan lubang | menu utama |
| kembali | chevron kiri | bilah atas semua layar |
| tambah | plus | tab Lokal |
| hapus | tempat sampah bersudut | daftar lagu lokal, slot simpanan |
| berkas musik | kertas terlipat dengan nada | tab Lokal |
| perangkat | layar HP dan pengeras suara | pilih perangkat Spotify |
| simbol lajur | segitiga, bulat, belah ketupat, kotak, plus | gerbang, kristal, pengaturan tombol |

Logo Spotify yang tampil di tab Spotify dan layar Tentang mengikuti panduan merek Spotify dan tidak digambar ulang. Rinciannya di [docs/05-SUMBER-MUSIK-DAN-SPOTIFY.md](docs/05-SUMBER-MUSIK-DAN-SPOTIFY.md).

Tidak ada ikon bintang, kilau, atau petir sebagai hiasan fitur. Petir hanya muncul sebagai retakan di logo dan efek pengali.

## Suara teks

Teks Fantastic Beat terdengar seperti teman yang mengajari main: singkat, konkret, ramah, memakai "kamu".

- Kalimat pendek. Satu instruksi per kalimat.
- Kata kerja di tombol: "Main", "Simpan ke slot 1", "Sambungkan Spotify", "Pilih berkas lagu". Bukan "OK" atau "Lanjut" bila ada kata yang lebih tepat.
- Tidak ada kata pemasaran: tanpa "seru banget", "terbaik", "revolusioner", "pengalaman imersif".
- Tidak ada angka atau klaim karangan. Angka di layar hanya angka nyata dari permainan, perangkat, atau dokumen.
- Tanda seru hanya pada kata semangat combo dari brief ("Lanjutkan!", "Mantap!", "Luar biasa!", "Fantastis!"). Teks lain tanpa tanda seru.
- Istilah dalam bahasa Indonesia, kecuali nama diri dan istilah yang sudah dipakai pemain: "combo" dan "Full Combo" dipertahankan sesuai brief.

### Aturan mikro-teks

| Jenis | Aturan | Contoh |
| --- | --- | --- |
| Galat | apa yang terjadi, lalu apa yang bisa kamu lakukan | "Berkas ini tidak bisa dibaca. Coba MP3, M4A, atau WAV." |
| Status kosong | kenapa kosong, lalu satu aksi | "Belum ada lagu lokal. Pilih berkas lagu dari perangkatmu." |
| Memuat | apa yang sedang dikerjakan | "Melacak ketukan" |
| Konfirmasi hapus | sebut benda yang dihapus dan akibatnya | "Hapus simpanan di slot 2? Simpanan ini tidak bisa dikembalikan." |
| Fitur belum ada | label "Segera hadir" di tempatnya, tanpa janji tanggal | "YouTube Music, segera hadir" |
| Angka | format Indonesia, satuan ditulis | "12.480", "97,2%", "+24 ms" |
| Waktu | menit dan detik | "1.52" untuk durasi lagu, "2 menit lalu" untuk simpanan |
| Judul layar | kata benda, huruf besar di awal saja | "Pustaka lagu", "Pengaturan" |

Semua teks pemain tinggal di `src/ui/teks.ts` ([docs/04-ARSITEKTUR.md](docs/04-ARSITEKTUR.md) bagian 13).

## Komposisi HUD

HUD adalah lapisan DOM di atas kanvas. Semua panel HUD memakai Lambung 92% dengan potongan sudut panel. Teks HUD tidak pernah menempel langsung di panggung.

### Potret (HP)

```text
+--------------------------------------------+
| [jeda]  12.480            97,2%  [=====--] |  bilah atas: skor, akurasi, progres lagu
| [sampul] {judul} . {artis}  [logo Spotify] |  strip atribusi, hanya untuk lagu Spotify
+-------+----------------------------+-------+
|  x3   |                            | Daya  |
| [===] |                            |  [#]  |  jalur kiri: pengali dan progres
|       |     jalur 3D menyempit     |  [#]  |  ke tingkat berikutnya
|  ( )  |        ke kejauhan         |  [#]  |
| bola  |                            |  [#]  |  jalur kanan: Daya Panggung
| energi|          Bagus             |  [ ]  |  10 sel heksagon
| skill |          Lambat            |  [ ]  |
+-------+----- garis gerbang --------+-------+
|                                            |
|  zona sentuh lajur, lebar penuh layar      |
|   1      |    2     |    3     |    4      |
+--------------------------------------------+
```

- Bilah atas setinggi 56px plus inset aman. Tombol jeda di kiri atas, 56 x 56px.
- Jalur kiri dan kanan masing-masing 56px, hanya di atas garis gerbang. Di bawah gerbang seluruh lebar adalah zona sentuh lajur.
- Kata penilaian muncul tepat di atas gerbang, di tengah jalur. Indikator Cepat atau Lambat di bawahnya dengan Teks Kedua.
- Kata semangat combo ("Mantap!") muncul di tempat yang sama, menggantikan kata penilaian selama 600 ms.
- Bola energi sekaligus tombol skill. Bola berisi Toska sesuai energi, menyala saat penuh, dan baru bisa ditekan saat penuh.
- Daya Panggung di jalur kanan adalah 10 sel heksagon bertumpuk tegak, tanpa angka.
- Atribusi Spotify: saat lagu Spotify diputar, strip setinggi 40px tampil tepat di bawah bilah atas. Isinya sampul 32px tanpa potong dengan sudut 4 px, judul lagu, artis, dan logo Spotify putih minimal 70 px lebar. Strip ini wajib menurut Kebijakan Developer Spotify bagian II ([docs/05-SUMBER-MUSIK-DAN-SPOTIFY.md](docs/05-SUMBER-MUSIK-DAN-SPOTIFY.md) bagian 2.20). Judul dan artis dipotong dengan elipsis bila tidak muat; sampul dan logo tidak pernah dipotong. Strip ini tautan ke `external_urls.spotify`, tetapi hanya bisa diketuk saat menu jeda terbuka, supaya ketukan saat bermain tidak membuka aplikasi lain. Lagu bawaan dan lokal tidak menampilkan strip ini.

### Lanskap dan desktop

```text
+------------+--------------------------------+------------+
| [jeda]     |                                |  Skor      |
|            |                                |  12.480    |
|  Pengali   |                                |            |
|    x3      |       jalur 3D di tengah       |  Akurasi   |
|  [=====-]  |                                |  97,2%     |
|  Combo 34  |                                |            |
|            |                                |  Sempurna  |
|  ( bola )  |                                |  Cepat     |
|  skill     |                                |            |
|            |                                |  Mantap!   |
|            |                                |  [sampul]  |
|            |                                |  {judul}   |
|            |                                |  {artis}   |
|            |                                |  [logo]    |
|  Daya      |                                |            |
|  [########]|                                |  [progres] |
+------------+-------- garis gerbang ---------+------------+
```

- Panel kiri: tombol jeda, pengali, combo, bola energi dan tombol skill, Daya Panggung (sel heksagon mendatar).
- Panel kanan: skor, akurasi, kata penilaian, Cepat atau Lambat, kata semangat, blok atribusi Spotify (hanya lagu Spotify), progres lagu.
- Blok atribusi Spotify berisi sampul 64px tanpa potong (sudut 4 px di HP, 8 px di layar besar), judul lagu, artis, dan logo Spotify putih minimal 70 px lebar. Aturan tautan sama dengan strip potret.
- Lebar panel `clamp(160px, 18vw, 260px)`. Di bawah lebar 720px dalam lanskap, panel menyempit menjadi hanya angka tanpa label teks. Blok atribusi Spotify tetap tampil; judul dan artis boleh terpotong elipsis, logo tetap minimal 70 px.
- Di desktop, sentuhan dan klik pada jalur tidak dipakai. Keyboard dan gamepad yang dipakai.

Daya Panggung di bawah 25 berubah menjadi Koral dan label "Daya rendah" muncul. Warna tidak pernah menjadi satu-satunya tanda.

## Orisinalitas

Mekanik genre jalur nada, combo, pengali, dan nada hold boleh dipakai. Yang tidak boleh ditiru dari Guitar Hero atau game lain: nama, logo, karakter, urutan warna fret, bentuk meteran, dan tampilan. Akibatnya untuk desain:

- Urutan warna lajur Fantastic Beat bergerak dingin ke hangat (Toska, Langit, Anggrek, Koral, Emas), bukan urutan warna fret game lain.
- Nada berbentuk kristal heksagon, bukan cakram atau permata bulat.
- Daya Panggung adalah deret sel heksagon, bukan jarum atau batang meteran. Energi Fantastis adalah bola, bukan batang meteran.
- Panggung adalah ruang angkasa elektrik, bukan konser dengan penonton manusia.
- Tidak ada kata, ikon, atau efek api yang meniru efek combo game lain.

## Alasan keputusan besar

| Keputusan | Alasan satu baris |
| --- | --- |
| Tema gelap tanpa mode terang | Latarnya ruang angkasa dan kristal nada harus kontras maksimal terhadap jalur. |
| Toska sebagai warna inti | Warna dingin yang terang terbaca jelas di atas Malam Orbit (12,35:1) dan tidak bersaing dengan Emas. |
| Emas hanya di Main, naik pengali, rekor baru | Emas hanya muncul di tiga momen itu, jadi pemain langsung mengenalinya. |
| Koral hanya untuk bahaya | Pemain harus langsung tahu bahwa Koral di HUD berarti ada yang salah. |
| Garis Tegas untuk batas kontrol | Garis dari brief hanya 1,50:1, di bawah 3:1 untuk komponen. |
| Panel HUD 92% opak | Pada 88% kata Meleset gagal 4,5:1 di atas panggung terang. |
| Urutan lajur dingin ke hangat dengan simbol | Simbol membuat lajur tetap terbedakan tanpa mengandalkan warna. |
| Chakra Petch untuk judul dan angka | Konstruksi garis lurus 45 derajatnya sama dengan motif kristal. |
| Plus Jakarta Sans untuk teks | Terbaca di layar kecil dan berasal dari identitas kota Jakarta. |
| Sudut terpancung, tanpa radius | Satu bahasa bentuk yang berasal dari kristal nada di jalur. |
| Skala spasi 4px | Kelipatan kecil cukup rapat untuk HP dan cukup lega untuk desktop. |
| Target sentuh 48px, zona lajur selebar layar | Memenuhi panduan Apple dan Android, dan lajur 5 tetap di atas 9,6 mm di iPhone 12. |
| Glow hanya di nada, gerbang, bola energi penuh | Glow berarti "tekan sekarang", jadi tidak boleh ada di tempat yang tidak bisa ditekan. |
| Satu tingkat bayangan untuk dialog | Hanya dialog yang benar-benar berada di atas permainan yang berhenti. |
| Kartu lagu sebagai baris daftar, bukan kisi kartu | Pemain memindai judul dan peringkat, bukan gambar. |
| Ikon SVG buatan sendiri | Ikon pustaka umum bersudut bulat dan tidak cocok dengan motif 45 derajat. |
| Transisi 160 sampai 220 ms | Cukup untuk menunjukkan arah tanpa menunda pemain yang ingin segera main. |
| Pembatas kilatan 350 ms | Menjamin maksimal 3 kilatan per detik di lagu 150 BPM sekalipun. |
| Retakan kilat hanya di logo dan naik pengali | Simbol identitas tetap istimewa bila jarang muncul. |
| Suara teks "kamu", tanpa tanda seru kecuali kata semangat | Pemainnya teman dekat, dan seruan hanya untuk momen yang memang layak. |
