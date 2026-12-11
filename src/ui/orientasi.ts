/**
 * Di browser HP, coba kunci layar ke mendatar. Hanya berhasil di Chrome Android dalam layar penuh;
 * Safari iPhone tidak mendukungnya, jadi di sana pemain memutar sendiri. Aplikasi native sudah
 * dikunci mendatar lewat AndroidManifest dan Info.plist. Harus dipanggil dari gesture pemain.
 */
export async function kunciMendatar(native: boolean): Promise<void> {
  if (native || typeof matchMedia !== 'function' || !matchMedia('(pointer: coarse)').matches)
    return;
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
    await (screen.orientation as ScreenOrientation & { lock(o: string): Promise<void> }).lock(
      'landscape',
    );
  } catch {
    // Tidak didukung atau ditolak browser: tidak apa-apa, permainan tetap jalan di potret.
  }
}
