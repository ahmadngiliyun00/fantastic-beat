/**
 * Mendaftarkan service worker PWA. Hanya untuk web dan build produksi:
 * di aplikasi native berkas sudah dibundel, dan di server dev sw.js tidak ada.
 * Diimpor dinamis supaya modul virtual tidak ikut dimuat di native dan di tes.
 */
export async function registerServiceWorker(): Promise<void> {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  try {
    const { registerSW } = await import('virtual:pwa-register');
    registerSW({ immediate: true });
  } catch (err) {
    console.warn('Service worker tidak terdaftar', err);
  }
}
