// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { isAppError } from '../core/errors';
import { createNativePlatform, type NativeDeps } from './native';

function fakeDeps(overrides: Partial<NativeDeps> = {}) {
  let urlOpen: (url: string) => void = () => {};
  let stateChange: (active: boolean) => void = () => {};
  let backButton: () => void = () => {};
  const handle = { remove: async () => {} };
  const deps: NativeDeps = {
    platform: 'android',
    addAppUrlOpen: vi.fn(async (cb) => {
      urlOpen = cb;
      return handle;
    }),
    addAppStateChange: vi.fn(async (cb) => {
      stateChange = cb;
      return handle;
    }),
    addBackButton: vi.fn(async (cb: () => void) => {
      backButton = cb;
      return handle;
    }),
    minimizeApp: vi.fn(async () => {}),
    getLaunchUrl: vi.fn(async () => null),
    openBrowser: vi.fn(async () => {}),
    startAuthSession: vi.fn(async () => null as string | null),
    closeBrowser: vi.fn(async () => {}),
    canOpenUrl: vi.fn(async () => true),
    openUrl: vi.fn(async () => true),
    impact: vi.fn(async () => {}),
    keepAwake: vi.fn(async () => {}),
    hideSplash: vi.fn(async () => {}),
    writeCacheText: vi.fn(async (name: string) => `file:///cache/${name}`),
    shareFile: vi.fn(async () => {}),
    ...overrides,
  };
  return {
    deps,
    openUrl: (url: string) => urlOpen(url),
    setActive: (active: boolean) => stateChange(active),
    pressBack: () => backButton(),
  };
}

const flush = () => new Promise((r) => setTimeout(r, 0));

