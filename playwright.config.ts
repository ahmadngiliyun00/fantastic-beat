import { defineConfig, devices } from '@playwright/test';

const PORT = 5199;

export default defineConfig({
  testDir: 'e2e',
  timeout: 240_000,
  expect: { timeout: 60_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: `http://127.0.0.1:${PORT}`, screenshot: 'only-on-failure' },
  webServer: {
    command: `npx vite --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
  projects: [
    {
      name: 'desktop',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 720 },
        // GPU asli di Mac; tanpa ini WebGL memakai perangkat lunak dan sangat lambat.
        launchOptions: { args: ['--use-gl=angle', '--use-angle=metal', '--enable-gpu'] },
      },
    },
    // WebKit mendekati Safari dan WKWebView di iPhone.
    { name: 'iphone', use: { ...devices['iPhone 12'] } },
    // Aplikasi dikunci mendatar, jadi ini ukuran utama di HP.
    { name: 'iphone-mendatar', use: { ...devices['iPhone 12 landscape'] } },
  ],
});
