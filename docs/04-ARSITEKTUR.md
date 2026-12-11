# Arsitektur teknis

Dokumen ini adalah kontrak teknis Fantastic Beat. Bentuk kodenya ada di `src/core/` (dibuat di T03) dan harus sama dengan Lampiran A. Perubahan kontrak dilakukan di dokumen ini dan di `src/core/` dalam commit yang sama.

## 1. Gambaran

Seluruh game berjalan di perangkat pemain. Tidak ada server di v0.1: web dihosting statis, aplikasi Android dan iOS membungkus build web yang sama dengan Capacitor.

```
┌──────────────────────── Antarmuka (Preact, DOM) ─────────────────────────┐
│ layar menu, pustaka, pengaturan, HUD, menu jeda, hasil, tutorial         │
└───────────────┬──────────────────────────────────────────────────────────┘
                │ signals (state aplikasi)
┌───────────────▼──────────── Pengendali permainan (src/app) ──────────────┐
│ GameController: menyatukan sesi, pemutar lagu, input, renderer, dan HUD  │
└──┬───────────┬────────────┬────────────┬────────────┬───────────────────┘
   │           │            │            │            │
 game/       audio/       input/      render/      storage/
 sesi,       pemutar,     keyboard,   Three.js,    IndexedDB,
 penilaian,  efek suara,  sentuh,     panggung,    localStorage
 skor, skill metronom     gamepad     nada, efek
   │           │
 chart/      songs/        analysis/ (Web Worker)   integrations/spotify/   platform/
 generator   lagu bawaan   analisis lagu lokal      PKCE, API, pemutar      web atau Capacitor
```

Aturan ketergantungan:

- `src/core/` tidak bergantung pada modul lain. Semua modul boleh memakai `src/core/`.
- `game/`, `chart/`, dan fungsi DSP di `analysis/` murni: tanpa DOM, tanpa Three.js, tanpa Web Audio. Semuanya diuji di Node.
- Modul saling memakai hanya lewat antarmuka di `src/core/services.ts`. Instance dibuat di `src/app/services.ts` (injeksi dependensi), sehingga tiap modul bisa dikembangkan dan diuji terpisah.
- UI tidak memanggil Three.js atau Web Audio langsung; UI memakai `Services`.

## 2. Teknologi

| Bagian | Pilihan | Versi | Alasan |
| --- | --- | --- | --- |
| Build | Vite | 8.4 | build cepat, dukungan Web Worker dan PWA |
| Bahasa | TypeScript strict | 6.0 | Capacitor CLI 9.1.1 terbukti membaca `capacitor.config.ts` dengan TypeScript 6.0.3 (uji langsung 9 Desember 2026, [RISET.md](RISET.md) bagian Platform, instalasi, dan rilis) |
| 3D | Three.js, WebGLRenderer | 0.187 | WebGL2 tersedia di Safari iOS, WKWebView, Chrome Android, dan Android WebView |
| UI | Preact dan @preact/signals | 10.29 dan 2.11 | ringan, API mirip React; ukuran bundel nyata diukur di T03 terhadap anggaran bagian 9; Preact 11 baru rilis September 2026 sehingga ditunda |
| Penyimpanan | idb (IndexedDB) | 8.0 | menyimpan audio lagu lokal, rekor, dan simpanan |
| Uji | Vitest, happy-dom, fake-indexeddb | 5.1 | uji logika di Node |
| Native | Capacitor | 9.1 | satu basis kode web untuk Android dan iOS |
| Web offline | vite-plugin-pwa | 2.0 | pasang ke layar utama dan main tanpa jaringan (lagu bawaan dan lokal) |
| Font | Chakra Petch, Plus Jakarta Sans (Fontsource) | 5.3 | OFL, dibundel lokal; alasan desain di DESIGN.md |

Versi Node pengembangan: 24. JDK untuk Android: 21. Xcode: 27.

## 3. Struktur folder

```
src/
  main.tsx                 titik masuk: buat Services, pasang UI
  core/                    kontrak dan utilitas bersama (T03)
    types.ts  settings.ts  services.ts  render.ts  errors.ts
    rng.ts  hash.ts  palette.ts  time.ts
  game/                    logika permainan murni (T04, T09)
    session.ts  judge.ts  scoring.ts  checkpoint.ts  loadout.ts
  chart/                   generator chart murni (T05)
  analysis/                analisis audio lagu lokal (T07)
    dsp/  worker.ts  index.ts
  audio/                   Web Audio: pemutar, efek suara, metronom (T06)
    synth/                 instrumen dan render lagu bawaan
  songs/                   komposisi lima lagu bawaan (T06)
  render/                  Three.js (T08), characters.ts dan guitars.ts (T09)
  input/                   keyboard, sentuh, gamepad (T10)
  storage/                 IndexedDB dan localStorage (T11)
  integrations/spotify/    PKCE, API, pemutar SDK dan Connect (T12)
  platform/                web atau Capacitor (T13)
  app/                     services.ts, state.ts, GameController.ts, tutorial (T14, T15)
  ui/                      komponen Preact, layar, HUD, gaya, teks.ts (T14, T15)
android/  ios/             proyek native Capacitor (T13)
resources/                 sumber ikon dan splash (T13)
scripts/                   build APK, build iOS, buat ikon (T13, T18)
e2e/                       uji Playwright (T16)
docs/                      dokumen proyek
```

## 4. Model waktu

Ketepatan game ritme bergantung pada satu hal: menilai tekanan pemain terhadap waktu audio yang benar-benar terdengar, bukan terhadap frame.

Istilah:

- Waktu-lagu (detik): posisi di dalam lagu. 0 adalah awal audio.
- perfMs: timestamp dalam domain `performance.now()`. `Event.timeStamp` di Chrome dan Safari modern memakai domain ini.
- Offset audio (`settings.audio.audioOffsetMs`): koreksi pribadi hasil kalibrasi, misalnya karena headset Bluetooth.
- Offset visual (`settings.audio.visualOffsetMs`): menggeser posisi gambar nada terhadap gerbang tanpa mengubah penilaian.

