# Fantastic Beat

Game ritme 3D. Kristal nada meluncur di jalur bercahaya menuju gerbang, dan kamu mengetuk lajurnya tepat saat kristal menyentuh gerbang. Dimainkan di browser, Android, dan iPhone.

Versi terbaru: [v0.1.0 "Pratinjau Pertama"](https://github.com/ahmadngiliyun00/fantastic-beat/releases/latest). Perubahannya dicatat di [CHANGELOG.md](CHANGELOG.md).

## Cara memasang

| Perangkat | Berkas dari halaman rilis | Langkah singkat |
| --- | --- | --- |
| Android 8.0 ke atas | `FantasticBeat-v0.1.0.apk` | Unduh di HP, buka, izinkan pemasangan dari sumber ini |
| iPhone (iOS 16 ke atas) | `FantasticBeat-v0.1.0-unsigned.ipa` | Pasang dengan Sideloadly atau AltStore; berlaku 7 hari bila memakai Apple ID gratis |
| iPhone lewat Mac | kode sumber ini | `npm ci`, `npm run cap:sync`, `npm run ios:open`, lalu Run di Xcode |
| Web | `FantasticBeat-v0.1.0-web.zip` | Ekstrak ke akar domain atau subdomain HTTPS |

Rincian ada di [docs/08-PANDUAN-INSTAL-DAN-RILIS.md](docs/08-PANDUAN-INSTAL-DAN-RILIS.md).

## Sumber lagu

- Lima lagu bawaan orisinal yang disintesis oleh kode game.
- Lagu lokal dari perangkat: nada dibuat otomatis dari analisis audio.
- Spotify (percobaan, untuk pemakaian pribadi): perlu aplikasi Spotify Developer milikmu sendiri dan akun Premium. Kebijakan developer Spotify melarang game, jadi Spotify bisa menonaktifkan aplikasi tersebut. Penjelasannya di [docs/05-SUMBER-MUSIK-DAN-SPOTIFY.md](docs/05-SUMBER-MUSIK-DAN-SPOTIFY.md).

## Mengembangkan

Butuh Node 24. Android memakai JDK 21, iOS memakai Xcode.

```bash
npm ci
npm run dev        # http://127.0.0.1:5173
npm test           # tes unit
npm run e2e        # tes ujung ke ujung (Playwright)
npm run android:apk
```

Dokumentasi lengkap ada di [docs/](docs/README.md), progres di [docs/STATUS.md](docs/STATUS.md).

## Lisensi

Kode berlisensi MIT, lihat [LICENSE](LICENSE). Logo pihak ketiga di `public/brand/` adalah merek dagang pemiliknya dan tidak termasuk lisensi MIT.
