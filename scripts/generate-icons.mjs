// Merender ikon dan splash dari resources/crystal.svg dan resources/sky.svg.
// Jalankan: node scripts/generate-icons.mjs, lalu npx capacitor-assets generate --ios --android
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const resources = join(root, 'resources');
const publicIcons = join(root, 'public', 'icons');

// Kedua SVG sumber berukuran 1000 px, jadi density dihitung supaya sharp
// merasterkan langsung di ukuran tujuan, bukan memperbesar bitmap kecil.
const SOURCE_PX = 1000;

const crystalSvg = await readFile(join(resources, 'crystal.svg'));
const skySvg = await readFile(join(resources, 'sky.svg'));

function rasterize(svg, size) {
  return sharp(svg, { density: (72 * size) / SOURCE_PX })
    .resize(size, size)
    .png()
    .toBuffer();
}

/** Kristal di tengah kanvas. scale adalah lebar kotak kristal terhadap kanvas. */
async function composeIcon(size, scale, withSky) {
  const crystalSize = Math.round(size * scale);
  const offset = Math.round((size - crystalSize) / 2);
  const base = withSky
    ? sharp(await rasterize(skySvg, size))
    : sharp({
        create: {
          width: size,
          height: size,
          channels: 4,
          background: { r: 0, g: 0, b: 0, alpha: 0 },
        },
      });
  return base
    .composite([{ input: await rasterize(crystalSvg, crystalSize), left: offset, top: offset }])
    .png({ compressionLevel: 9 })
    .toBuffer();
}

// Skala kristal per jenis gambar:
// ikon biasa dan lapisan depan ikon adaptif 0,62 (@capacitor/assets memberi inset
// 16,7 persen sehingga gambar 1024 sudah dipetakan ke area tampak Android);
// zona aman maskable PWA berupa lingkaran berdiameter 80 persen kanvas, jadi
// kristal diperkecil ke 0,5; splash dipotong CENTER_CROP di HP potret, jadi
// kristal kecil di tengah.
const ICON_SCALE = 0.62;
const SAFE_ZONE_SCALE = 0.5;
const SPLASH_SCALE = 0.2;

const outputs = [
  ['resources/icon.png', 1024, ICON_SCALE, true],
  // Nama yang dibaca @capacitor/assets untuk ikon iOS dan ikon lama Android.
  ['resources/icon-only.png', 1024, ICON_SCALE, true],
  ['resources/icon-foreground.png', 1024, ICON_SCALE, false],
  ['resources/splash.png', 2732, SPLASH_SCALE, true],
  // Tidak ada mode terang di v0.1 (DESIGN.md), jadi splash terang dan gelap sama.
  ['resources/splash-dark.png', 2732, SPLASH_SCALE, true],
  ['public/icons/icon-192.png', 192, ICON_SCALE, true],
  ['public/icons/icon-512.png', 512, ICON_SCALE, true],
  ['public/icons/icon-maskable-512.png', 512, SAFE_ZONE_SCALE, true],
  ['public/icons/apple-touch-icon.png', 180, ICON_SCALE, true],
];

await mkdir(publicIcons, { recursive: true });

for (const [path, size, scale, withSky] of outputs) {
  await writeFile(join(root, path), await composeIcon(size, scale, withSky));
  console.log(`${path} ${size}x${size}`);
}

await writeFile(
  join(resources, 'icon-background.png'),
  await sharp(await rasterize(skySvg, 1024))
    .png({ compressionLevel: 9 })
    .toBuffer(),
);
console.log('resources/icon-background.png 1024x1024');

// Favicon memakai kristal saja, tanpa langit, supaya terbaca di tab terang dan gelap.
await writeFile(join(publicIcons, 'favicon.svg'), crystalSvg);
console.log('public/icons/favicon.svg');
