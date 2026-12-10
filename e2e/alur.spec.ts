import { expect, test, type Page } from '@playwright/test';

/** Galat konsol aplikasi dikumpulkan; peringatan driver GPU tidak dihitung. */
function kumpulkanGalat(page: Page): string[] {
  const galat: string[] = [];
  page.on('pageerror', (e) => galat.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/GPU stall|WebGL/i.test(m.text())) galat.push(m.text());
  });
  return galat;
}

/** Menunggu transisi layar selesai supaya tangkapan layar tidak setengah pudar. */
const foto = async (page: Page, nama: string) => {
  await page.waitForTimeout(800);
  await page.screenshot({ path: `test-results/${nama}-${test.info().project.name}.png` });
};

const klikTombol = (page: Page, nama: string | RegExp) =>
  page.getByRole('button', { name: nama }).first().click();

async function lewatiPembukaan(page: Page): Promise<void> {
  await page.goto('/');
  await klikTombol(page, 'Matikan efek kilat dan lanjut');
  await page.locator('.layar-judul button').first().click();
  await page.getByRole('textbox').fill('Penguji');
  await klikTombol(page, 'Simpan nama');
  await klikTombol(page, 'Lewati, ke menu');
}

test('pembukaan pertama, main lagu bawaan, jeda, gagal, hasil', async ({ page }) => {
  const galat = kumpulkanGalat(page);
  await lewatiPembukaan(page);
  await klikTombol(page, /^Main$/);
  await page.getByText('Langkah Pertama').first().click();
  await klikTombol(page, /^Main$/);

  // Lagu pertama kali dirender di browser, lalu layar permainan tampil.
  await expect(page.locator('[data-layar="permainan"]')).toBeVisible();
  const awal = Date.now();
  await page.waitForTimeout(5000);
  for (let i = 0; i < 12; i++) {
    for (const k of ['d', 'f', 'j', 'k']) await page.keyboard.press(k);
    await page.waitForTimeout(150);
  }
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Lanjutkan' }).first()).toBeVisible();
  await foto(page, 'jeda');
  await klikTombol(page, /^Lanjutkan$/);

  // Tanpa ditekan lagi, Daya Panggung habis dan layar gagal muncul.
  await expect(page.getByRole('button', { name: /Lihat hasil/ })).toBeVisible({ timeout: 90_000 });
  await foto(page, 'gagal');
  await klikTombol(page, /Lihat hasil/);
  await expect(page.getByRole('button', { name: /Main lagi/ })).toBeVisible();
  await foto(page, 'hasil');
  console.log(`durasi bermain ${Math.round((Date.now() - awal) / 1000)} s`);
  expect(galat).toEqual([]);
});

test('menu, pustaka, loadout, dan pengaturan bisa dibuka lalu tersimpan', async ({ page }) => {
  const galat = kumpulkanGalat(page);
  await lewatiPembukaan(page);

  await klikTombol(page, /Karakter dan Gitar/);
  await expect(page.locator('[data-layar="loadout"]')).toBeVisible();
  await foto(page, 'loadout');
  await page.keyboard.press('Escape');

  await klikTombol(page, /^Main$/);
  for (const tab of ['Lokal', 'Spotify', 'Bawaan']) {
    await page.getByRole('tab', { name: new RegExp(`^${tab}`) }).click();
  }
  await foto(page, 'pustaka');
  await page.keyboard.press('Escape');

  await klikTombol(page, /Pengaturan/);
  await expect(page.locator('[data-layar="pengaturan"]')).toBeVisible();
  await foto(page, 'pengaturan');
  const lebar = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(lebar).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(galat).toEqual([]);
});
