import type { CapacitorConfig } from '@capacitor/cli';

// Malam Orbit dari DESIGN.md: latar splash, status bar, dan WebView sama
// supaya tidak ada kilatan putih saat aplikasi dibuka.
const MALAM_ORBIT = '#070B1A';

const config: CapacitorConfig = {
  appId: 'id.my.ngiliyun.fantasticbeat',
  appName: 'Fantastic Beat',
  webDir: 'dist',
  backgroundColor: MALAM_ORBIT,
  ios: {
    // Area aman diatur sendiri oleh CSS lewat env(safe-area-inset-*).
    contentInset: 'never',
  },
  plugins: {
    SplashScreen: {
      // Antarmuka memanggil platform.hideSplash() begitu siap. Batas 3 detik
      // menjadi pengaman agar splash tidak tertahan bila antarmuka gagal dimuat.
      launchAutoHide: true,
      launchShowDuration: 3000,
      launchFadeOutDuration: 250,
      backgroundColor: MALAM_ORBIT,
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
    },
    StatusBar: {
      // DARK berarti teks terang, cocok untuk latar gelap.
      style: 'DARK',
      backgroundColor: MALAM_ORBIT,
      overlaysWebView: true,
    },
    SystemBars: {
      insetsHandling: 'css',
      initialViewportFitValueHint: 'cover',
      style: 'DARK',
    },
  },
};

export default config;