### Pemutar buffer (lagu bawaan dan lokal)

```
mulai:   ctxMulai = ctx.currentTime + 0,12      (margin penjadwalan)
         fromSec >= 0  → source.start(ctxMulai, fromSec)
         fromSec <  0  → source.start(ctxMulai - fromSec, 0)   (lead-in hening)
waktuLagu(ctxT) = fromSec + (ctxT - ctxMulai) * rate
ctxTerdengar(perfMs) = contextTime + (perfMs - performanceTime) / 1000
                       dengan {contextTime, performanceTime} dari ctx.getOutputTimestamp()
now()              = waktuLagu(ctxTerdengar(performance.now())) - offsetAudio
toSongTime(perfMs) = waktuLagu(ctxTerdengar(perfMs)) - offsetAudio
```

Bila `getOutputTimestamp()` tidak tersedia, pakai `ctx.currentTime - outputLatency` (fallback `baseLatency`) yang dipasangkan dengan `performance.now()` pada saat yang sama.

### Pemutar Spotify (SDK dan Connect)

Audio Spotify tidak bisa dibaca, jadi jam diperkirakan dari state pemutar:

```
tiap polling: kirim di s, terima di r, posisi p (ms)
  sampel: tengah = (s + r) / 2, selisih = p/1000 - tengah/1000
  buang sampel bila r - s > 600 ms atau melompat lebih dari 500 ms (seek atau jeda)
jangkar = median 7 selisih terakhir
toSongTime(perfMs) = perfMs/1000 + jangkar - offsetAudio - nudge/1000
```

Polling 250 ms selama 3 detik pertama, lalu tiap 2 detik. Rincian dan keterbatasan ada di [05-SUMBER-MUSIK-DAN-SPOTIFY.md](05-SUMBER-MUSIK-DAN-SPOTIFY.md).

### Sinkron adaptif (khusus Spotify, bisa dimatikan)

Setelah setiap penilaian selain meleset, `deltaMs` masuk jendela 16 nilai. Bila jendela berisi minimal 12 nilai dan rata-ratanya lebih dari 20 ms, pemutar di-`nudge` sebesar setengah rata-rata (dibatasi 40 ms per koreksi), lalu jendela dikosongkan.

### Lead-in

Nada pertama selalu minimal 3 detik setelah waktu putar dimulai. Pemutar buffer memulai dari waktu negatif bila perlu. Lagu Spotify tidak bisa dimulai dari waktu negatif, sehingga untuk setiap chart ber-`songId` `spotify:`, apa pun origin analisisnya, generator membuat nada pertama paling cepat di detik ke-3 dan detik awal dipakai untuk mengunci sinkron ([06-PIPELINE-BEATMAP.md](06-PIPELINE-BEATMAP.md) bagian 5.3 dan aturan V03).

Perender lagu bawaan (`src/audio/synth`) membuat setiap bunyi unik sekali di konteks kecil, mencampurnya ke bus di JavaScript, lalu satu OfflineAudioContext mengurus reverb, gema, kompresor, dan pembatas. Menjadwalkan satu rantai node per not membuat render 4 sampai 6 kali lebih lambat.

## 5. Loop frame

Renderer memiliki loop `requestAnimationFrame` tunggal. Saat bermain, GameController memasang `FrameProvider`:

1. `input.pollGamepads()`.
2. `t = player.now()`.
3. `session.update(t)`: nada terlewat, tick hold, skill berakhir, bagian lagu, akhir lagu.
4. Sinkron adaptif (Spotify).
5. Perbarui signal HUD, dibatasi 30 kali per detik. Event penilaian dikirim langsung.
6. Kembalikan `RenderFrame` dengan `songTime = t + offsetVisual`.

Tekanan tombol dan sentuhan tidak menunggu frame. Handler input langsung memanggil `session.press(lane, player.toSongTime(e.perfMs))`, sehingga penilaian tidak bergantung pada FPS.

## 6. Alur per sumber lagu

Bawaan: pilih lagu, `songs.prepare(id)` merender audio dan memberi `SongAnalysis`, `charts.generate`, `audio.createBufferPlayer`, main.

Lokal: `platform.pickAudioFile`, `audio.decode`, `analysis.analyze` di worker, `storage.addLocalSong` dan `storage.putAnalysis`, `charts.generate`, pemutar buffer, main. Main berikutnya memakai analisis tersimpan.

Spotify: login PKCE, pilih lagu, cek `storage.getSpotifyPrep(trackId)`. Bila belum ada, layar persiapan ketukan menghasilkan BPM dan ketukan pertama (`charts.estimateTempoFromTaps`), lalu `charts.analysisFromGrid`. Pilih pemutar (browser atau Connect), `spotify.createPlayer`, main dengan toleransi Santai dan efek suara mati.

## 7. Penyimpanan

IndexedDB `fantastic-beat`, versi skema 1:

| Store | Kunci | Isi |
| --- | --- | --- |
| `localSongs` | `id` | `LocalSongRecord` |
| `localSongAudio` | `id` | `{ id, blob }`, dipisah agar daftar lagu tidak memuat audio |
| `analyses` | `songId` | `{ songId, analysis, updatedAt }` |
| `scores` | `id` = `songId/difficulty/laneCount` | `ScoreRecord`, indeks `songId` |
| `saves` | `slot` | `SavedGame` |
| `spotifyPrep` | `trackId` | `SpotifyPrep` |
| `profile` | `key` = `utama` | `Profile` |

