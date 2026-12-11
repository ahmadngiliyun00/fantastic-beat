import { expect, test } from '@playwright/test';

// Tinggi layar HP mendatar hanya sekitar 390 px. Kontrol penting harus tetap terjangkau lewat gulir.
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== 'iphone-mendatar', 'khusus HP mendatar');
});

async function masukPermainan(page: import('@playwright/test').Page) {
  await page.goto('/?mulai=bawaan:orbit-neon&tingkat=mudah&lajur=4');
  await page.getByRole('button', { name: 'Matikan efek kilat dan lanjut' }).click();
  await page.locator('.layar-judul button').first().click();
  await expect(page.locator('[data-layar="permainan"]')).toBeVisible();
  await page.waitForTimeout(3000);
}

test('menu Jeda: semua tombol bisa dicapai dan dijangkau jari', async ({ page }) => {
  await masukPermainan(page);
  await page.keyboard.press('Escape');
  for (const nama of [
    /^Lanjutkan$/,
    /Ulang dari/,
    /Simpan permainan/,
    /Muat permainan/,
    /Keluar ke pustaka/,
  ]) {
    const tombol = page.getByRole('button', { name: nama }).first();
    await tombol.scrollIntoViewIfNeeded();
    const kotak = await tombol.boundingBox();
    expect(kotak, String(nama)).not.toBeNull();
    expect(kotak!.y, String(nama)).toBeGreaterThanOrEqual(0);
    expect(kotak!.y + kotak!.height, String(nama)).toBeLessThanOrEqual(390);
  }
  await page.screenshot({ path: 'test-results/jeda-bawah-mendatar.png' });
});

test('Loadout: memilih karakter dan menyimpannya bisa dilakukan', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Matikan efek kilat dan lanjut' }).click();
  await page.locator('.layar-judul button').first().click();
  await page.getByRole('textbox').fill('Penguji');
  await page.getByRole('button', { name: 'Simpan nama' }).click();
  await page.getByRole('button', { name: 'Lewati, ke menu' }).click();
  await page.getByRole('button', { name: /Karakter dan Gitar/ }).click();
  await page.getByRole('radio', { name: 'Bimo' }).click();
  const pakai = page.getByRole('button', { name: /Pakai Bimo/ });
  await pakai.scrollIntoViewIfNeeded();
  const kotak = await pakai.boundingBox();
  expect(kotak!.y + kotak!.height).toBeLessThanOrEqual(390);
  await pakai.click();
  await expect(page.getByText('Sedang dipakai')).toBeVisible();
  await page.screenshot({ path: 'test-results/loadout-bawah-mendatar.png' });
});
