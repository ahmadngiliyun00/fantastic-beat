import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Share } from '@capacitor/share';
import { SplashScreen } from '@capacitor/splash-screen';
import { KeepAwake } from '@capacitor-community/keep-awake';
import { AppError } from '../core/errors';
import type { PlatformService } from '../core/services';
import { isWebUrl, toPlatformOs } from './detect';
import { ExternalApp } from './external-app';
import { sanitizeFilename } from './files';
import { createDeepLinkFilter, createListenerSet } from './listeners';
import { AuthSession } from './auth-session';
import { pickAudioFileWith } from './web';

interface ListenerHandle {
  remove(): Promise<void>;
}

/**
 * Bagian plugin Capacitor yang dipakai. Dipisah sebagai dependensi supaya
 * logika native bisa diuji di Node dengan plugin tiruan.
 */
export interface NativeDeps {
  platform: string;
  addAppUrlOpen(cb: (url: string) => void): Promise<ListenerHandle>;
  addAppStateChange(cb: (isActive: boolean) => void): Promise<ListenerHandle>;
  addBackButton(cb: () => void): Promise<ListenerHandle>;
  minimizeApp(): Promise<void>;
  getLaunchUrl(): Promise<string | null>;
  openBrowser(url: string): Promise<void>;
  /** Login OAuth di iOS. Mengembalikan tautan balik, atau null bila pemain membatalkan. */
  startAuthSession(url: string, callbackScheme: string): Promise<string | null>;
  closeBrowser(): Promise<void>;
  canOpenUrl(url: string): Promise<boolean>;
  openUrl(url: string): Promise<boolean>;
  impact(kind: 'ringan' | 'sedang'): Promise<void>;
  keepAwake(on: boolean): Promise<void>;
  hideSplash(): Promise<void>;
  writeCacheText(filename: string, text: string): Promise<string>;
  shareFile(title: string, fileUri: string): Promise<void>;
}

export function capacitorDeps(): NativeDeps {
  return {
    platform: Capacitor.getPlatform(),
    addAppUrlOpen: (cb) => App.addListener('appUrlOpen', (e) => cb(e.url)),
    addAppStateChange: (cb) => App.addListener('appStateChange', (s) => cb(s.isActive)),
    addBackButton: (cb) => App.addListener('backButton', () => cb()),
    minimizeApp: () => App.minimizeApp(),
    getLaunchUrl: async () => (await App.getLaunchUrl())?.url ?? null,
    openBrowser: (url) => Browser.open({ url }),
    startAuthSession: async (url, callbackScheme) =>
      (await AuthSession.start({ url, callbackScheme })).url ?? null,
    closeBrowser: () => Browser.close(),
    canOpenUrl: async (url) => (await ExternalApp.canOpenUrl({ url })).value,
    openUrl: async (url) => (await ExternalApp.openUrl({ url })).completed,
    impact: (kind) =>
      Haptics.impact({ style: kind === 'ringan' ? ImpactStyle.Light : ImpactStyle.Medium }),
    keepAwake: (on) => (on ? KeepAwake.keepAwake() : KeepAwake.allowSleep()),
    hideSplash: () => SplashScreen.hide(),
    writeCacheText: async (filename, text) => {
      const res = await Filesystem.writeFile({
        path: filename,
        data: text,
        directory: Directory.Cache,
        encoding: Encoding.UTF8,
      });
      return res.uri;
    },
    shareFile: async (title, fileUri) => {
      await Share.share({ title, files: [fileUri], dialogTitle: title });
    },
  };
}

/** Plugin Share menolak dengan pesan "Share canceled" saat pemain menutup lembar bagikan. */
function isShareCanceled(err: unknown): boolean {
  return err instanceof Error && /cancel/i.test(err.message);
}

function logIgnored(what: string) {
  return (err: unknown) => console.warn(`Platform native: ${what} gagal`, err);
}