localStorage: `fb.settings.v1` (pengaturan), `fb.spotify.token.v1` (token), `fb.spotify.pkce.v1` (verifier dan state selama login, dihapus setelah dipakai), `fb.peringatan.v1` (penanda peringatan fotosensitif sudah dibaca).

## 8. Web dan native

| Fitur | Web | Android | iOS |
| --- | --- | --- | --- |
| Pemutar Spotify | Web Playback SDK di desktop, Connect di HP | Connect | Connect |
| Login Spotify | redirect halaman | Custom Tabs dan deep link `fantasticbeat://spotify-callback` | `ASWebAuthenticationSession` (plugin `AuthSession`); tautan balik langsung kembali ke aplikasi |
| Layar tetap menyala | Screen Wake Lock API | plugin keep-awake | plugin keep-awake |
| Getar | `navigator.vibrate` bila ada | @capacitor/haptics | @capacitor/haptics |
| Sesi audio | `navigator.audioSession` bila ada | bawaan | `AVAudioSession` playback dengan `mixWithOthers` |
| Pilih berkas audio | `<input type="file">` | sama | sama |
| Tombol Kembali | Escape | tombol atau gestur sistem; di Menu utama aplikasi diminimalkan | tidak ada, memakai tombol di layar |

Orientasi: aplikasi native dikunci mendatar (`screenOrientation="sensorLandscape"` di AndroidManifest, hanya Landscape di Info.plist, `UIRequiresFullScreen`). Di browser HP, `src/ui/orientasi.ts` mencoba mengunci mendatar saat layar judul diketuk; itu hanya berhasil di Chrome Android dalam layar penuh, sedangkan Safari iPhone tidak mendukungnya. Ukuran HP mendatar utama untuk uji adalah 844 x 390 px.

## 9. Anggaran kinerja

| Ukuran | Target |
| --- | --- |
| FPS saat bermain di iPhone 12, kualitas sedang | 60 |
| Draw call per frame, kualitas sedang | di bawah 150 |
| Render satu lagu bawaan | di bawah 4 detik di iPhone 12, di bawah 3 detik di desktop (terukur 10 Desember 2026 di Mac M1 Pro: WebKit 1,0 sampai 1,8 detik, Chromium 2,0 sampai 4,2 detik) |
| Analisis lagu lokal 4 menit | di bawah 15 detik di iPhone 12, di bawah 10 detik di desktop |
| JS awal setelah gzip | di bawah 600 KB |

Semua angka di atas adalah target. Hasil ukur nyata dicatat di STATUS.md; angka yang belum diukur ditulis "belum diukur".

## 10. Keamanan

- Login Spotify memakai PKCE tanpa client secret. Parameter `state` diperiksa, verifier dihapus setelah dipakai.
- Token disimpan di localStorage. Risiko utamanya XSS, jadi web memakai Content Security Policy, tidak ada `innerHTML` dari data luar, dan skrip pihak ketiga hanya SDK Spotify yang dimuat saat dibutuhkan.
- Tidak ada rahasia di repo. Keystore Android disimpan di luar repo.

## 11. Pengujian

- Unit (Vitest): `game/`, `chart/`, `analysis/dsp/`, `storage/`, `integrations/spotify/`, `input/`, `core/`.
- End-to-end (Playwright, T16): alur judul sampai hasil di desktop dan emulasi iPhone 12.
- Perangkat: emulator Android Pixel_10_Pro (API 37), simulator iOS 26.5, dan iPhone 12 milik pemilik proyek.

## 12. Perintah npm (ditetapkan di T03)

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | server pengembangan di `http://127.0.0.1:5173` (Spotify menolak `localhost`) |
| `npm run build` | build web ke `dist/` dengan base `/`, untuk Capacitor |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest sekali jalan |
| `npm run format` | Prettier |
| `npm run cap:sync` | build lalu `cap sync` |
| `npm run android:apk` | build APK (`scripts/build-android.sh`) |
| `npm run ios:sim` | build dan jalankan di simulator iOS |
| `npm run ios:open` | buka proyek di Xcode |

## 13. Konvensi kode

- Nama variabel, fungsi, dan tipe dalam bahasa Inggris. Nilai domain (tingkat kesulitan, jenis penilaian, nama layar) dalam bahasa Indonesia sesuai kontrak.
- Semua teks yang tampil ke pemain ada di `src/ui/teks.ts` agar terjemahan nanti mudah.
- Komentar dalam bahasa Indonesia, hanya untuk menjelaskan alasan, tanpa em dash dan ampersand.
- Ekspor bernama, tanpa `export default`.
- Galat untuk pemain memakai `AppError` dengan pesan Indonesia.
- Format: Prettier (lebar 100, kutip tunggal, titik koma).

## Lampiran A: kontrak lengkap

Kode di bawah dipecah ke `src/core/types.ts`, `settings.ts`, `services.ts`, `render.ts`, dan `errors.ts` pada T03.

