import { defineConfig, type Plugin } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

// Hosting di subfolder memakai FB_BASE, contoh FB_BASE=/beat/ npm run build.
// Build untuk Capacitor dan server pengembangan memakai akar '/'.
const base = process.env.FB_BASE ?? '/';

// Content Security Policy hanya untuk build (dev server Vite butuh skrip HMR).
// Domain Spotify dibuka untuk Web Playback SDK, Web API, dan gambar sampul.
const CSP = [
  "default-src 'self'",
  "script-src 'self' https://sdk.scdn.co",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.scdn.co https://*.spotifycdn.com",
  "font-src 'self' data:",
  "media-src 'self' blob: https://*.scdn.co https://*.spotifycdn.com",
  "connect-src 'self' https://*.spotify.com wss://*.spotify.com https://*.scdn.co https://*.spotifycdn.com",
  'frame-src https://sdk.scdn.co https://*.spotify.com',
  "worker-src 'self' blob:",
].join('; ');

function contentSecurityPolicy(): Plugin {
  return {
    name: 'fantastic-beat-csp',
    apply: 'build',
    transformIndexHtml() {
      return [
        {
          tag: 'meta',
          attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP },
          injectTo: 'head-prepend',
        },
      ];
    },
  };
}

export default defineConfig({
  base,
  plugins: [
    preact(),
    contentSecurityPolicy(),
    VitePWA({
      registerType: 'autoUpdate',
      // Service worker didaftarkan manual oleh src/platform agar dilewati di aplikasi native.
      injectRegister: null,
      includeAssets: ['icons/*.png', 'icons/*.svg'],
      manifest: {
        name: 'Fantastic Beat',
        short_name: 'Fantastic Beat',
        description: 'Game ritme 3D: ketuk kristal nada tepat saat menyentuh gerbang.',
        lang: 'id',
        start_url: '.',
        scope: '.',
        display: 'fullscreen',
        orientation: 'landscape',
        background_color: '#070B1A',
        theme_color: '#070B1A',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
    }),
  ],
  worker: { format: 'es' },
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
  // Spotify menolak redirect ke "localhost", jadi server memakai 127.0.0.1.
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
});