describe('platform native', () => {
  it('membaca os dari Capacitor dan selalu native serta mobile', () => {
    const p = createNativePlatform(fakeDeps({ platform: 'ios' }).deps);
    expect(p).toMatchObject({ native: true, os: 'ios', mobile: true });
  });

  it('membuka tautan web di browser plugin', async () => {
    const { deps } = fakeDeps();
    await createNativePlatform(deps).openExternal('https://accounts.spotify.com/authorize');
    expect(deps.openBrowser).toHaveBeenCalledWith('https://accounts.spotify.com/authorize');
    expect(deps.canOpenUrl).not.toHaveBeenCalled();
  });

  it('membuka skema aplikasi lain bila terpasang', async () => {
    const { deps } = fakeDeps();
    await createNativePlatform(deps).openExternal('spotify:track:abc');
    expect(deps.canOpenUrl).toHaveBeenCalledWith('spotify:track:abc');
    expect(deps.openUrl).toHaveBeenCalledWith('spotify:track:abc');
    expect(deps.openBrowser).not.toHaveBeenCalled();
  });

  it('menolak dengan AppError bila aplikasi tujuan tidak terpasang', async () => {
    const { deps } = fakeDeps({ canOpenUrl: vi.fn(async () => false) });
    const err = await createNativePlatform(deps)
      .openExternal('spotify:track:abc')
      .catch((e: unknown) => e);
    expect(isAppError(err)).toBe(true);
    expect(deps.openUrl).not.toHaveBeenCalled();
  });

  it('meneruskan deep link, menutup browser, dan membuang duplikat', async () => {
    const f = fakeDeps();
    const p = createNativePlatform(f.deps);
    await flush();
    const seen: string[] = [];
    const off = p.onDeepLink((u) => seen.push(u));
    f.openUrl('fantasticbeat://spotify-callback?code=1');
    f.openUrl('fantasticbeat://spotify-callback?code=1');
    expect(seen).toEqual(['fantasticbeat://spotify-callback?code=1']);
    expect(f.deps.closeBrowser).toHaveBeenCalledTimes(1);
    off();
    f.openUrl('fantasticbeat://spotify-callback?code=2');
    expect(seen).toHaveLength(1);
  });

  it('mengirim URL peluncuran ke pelanggan pertama sekali saja', async () => {
    const url = 'fantasticbeat://spotify-callback?code=dingin';
    const f = fakeDeps({ getLaunchUrl: vi.fn(async () => url) });
    const p = createNativePlatform(f.deps);
    const first: string[] = [];
    const second: string[] = [];
    p.onDeepLink((u) => first.push(u));
    await flush();
    p.onDeepLink((u) => second.push(u));
    // Event appUrlOpen dengan URL yang sama saat buka dingin tidak dikirim ulang.
    f.openUrl(url);
    await flush();
    expect(first).toEqual([url]);
    expect(second).toEqual([]);
  });

  it('memetakan appStateChange ke latar dan depan', async () => {
    const f = fakeDeps();
    const p = createNativePlatform(f.deps);
    await flush();
    const log: string[] = [];
    p.onBackground(() => log.push('latar'));
    const offFront = p.onForeground(() => log.push('depan'));
    f.setActive(false);
    f.setActive(true);
    offFront();
    f.setActive(true);
    expect(log).toEqual(['latar', 'depan']);
  });

  it('Kembali Android: penangan terakhir dulu, minimalkan bila tidak ditangani', async () => {
    const f = fakeDeps();
    const p = createNativePlatform(f.deps);
    await flush();
    const log: string[] = [];
    p.onBack?.(() => {
      log.push('dasar');
      return false;
    });
    const lepas = p.onBack?.(() => {
      log.push('dialog');
      return true;
    });
    f.pressBack();
    expect(log).toEqual(['dialog']);
    expect(f.deps.minimizeApp).not.toHaveBeenCalled();
    lepas?.();
    f.pressBack();
    expect(log).toEqual(['dialog', 'dasar']);
    expect(f.deps.minimizeApp).toHaveBeenCalledTimes(1);
  });

  it('iOS: login lewat sesi autentikasi, tautan balik masuk lewat onDeepLink', async () => {
    const url = 'fantasticbeat://spotify-callback?code=abc&state=xyz';
    const f = fakeDeps({
      platform: 'ios',
      startAuthSession: vi.fn(async () => url as string | null),
    });
    const p = createNativePlatform(f.deps);
    const seen: string[] = [];
    p.onDeepLink((u) => seen.push(u));
    await flush();
    await p.openAuth?.('https://accounts.spotify.com/authorize?x=1');
    expect(f.deps.startAuthSession).toHaveBeenCalledWith(
      'https://accounts.spotify.com/authorize?x=1',
      'fantasticbeat',
    );
    expect(f.deps.openBrowser).not.toHaveBeenCalled();
    expect(seen).toEqual([url]);
  });

  it('iOS: login dibatalkan pemain tidak mengirim tautan dan tidak galat', async () => {
    const f = fakeDeps({ platform: 'ios' });
    const p = createNativePlatform(f.deps);
    const seen: string[] = [];
    p.onDeepLink((u) => seen.push(u));
    await flush();
    await expect(p.openAuth?.('https://accounts.spotify.com/authorize')).resolves.toBeUndefined();
    expect(seen).toEqual([]);
  });

  it('iOS: plugin login gagal menjadi AppError berbahasa Indonesia', async () => {
    const f = fakeDeps({
      platform: 'ios',
      startAuthSession: vi.fn(async () => {
        throw new Error('boom');
      }),
    });
    const p = createNativePlatform(f.deps);
    await flush();
    const galat = await p.openAuth?.('https://accounts.spotify.com/authorize').catch((e) => e);
    expect(isAppError(galat)).toBe(true);
    expect((galat as Error).message).toContain('Login Spotify');
  });

  it('Android: login memakai browser sistem', async () => {
    const f = fakeDeps({ platform: 'android' });
    const p = createNativePlatform(f.deps);
    await flush();
    await p.openAuth?.('https://accounts.spotify.com/authorize');
    expect(f.deps.openBrowser).toHaveBeenCalledWith('https://accounts.spotify.com/authorize');
    expect(f.deps.startAuthSession).not.toHaveBeenCalled();
  });

  it('iOS tidak mendaftarkan tombol Kembali', async () => {
    const f = fakeDeps({ platform: 'ios' });
    createNativePlatform(f.deps);
    await flush();
    expect(f.deps.addBackButton).not.toHaveBeenCalled();
  });

  it('meneruskan getar, layar menyala, dan splash ke plugin tanpa melempar galat', async () => {
    const f = fakeDeps({
      impact: vi.fn(async () => {
        throw new Error('tidak didukung');
      }),
    });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const p = createNativePlatform(f.deps);
    p.haptic('sedang');
    await p.keepAwake(true);
    await p.keepAwake(false);
    p.hideSplash();
    p.setAudioSessionMode('campur');
    await flush();
    expect(f.deps.impact).toHaveBeenCalledWith('sedang');
    expect(f.deps.keepAwake).toHaveBeenNthCalledWith(1, true);
    expect(f.deps.keepAwake).toHaveBeenNthCalledWith(2, false);
    expect(f.deps.hideSplash).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('membagikan teks lewat berkas cache dengan nama aman', async () => {
    const { deps } = fakeDeps();
    await createNativePlatform(deps).shareText('../paket lagu.json', '{"a":1}');
    expect(deps.writeCacheText).toHaveBeenCalledWith('-paket lagu.json', '{"a":1}');
    expect(deps.shareFile).toHaveBeenCalledWith(
      '-paket lagu.json',
      'file:///cache/-paket lagu.json',
    );
  });

  it('batal bagikan bukan galat, kegagalan lain menjadi AppError', async () => {
    const canceled = fakeDeps({
      shareFile: vi.fn(async () => {
        throw new Error('Share canceled');
      }),
    });
    await expect(createNativePlatform(canceled.deps).shareText('a.json', '{}')).resolves.toBe(
      undefined,
    );

    const broken = fakeDeps({
      writeCacheText: vi.fn(async () => {
        throw new Error('disk penuh');
      }),
    });
    const err = await createNativePlatform(broken.deps)
      .shareText('a.json', '{}')
      .catch((e: unknown) => e);
    expect(isAppError(err) && err.code).toBe('tidak-dikenal');
  });
});