export function createNativePlatform(deps: NativeDeps, win: Window = window): PlatformService {
  const os = toPlatformOs(deps.platform);
  const deepLinks = createListenerSet<string>();
  const background = createListenerSet<void>();
  const foreground = createListenerSet<void>();
  const acceptDeepLink = createDeepLinkFilter();
  const backHandlers: Array<() => boolean> = [];

  const deliverDeepLink = (url: string) => {
    if (!acceptDeepLink(url)) return;
    // Login Spotify berjalan di browser dalam aplikasi; tutup begitu tautan balik masuk.
    deps.closeBrowser().catch(() => {});
    deepLinks.emit(url);
  };

  // Pendengar didaftarkan sekali sejak awal supaya tautan yang datang sebelum
  // antarmuka siap tidak hilang; URL peluncuran dikirim ke pelanggan pertama.
  void deps.addAppUrlOpen(deliverDeepLink).catch(logIgnored('appUrlOpen'));
  void deps
    .addAppStateChange((isActive) => (isActive ? foreground.emit() : background.emit()))
    .catch(logIgnored('appStateChange'));
  // Mendaftarkan pendengar backButton mematikan perilaku bawaan, jadi hanya di Android.
  if (os === 'android') {
    void deps
      .addBackButton(() => {
        const handler = backHandlers[backHandlers.length - 1];
        if (!handler || !handler()) deps.minimizeApp().catch(logIgnored('minimizeApp'));
      })
      .catch(logIgnored('backButton'));
  }
  let launchUrl: Promise<string | null> | null = deps.getLaunchUrl().catch(() => null);

  return {
    native: true,
    os,
    mobile: true,

    async openExternal(url) {
      if (isWebUrl(url)) {
        await deps.openBrowser(url);
        return;
      }
      if (!(await deps.canOpenUrl(url)) || !(await deps.openUrl(url))) {
        throw new AppError('tidak-dikenal', 'Aplikasi untuk membuka tautan ini belum terpasang.');
      }
    },

    async openAuth(url) {
      if (os !== 'ios') return this.openExternal(url);
      const callback = await deps.startAuthSession(url, 'fantasticbeat').catch((err) => {
        throw new AppError('spotify-login', 'Login Spotify tidak bisa dibuka. Coba lagi.', {
          cause: err,
        });
      });
      if (callback) deliverDeepLink(callback);
    },

    onDeepLink(cb) {
      const off = deepLinks.add(cb);
      const pending = launchUrl;
      launchUrl = null;
      void pending?.then((url) => {
        if (url) deliverDeepLink(url);
      });
      return off;
    },

    haptic(kind) {
      deps.impact(kind).catch(() => {});
    },

    async keepAwake(on) {
      await deps.keepAwake(on).catch(logIgnored('keepAwake'));
    },

    onBackground: (cb) => background.add(() => cb()),
    onForeground: (cb) => foreground.add(() => cb()),
    onBack(cb) {
      backHandlers.push(cb);
      return () => {
        const index = backHandlers.lastIndexOf(cb);
        if (index >= 0) backHandlers.splice(index, 1);
      };
    },

    setAudioSessionMode() {
      // Android memakai fokus audio bawaan WebView. iOS memakai AVAudioSession
      // playback dengan mixWithOthers dari AppDelegate untuk kedua mode, supaya
      // audio game tidak memotong aplikasi Spotify. navigator.audioSession sengaja
      // tidak disentuh karena tipe playback di WKWebView akan memotong Spotify.
    },

    hideSplash() {
      deps.hideSplash().catch(() => {});
    },

    pickAudioFile: () => pickAudioFileWith(win),

    async shareText(filename, text) {
      const name = sanitizeFilename(filename);
      try {
        const uri = await deps.writeCacheText(name, text);
        await deps.shareFile(name, uri);
      } catch (err) {
        if (isShareCanceled(err)) return;
        throw new AppError('tidak-dikenal', 'Berkas tidak bisa dibagikan. Coba lagi.', {
          cause: err,
        });
      }
    },
  };
}
