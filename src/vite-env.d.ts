/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Client ID aplikasi Spotify Developer. Kosong berarti diisi dari Pengaturan > Koneksi. */
  readonly VITE_SPOTIFY_CLIENT_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