```ts
// Kontrak modul Fantastic Beat. Di T03 berkas ini dipecah menjadi:
//   src/core/types.ts      (tipe data)
//   src/core/settings.ts   (pengaturan, nilai default, migrasi)
//   src/core/services.ts   (antarmuka layanan)
//   src/core/render.ts     (kontrak model 3D karakter dan gitar)
//   src/core/errors.ts     (AppError)
// Satuan waktu: detik untuk waktu-lagu (0 = awal audio lagu), milidetik untuk
// timestamp input (domain performance.now(), sama dengan Event.timeStamp).

import type { Group } from 'three';

// ───────────────────────────── types.ts ─────────────────────────────

export type LaneCount = 4 | 5;
export const DIFFICULTIES = ['mudah', 'sedang', 'sulit', 'ahli'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];
export type Tolerance = 'ketat' | 'normal' | 'santai';
export type SongSource = 'bawaan' | 'lokal' | 'spotify';
export type ChartOrigin = 'komposisi' | 'analisis' | 'grid-ketuk' | 'impor';
export type StageId = 'orbit-neon' | 'planet-xylo' | 'badai-listrik';

/** Satu nada. Urut menurut t, lalu lane. */
export interface ChartNote {
  /** Unik dalam satu chart, sama dengan indeksnya di Chart.notes. */
  id: number;
  /** Waktu-lagu dalam detik saat nada tepat di gerbang. */
  t: number;
  /** 0 sampai laneCount - 1, kiri ke kanan (sebelum mode kidal dibalik di renderer dan input). */
  lane: number;
  /** Durasi hold dalam detik. 0 berarti nada tap. */
  dur: number;
}

export interface TempoPoint { t: number; bpm: number }
export interface Section { t: number; label: string }

export type EventLayer = 'kick' | 'snare' | 'hat' | 'bass' | 'lead' | 'chord' | 'onset';

/** Peristiwa musik dari komposisi atau analisis audio. Bahan mentah generator chart. */
export interface MusicEvent {
  t: number;
  /** Detik. 0 untuk bunyi perkusif. */
  dur: number;
  layer: EventLayer;
  /** Kekuatan relatif 0 sampai 1. */
  strength: number;
  /** Nomor nada MIDI bila diketahui (bass, lead, chord). */
  pitch?: number;
  /** Pita frekuensi dari analisis: 0 rendah, 1 rendah-tengah, 2 tengah, 3 tinggi. */
  band?: 0 | 1 | 2 | 3;
}

/** Ringkasan musikal satu lagu. Satu-satunya masukan generator chart. */
export interface SongAnalysis {
  version: 1;
  durationSec: number;
  /** Minimal satu titik. */
  tempo: TempoPoint[];
  beats: number[];
  downbeats: number[];
  beatsPerBar: number;
  sections: Section[];
  /** Urut menurut t. */
  events: MusicEvent[];
  /** Energi per ketukan 0 sampai 1, panjang sama dengan beats. */
  energy: number[];
  origin: ChartOrigin;
  /** Nama dan versi pembuat, contoh 'komposisi@1', 'analisis@1', 'grid-ketuk@1'. */
  generator: string;
}

export interface ChartMeta {
  /** 'bawaan:orbit-neon', 'lokal:<sha1>', atau 'spotify:<trackId>'. */
  songId: string;
  title: string;
  artist: string;
  durationSec: number;
  difficulty: Difficulty;
  laneCount: LaneCount;
  origin: ChartOrigin;
  seed: number;
}

export interface Chart {
  meta: ChartMeta;
  notes: ChartNote[];
  sections: Section[];
  beats: number[];
  downbeats: number[];
  energy: number[];
}

export type JudgementKind = 'sempurna' | 'bagus' | 'oke' | 'meleset';

export interface Judgement {
  kind: JudgementKind;
  noteId: number;
  lane: number;
  /** Waktu tekan dikurangi waktu nada, ms. Negatif berarti terlalu cepat. NaN untuk nada terlewat. */
  deltaMs: number;
  /** Waktu-lagu saat penilaian dibuat. */
  t: number;
}

export type CharacterId = 'nara' | 'bimo' | 'zuzu' | 'volta';
export type GuitarId = 'komet' | 'petir' | 'aurora' | 'kuasar';
export interface Loadout { characterId: CharacterId; guitarId: GuitarId }

export type ActiveSkillKind = 'gravitasi-nol' | 'perisai-kilat' | 'gema-ganda' | 'pemulihan';
export interface ActiveSkillSpec {
  kind: ActiveSkillKind;
  durationSec: number;
  /** Arti tergantung jenis: pengali jendela (1,4), jumlah perisai (6), pengali poin (2), tambahan Daya Panggung (40). */
  magnitude: number;
}

/** Pengubah aturan hasil gabungan karakter dan gitar. */
export interface SessionModifiers {
  windowBonusMs: number;
  scoreMultiplier: number;
  energyGainMultiplier: number;
  multiplierStep: number;
  holdScoreMultiplier: number;
  missLifeDrainMultiplier: number;
  skill: ActiveSkillSpec;
}

export interface SessionConfig {
  chart: Chart;
  tolerance: Tolerance;
  noFail: boolean;
  modifiers: SessionModifiers;
  /** Tutorial: nada meleset tidak mengurangi Daya Panggung dan tidak bisa gagal. */
  tutorial?: boolean;
}

export type NoteStatus = 'menunggu' | 'kena' | 'ditahan' | 'meleset' | 'selesai';

/** Keadaan sesi yang dibaca HUD dan renderer. Diperlakukan read-only di luar game/. */
export interface SessionState {
  score: number;
  combo: number;
  maxCombo: number;
  /** 1 sampai 4. */
  multiplier: number;
  /** 0 sampai 1 menuju tingkat pengali berikutnya. */
  multiplierProgress: number;
  /** 0 sampai 100. */
  energy: number;
  /** Daya Panggung 0 sampai 100. */
  life: number;
  counts: Record<JudgementKind, number>;
  /** 0 sampai 1. 1 bila belum ada nada yang dinilai. */
  accuracy: number;
  skillActive: ActiveSkillKind | null;
  skillActiveUntil: number | null;
  shieldCharges: number;
  failed: boolean;
  finished: boolean;
  judgedCount: number;
  totalNotes: number;
  lanesHeld: boolean[];
  /** Waktu-lagu terakhir yang diproses update(). */
  t: number;
}

export type SessionEvent =
  | { type: 'judgement'; judgement: Judgement }
  | { type: 'hold-tick'; noteId: number; lane: number; points: number }
  | { type: 'hold-end'; noteId: number; lane: number; complete: boolean }
  | { type: 'combo-milestone'; combo: number }
  | { type: 'combo-break'; previousCombo: number }
  | { type: 'multiplier'; value: number }
  | { type: 'energy-full' }
  | { type: 'skill-start'; kind: ActiveSkillKind; until: number }
  | { type: 'skill-end'; kind: ActiveSkillKind }
  | { type: 'shield-used'; remaining: number }
  | { type: 'section'; index: number; label: string; t: number }
  | { type: 'fail'; t: number }
  | { type: 'finish'; t: number };

export interface SessionSnapshot {
  version: 1;
  t: number;
  state: Omit<SessionState, 'lanesHeld'>;
  /** Status semua nada, indeks sama dengan Chart.notes. */
  noteStatuses: NoteStatus[];
  assisted: boolean;
}

export type Grade = 'S' | 'A' | 'B' | 'C' | 'D' | 'gagal';

export interface ScoreKey { songId: string; difficulty: Difficulty; laneCount: LaneCount }
export interface ScoreRecord extends ScoreKey {
  title: string;
  score: number;
  accuracy: number;
  maxCombo: number;
  grade: Grade;
  fullCombo: boolean;
  allPerfect: boolean;
  counts: Record<JudgementKind, number>;
  loadout: Loadout;
  assisted: boolean;
  playedAt: number;
}

export type SaveSlotId = 'otomatis' | 'slot-1' | 'slot-2' | 'slot-3';
export interface SavedGame {
  song: SongRef;
  title: string;
  difficulty: Difficulty;
  laneCount: LaneCount;
  loadout: Loadout;
  snapshot: SessionSnapshot;
  savedAt: number;
}

export interface LocalSongRecord {
  /** sha1 isi berkas, heksadesimal. */
  id: string;
  title: string;
  artist: string;
  durationSec: number;
  mime: string;
  size: number;
  addedAt: number;
}

export interface SpotifyTrack {
  id: string;
  uri: string;
  name: string;
  artists: string[];
  album: string;
  imageUrl: string | null;
  durationMs: number;
  isrc: string | null;
  isPlayable: boolean | null;
}
export interface SpotifyPlaylist { id: string; name: string; owner: string; imageUrl: string | null; trackCount: number }
export interface SpotifyDevice { id: string; name: string; type: string; isActive: boolean; isRestricted: boolean }
export interface SpotifyUser { id: string; displayName: string; product?: string; imageUrl: string | null }
export interface Page<T> { items: T[]; total: number; offset: number; limit: number; hasNext: boolean }

export interface SpotifyPrep {
  trackId: string;
  bpm: number;
  firstBeatSec: number;
  beatsPerBar: number;
  source: 'ketuk' | 'manual' | 'pasangan-lokal' | 'impor' | 'layanan-tempo';
  /** Ada bila chart berasal dari berkas lokal yang dipasangkan atau paket impor. */
  analysis?: SongAnalysis;
  updatedAt: number;
}

export type SongRef =
  | { source: 'bawaan'; id: string }
  | { source: 'lokal'; id: string }
  | { source: 'spotify'; track: SpotifyTrack };

export interface Profile {
  name: string;
  createdAt: number;
  loadout: Loadout;
  tutorialDone: boolean;
  photosensitivityAcknowledged: boolean;
}

export interface BuiltinSongInfo {
  id: string;
  title: string;
  artist: string;
  bpm: number;
  durationSec: number;
  stage: StageId;
  /** Angka kesulitan 1 sampai 10 untuk tampilan. */
  levels: Record<Difficulty, number>;
  tutorial: boolean;
}

export interface CharacterInfo {
  id: CharacterId;
  name: string;
  origin: string;
  bio: string;
  passive: { name: string; desc: string };
  active: { name: string; desc: string } & ActiveSkillSpec;
  colors: { primary: string; secondary: string };
}

export interface GuitarInfo {
  id: GuitarId;
  name: string;
  desc: string;
  stats: { daya: number; presisi: number; arus: number };
  colors: { body: string; accent: string };
}

export interface TapTempoResult {
  bpm: number;
  firstBeatSec: number;
  /** Simpangan baku sisa ketukan, ms. Di bawah 30 dianggap stabil. */
  stabilityMs: number;
  count: number;
}

export type InputSource = 'keyboard' | 'sentuh' | 'gamepad';
export type InputAction = 'jeda' | 'skill' | 'kembali' | 'pilih' | 'atas' | 'bawah' | 'kiri' | 'kanan';
export type InputEvent =
  | { type: 'lane-down'; lane: number; perfMs: number; source: InputSource }
  | { type: 'lane-up'; lane: number; perfMs: number; source: InputSource }
  | { type: 'action'; action: InputAction; perfMs: number; source: InputSource };

export interface LaneBounds { left: number; right: number }

export type QualityLevel = 'rendah' | 'sedang' | 'tinggi';
export type SfxName = 'ketuk' | 'meleset' | 'skill' | 'pilih' | 'kembali' | 'hitung' | 'tonggak' | 'metronom';
export type AnalysisStage = 'menyiapkan' | 'spektrum' | 'onset' | 'tempo' | 'ketukan' | 'bass' | 'bagian' | 'selesai';

// ───────────────────────────── settings.ts ─────────────────────────────

export interface Bindings {
  /** KeyboardEvent.code per lajur. */
  lanes4: string[];
  lanes5: string[];
  skill: string[];
  jeda: string[];
  /** Indeks tombol Gamepad API (pemetaan standar) per lajur. */
  gamepadLanes4: number[];
  gamepadLanes5: number[];
  gamepadSkill: number;
  gamepadJeda: number;
}

export interface Settings {
  version: 1;
  gameplay: {
    /** 1 sampai 4, default 2. */
    noteSpeed: number;
    tolerance: Tolerance;
    noFail: boolean;
    laneCount: LaneCount;
    difficulty: Difficulty;
    showEarlyLate: boolean;
    haptics: boolean;
    autoPause: boolean;
    hitSounds: boolean;
  };
  controls: Bindings & { leftHanded: boolean; touchZone: 'bawah' | 'penuh' };
  audio: {
    /** 0 sampai 1. */
    music: number;
    sfx: number;
    /** Positif berarti audio terdengar lebih lambat dari yang dihitung. */
    audioOffsetMs: number;
    visualOffsetMs: number;
  };
  graphics: {
    quality: QualityLevel | 'otomatis';
    fpsCap: 30 | 60 | 0;
    flashes: boolean;
    reducedMotion: 'sistem' | 'ya' | 'tidak';
    showFps: boolean;
  };
  display: { colorblindGlyphs: boolean; hudScale: number };
  spotify: {
    clientIdOverride: string;
    preferredPlayer: 'otomatis' | 'browser' | 'connect';
    adaptiveSync: boolean;
  };
}

export const DEFAULT_SETTINGS: Settings = {
  version: 1,
  gameplay: {
    noteSpeed: 2,
    tolerance: 'normal',
    noFail: false,
    laneCount: 4,
    difficulty: 'mudah',
    showEarlyLate: true,
    haptics: true,
    autoPause: true,
    hitSounds: false,
  },
  controls: {
    lanes4: ['KeyD', 'KeyF', 'KeyJ', 'KeyK'],
    lanes5: ['KeyD', 'KeyF', 'Space', 'KeyJ', 'KeyK'],
    skill: ['Enter', 'ShiftRight'],
    jeda: ['Escape', 'KeyP'],
    gamepadLanes4: [6, 4, 5, 7],
    gamepadLanes5: [6, 4, 0, 5, 7],
    gamepadSkill: 3,
    gamepadJeda: 9,
    leftHanded: false,
    touchZone: 'bawah',
  },
  audio: { music: 0.9, sfx: 0.6, audioOffsetMs: 0, visualOffsetMs: 0 },
  graphics: { quality: 'otomatis', fpsCap: 60, flashes: true, reducedMotion: 'sistem', showFps: false },
  display: { colorblindGlyphs: false, hudScale: 1 },
  spotify: { clientIdOverride: '', preferredPlayer: 'otomatis', adaptiveSync: true },
};

/** Menerima data mentah dari localStorage atau impor; mengembalikan Settings valid lengkap. */
export declare function migrateSettings(raw: unknown): Settings;

// ───────────────────────────── services.ts ─────────────────────────────

/** Sumber waktu-lagu. Diimplementasikan oleh pemutar buffer (bawaan dan lokal) dan pemutar Spotify. */
export interface SongPlayer {
  readonly kind: 'buffer' | 'spotify-sdk' | 'spotify-connect';
  readonly syncQuality: 'tepat' | 'perkiraan';
  readonly durationSec: number;
  readonly playing: boolean;
  /** Waktu-lagu sekarang, sudah dikoreksi latensi keluaran dan offset audio pemain. */
  now(): number;
  /** Mengubah timestamp input (ms, domain performance.now()) menjadi waktu-lagu. */
  toSongTime(perfMs: number): number;
  /** Putar dari waktu-lagu tertentu. Nilai negatif berarti jeda hening sebelum lagu (lead-in). */
  play(fromSec: number): Promise<void>;
  pause(): Promise<void>;
  stop(): Promise<void>;
  /** Kecepatan putar untuk latihan (0,75 atau 1). Hanya pemutar buffer. */
  setRate(rate: number): void;
  /** Koreksi halus jam dalam ms (sinkron adaptif). Positif memundurkan waktu-lagu. */
  nudge(ms: number): void;
  onEnded(cb: () => void): () => void;
  dispose(): void;
}

export interface Metronome {
  /** Mulai klik metronom. Waktu klik dibaca lewat clickTimesPerfMs(). */
  start(bpm: number): void;
  stop(): void;
  /** Waktu klik yang sudah terdengar, ms domain performance.now(), sudah termasuk latensi keluaran. */
  clickTimesPerfMs(): number[];
}

export interface AudioService {
  readonly context: AudioContext | null;
  /** Panggil dari gesture pengguna pertama. Aman dipanggil berulang. */
  unlock(): Promise<void>;
  setVolumes(v: { music: number; sfx: number }): void;
  /** 'campur' dipakai saat Spotify Connect agar audio game tidak memotong audio Spotify. */
  setSessionMode(mode: 'mandiri' | 'campur'): void;
  decode(data: ArrayBuffer): Promise<AudioBuffer>;
  createBufferPlayer(buffer: AudioBuffer, opts: { audioOffsetMs: number }): SongPlayer;
  playSfx(name: SfxName, opts?: { lane?: number; volume?: number }): void;
  createMetronome(): Metronome;
  /** Latensi keluaran perkiraan dalam detik. */
  outputLatencySec(): number;
}

export interface BuiltinSongService {
  list(): BuiltinSongInfo[];
  /** Merender audio lagu dan mengembalikan analisis dari komposisinya. */
  prepare(id: string, onProgress?: (p: number) => void): Promise<{ buffer: AudioBuffer; analysis: SongAnalysis }>;
}

export interface ChartService {
  /** Deterministik: masukan dan seed sama menghasilkan chart yang sama. */
  generate(analysis: SongAnalysis, meta: Omit<ChartMeta, 'origin' | 'seed'> & { seed?: number }): Chart;
  /** Daftar pelanggaran aturan main. Kosong berarti valid. */
  validate(chart: Chart): string[];
  estimateTempoFromTaps(tapTimesSec: number[]): TapTempoResult;
  /** Membuat analisis grid ketukan untuk lagu Spotify. */
  analysisFromGrid(input: { durationSec: number; bpm: number; firstBeatSec: number; beatsPerBar: number; seed: number }): SongAnalysis;
  exportPack(pack: ChartPack): string;
  importPack(json: string): ChartPack;
}

export interface ChartPack {
  format: 'fantastic-beat-pack';
  version: 1;
  songId: string;
  title: string;
  artist: string;
  analysis: SongAnalysis;
}

export interface AnalysisService {
  /** Menganalisis audio lagu lokal di Web Worker. */
  analyze(buffer: AudioBuffer, onProgress?: (stage: AnalysisStage, p: number) => void): Promise<SongAnalysis>;
}

export interface GameSession {
  readonly config: SessionConfig;
  readonly state: SessionState;
  press(lane: number, t: number): Judgement | null;
  release(lane: number, t: number): void;
  /** true bila skill aktif berhasil dipakai (energi penuh). */
  activateSkill(t: number): boolean;
  /** Dipanggil tiap frame: menandai nada terlewat, tick hold, berakhirnya skill, akhir lagu. */
  update(t: number): void;
  noteStatus(index: number): NoteStatus;
  /** Indeks nada pertama dan terakhir (inklusif) yang waktunya di rentang [fromT, toT]. [0, -1] bila kosong. */
  visibleRange(fromT: number, toT: number): [number, number];
  on(listener: (e: SessionEvent) => void): () => void;
  snapshot(t: number): SessionSnapshot;
  /** Memulihkan snapshot dan menandai sesi sebagai dibantu. */
  restore(s: SessionSnapshot): void;
  grade(): Grade;
}

export interface LoadoutService {
  characters(): CharacterInfo[];
  guitars(): GuitarInfo[];
  modifiers(loadout: Loadout): SessionModifiers;
}

export interface RenderOptions {
  quality: QualityLevel | 'otomatis';
  reducedMotion: boolean;
  flashes: boolean;
  colorblindGlyphs: boolean;
  leftHanded: boolean;
  showFps: boolean;
  fpsCap: 30 | 60 | 0;
}

export interface RenderFrame {
  /** Waktu-lagu untuk menggambar, sudah ditambah offset visual. */
  songTime: number;
  session: SessionState;
  noteStatus: (index: number) => NoteStatus;
  /** 0 sampai 1 posisi di dalam ketukan sekarang. */
  beatPhase: number;
  barPhase: number;
  /** 0 sampai 1 energi musik pada ketukan sekarang. */
  musicEnergy: number;
}

export type SceneSpec =
  | { kind: 'menu'; stage: StageId; mood: 'judul' | 'menu' | 'hasil' }
  | { kind: 'loadout'; stage: StageId; loadout: Loadout }
  | { kind: 'permainan'; stage: StageId; chart: Chart; loadout: Loadout; noteSpeed: number };

export type FrameProvider = (nowPerfMs: number) => RenderFrame | null;

export interface GameRenderer {
  /** Membuat kanvas WebGL di dalam container dan memulai loop render. */
  mount(container: HTMLElement): void;
  setOptions(o: RenderOptions): void;
  setScene(spec: SceneSpec): void;
  /** Dipanggil tiap frame selama scene permainan. null kembali ke animasi menu. */
  setFrameProvider(p: FrameProvider | null): void;
  onSessionEvent(e: SessionEvent): void;
  setLanePressed(lane: number, pressed: boolean): void;
  /** Batas lajur pada garis gerbang, px relatif terhadap container. */
  laneScreenBounds(): LaneBounds[];
  /** Posisi vertikal garis gerbang, px relatif terhadap container. */
  gateScreenY(): number;
  resize(): void;
  stats(): { fps: number; drawCalls: number; quality: QualityLevel };
  dispose(): void;
}

export interface InputService {
  /** Elemen yang menerima sentuhan permainan (biasanya container kanvas). */
  attach(target: HTMLElement): void;
  detach(): void;
  setMode(mode: 'menu' | 'permainan'): void;
  setLaneCount(n: LaneCount): void;
  setBindings(b: Bindings & { leftHanded: boolean; touchZone: 'bawah' | 'penuh' }): void;
  setTouchLayout(getBounds: () => LaneBounds[], getGateY: () => number): void;
  on(listener: (e: InputEvent) => void): () => void;
  /** Menunggu satu tombol untuk pengaturan ulang. Escape membatalkan (mengembalikan null). */
  captureNextKey(): Promise<string | null>;
  /** Dipanggil tiap frame untuk membaca gamepad. */
  pollGamepads(): void;
}

export interface StorageService {
  init(): Promise<void>;
  addLocalSong(file: File, meta: { title: string; artist: string; durationSec: number }): Promise<LocalSongRecord>;
  listLocalSongs(): Promise<LocalSongRecord[]>;
  getLocalSongAudio(id: string): Promise<Blob | null>;
  deleteLocalSong(id: string): Promise<void>;
  getAnalysis(songId: string): Promise<SongAnalysis | null>;
  putAnalysis(songId: string, analysis: SongAnalysis): Promise<void>;
  getBest(key: ScoreKey): Promise<ScoreRecord | null>;
  putScore(record: ScoreRecord): Promise<{ isBest: boolean }>;
  listScores(songId: string): Promise<ScoreRecord[]>;
  saveGame(slot: SaveSlotId, data: SavedGame): Promise<void>;
  loadGame(slot: SaveSlotId): Promise<SavedGame | null>;
  listSaves(): Promise<Array<{ slot: SaveSlotId; data: SavedGame }>>;
  deleteSave(slot: SaveSlotId): Promise<void>;
  getSpotifyPrep(trackId: string): Promise<SpotifyPrep | null>;
  putSpotifyPrep(prep: SpotifyPrep): Promise<void>;
  /** Sinkron dari localStorage. */
  loadSettings(): Settings;
  saveSettings(settings: Settings): void;
  loadProfile(): Promise<Profile | null>;
  saveProfile(profile: Profile): Promise<void>;
  /** Cadangan JSON tanpa audio. */
  exportAll(): Promise<string>;
  importAll(json: string): Promise<void>;
  clearAll(): Promise<void>;
}

export interface PlatformService {
  readonly native: boolean;
  readonly os: 'ios' | 'android' | 'web';
  readonly mobile: boolean;
  openExternal(url: string): Promise<void>;
  /**
   * Membuka sesi login OAuth. Tautan balik (skema fantasticbeat) dikirim lewat onDeepLink. Di iOS
   * memakai ASWebAuthenticationSession; bila tidak ada, pakai openExternal.
   */
  openAuth?(url: string): Promise<void>;
  onDeepLink(cb: (url: string) => void): () => void;
  haptic(kind: 'ringan' | 'sedang'): void;
  keepAwake(on: boolean): Promise<void>;
  onBackground(cb: () => void): () => void;
  onForeground(cb: () => void): () => void;
  /**
   * Tombol atau gestur Kembali Android. Penangan mengembalikan true bila sudah menangani;
   * bila false, aplikasi diminimalkan (bukan ditutup). Tidak ada di web dan iOS.
   */
  onBack?(cb: () => boolean): () => void;
  /** 'mandiri' untuk lagu bawaan dan lokal, 'campur' saat audio diputar aplikasi Spotify. */
  setAudioSessionMode(mode: 'mandiri' | 'campur'): void;
  hideSplash(): void;
  pickAudioFile(): Promise<File | null>;
  /** Mengunduh atau membagikan berkas teks (ekspor chart, cadangan). */
  shareText(filename: string, text: string): Promise<void>;
}

export interface SpotifyService {
  /** Ada Client ID dari build atau pengaturan. */
  readonly configured: boolean;
  readonly connected: boolean;
  user(): SpotifyUser | null;
  /** Memulai login PKCE: redirect di web, browser sistem di aplikasi native. */
  connect(): Promise<void>;
  /** Menyelesaikan login bila URL berisi kode otorisasi. true bila URL ditangani. */
  handleRedirect(url: string): Promise<boolean>;
  disconnect(): void;
  likedTracks(offset: number, limit: number): Promise<Page<SpotifyTrack>>;
  playlists(offset: number, limit: number): Promise<Page<SpotifyPlaylist>>;
  playlistTracks(playlistId: string, offset: number, limit: number): Promise<Page<SpotifyTrack>>;
  search(query: string, offset: number, limit: number): Promise<Page<SpotifyTrack>>;
  devices(): Promise<SpotifyDevice[]>;
  /** Web Playback SDK hanya untuk browser desktop yang mendukung. */
  canUseBrowserPlayer(): boolean;
  createPlayer(track: SpotifyTrack, opts: { mode: 'browser' | 'connect'; deviceId?: string; audioOffsetMs: number }): Promise<SongPlayer>;
  openSpotifyApp(): Promise<void>;
}

export interface SpotifyDeps {
  platform: PlatformService;
  getSettings: () => Settings;
  /** URL redirect untuk web; native memakai fantasticbeat://spotify-callback. */
  webRedirectUri: string;
}

export interface Services {
  platform: PlatformService;
  storage: StorageService;
  audio: AudioService;
  songs: BuiltinSongService;
  charts: ChartService;
  analysis: AnalysisService;
  loadouts: LoadoutService;
  input: InputService;
  renderer: GameRenderer;
  spotify: SpotifyService;
}

// Nama fungsi pabrik yang wajib diekspor tiap modul (dipakai src/app/services.ts):
//   src/platform/index.ts            createPlatformService(): PlatformService
//   src/storage/index.ts             createStorageService(): StorageService
//   src/audio/index.ts               createAudioService(platform: PlatformService): AudioService
//   src/songs/index.ts               createBuiltinSongService(audio: AudioService): BuiltinSongService
//   src/chart/index.ts               createChartService(): ChartService
//   src/analysis/index.ts            createAnalysisService(): AnalysisService
//   src/game/loadout.ts              createLoadoutService(): LoadoutService
//   src/game/session.ts              createGameSession(config: SessionConfig): GameSession
//   src/input/index.ts               createInputService(): InputService
//   src/render/index.ts              createGameRenderer(): GameRenderer
//   src/integrations/spotify/index.ts createSpotifyService(deps: SpotifyDeps): SpotifyService

// ───────────────────────────── render.ts ─────────────────────────────

/** Model 3D karakter. Dibuat oleh src/render/characters.ts (T09), dipakai renderer (T08). */
export interface CharacterModel {
  readonly group: Group;
  /** Memasang model gitar ke tangan karakter. */
  setGuitar(guitar: Group): void;
  /** dt detik; beatPhase 0 sampai 1; intensity 0 sampai 1 (energi musik dan combo). */
  update(dt: number, beatPhase: number, intensity: number): void;
  react(kind: 'kena' | 'meleset' | 'skill' | 'tonggak' | 'gagal'): void;
  dispose(): void;
}

//   src/render/characters.ts  createCharacterModel(id: CharacterId, quality: QualityLevel): CharacterModel
//   src/render/guitars.ts     createGuitarModel(id: GuitarId, quality: QualityLevel): Group

// ───────────────────────────── errors.ts ─────────────────────────────

export type ErrorCode =
  | 'spotify-belum-diatur'
  | 'spotify-login'
  | 'spotify-belum-terdaftar'
  | 'spotify-premium'
  | 'spotify-tanpa-perangkat'
  | 'spotify-batas-permintaan'
  | 'spotify-jaringan'
  | 'spotify-lagu-tidak-tersedia'
  | 'audio-terkunci'
  | 'audio-format'
  | 'analisis-gagal'
  | 'paket-rusak'
  | 'penyimpanan-penuh'
  | 'tidak-dikenal';

/** Galat dengan kode tetap dan pesan Indonesia yang siap ditampilkan ke pemain. */
export declare class AppError extends Error {
  readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string, options?: { cause?: unknown });
}
```
