import { expect, test, type Page } from '@playwright/test';

/** Pemeriksaan Delivery Gate yang bisa diukur: target sentuh, nama kontrol, dan luapan. */
async function periksa(page: Page, layar: string): Promise<void> {
  await page.waitForTimeout(600);
  const temuan = await page.evaluate(() => {
    const hasil: string[] = [];
    const kontrol = document.querySelectorAll<HTMLElement>(
      'button, a[href], input, select, [role="tab"], [role="radio"], [role="switch"]',
    );
    for (const el of kontrol) {
      const kotak = el.getBoundingClientRect();
      const gaya = getComputedStyle(el);
      if (!kotak.width || gaya.visibility === 'hidden' || el.closest('.sr-saja, [inert]')) continue;
      const nama =
        el.getAttribute('aria-label') ??
        el.textContent?.trim() ??
        (el as HTMLInputElement).labels?.[0]?.textContent?.trim() ??
        '';
      if (!nama && el.tagName !== 'INPUT') hasil.push(`tanpa nama: ${el.outerHTML.slice(0, 80)}`);
      // Input kecil di dalam label dihitung sebesar labelnya.
      const target =
        el.tagName === 'INPUT' ? (el.closest('label')?.getBoundingClientRect() ?? kotak) : kotak;
      if (Math.min(target.width, target.height) < 43.5) {
        hasil.push(
          `kecil ${Math.round(target.width)}x${Math.round(target.height)}: ${nama.slice(0, 40)}`,
        );
      }
    }
    if (document.documentElement.scrollWidth > innerWidth) hasil.push('luapan horizontal');
    return hasil;
  });
  expect(temuan, layar).toEqual([]);
}

test('target sentuh dan nama kontrol di layar utama', async ({ page }) => {
  const klik = (nama: RegExp | string) => page.getByRole('button', { name: nama }).first().click();
  const kembali = async () => {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
  };
  await page.goto('/');
  await periksa(page, 'peringatan');
  await klik('Matikan efek kilat dan lanjut');
  await periksa(page, 'judul');
  await page.locator('.layar-judul button').first().click();
  await periksa(page, 'profil');
  await page.getByRole('textbox').fill('Penguji');
  await klik('Simpan nama');
  await klik('Lewati, ke menu');
  await periksa(page, 'menu utama');
  await klik(/^Main$/);
  await periksa(page, 'pustaka');
  await page.getByText('Orbit Neon').first().click();
  await periksa(page, 'detail lagu');
  await kembali();
  await kembali();
  await klik(/Karakter dan Gitar/);
  await periksa(page, 'loadout');
  await kembali();
  await klik(/Pengaturan/);
  await periksa(page, 'daftar pengaturan');
  for (const kategori of ['Permainan', 'Kontrol', 'Audio', 'Grafis', 'Tampilan', 'Akun', 'Data']) {
    await klik(new RegExp(`^${kategori}`));
    await periksa(page, `pengaturan ${kategori}`);
    // Di lanskap kategori ada di kolom kiri, jadi tidak perlu kembali ke daftar.
    const { width, height } = page.viewportSize()!;
    if (height > width) await kembali();
  }
});
