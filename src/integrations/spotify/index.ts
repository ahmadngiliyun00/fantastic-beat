import {
  isAppError,
  type SongPlayer,
  type SpotifyDeps,
  type SpotifyDevice,
  type SpotifyService,
  type SpotifyTrack,
  type SpotifyUser,
} from '../../core';
import { createApiClient } from './api';
import { createAuth, type LockLike } from './auth';
import {
  NATIVE_REDIRECT_URI,
  OPEN_SPOTIFY_WEB,
  UTM_CAMPAIGN,
  redirectUriFor,
  resolveClientId,
} from './config';
import { createConnectPlayer } from './connectPlayer';
import { spotifyError } from './errors';
import type { PlayerTimers } from './estimatedPlayer';
import { createLibrary } from './library';
import { parseCallback } from './pkce';
import { SdkUnsupportedError, createSdkPlayer, loadSpotifySdk, type SpotifySdk } from './sdkPlayer';
import {
  createPkceStore,
  createTokenStore,
  memoryStorage,
  type KeyValueStorage,
} from './tokenStore';

export { createAdaptiveSync, type AdaptiveSync } from './adaptiveSync';
export type { SpotifySongPlayer } from './estimatedPlayer';

/** Ketergantungan lingkungan yang bisa diganti di tes; produksi memakai defaultEnv(). */
export interface SpotifyEnv {
  storage: KeyValueStorage;
  fetch: typeof fetch;
  /** Jam dinding ms epoch untuk kedaluwarsa token. */
  now: () => number;
  timers: PlayerTimers;
  sleep: (ms: number) => Promise<void>;
  envClientId: string | undefined;
  locks: LockLike | null;
  /** Pindah halaman ke URL otorisasi (web). */
  navigate: (url: string) => void;
  /** Mengganti URL di bilah alamat tanpa memuat ulang (web). */
  replaceUrl: (url: string) => void;
  loadSdk: () => Promise<SpotifySdk>;
  browserSupportsEme: () => boolean;
  userAgent: string;
  maxTouchPoints: number;
}

function browserStorage(): KeyValueStorage {
  try {
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch {
    // Akses localStorage bisa dilempar di mode privat tertentu; token cukup di memori.
  }
  return memoryStorage();
}

function navigatorLocks(): LockLike | null {
  const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
  if (locks === undefined) return null;
  return { request: (name, cb) => locks.request(name, () => cb()) };
}

export function defaultEnv(): SpotifyEnv {
  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  return {
    storage: browserStorage(),
    fetch: (input, init) => globalThis.fetch(input, init),
    now: () => Date.now(),
    timers: {
      perfNow: () => performance.now(),
      setTimer: (cb, ms) => setTimeout(cb, ms),
      clearTimer: (h) => clearTimeout(h),
    },
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    envClientId: import.meta.env.VITE_SPOTIFY_CLIENT_ID,
    locks: navigatorLocks(),
    navigate: (url) => window.location.assign(url),
    replaceUrl: (url) => window.history.replaceState(window.history.state, '', url),
    loadSdk: () => loadSpotifySdk(window),
    browserSupportsEme: () =>
      typeof nav !== 'undefined' && typeof nav.requestMediaKeySystemAccess === 'function',
    userAgent: nav?.userAgent ?? '',
    maxTouchPoints: nav?.maxTouchPoints ?? 0,
  };
}

const CALLBACK_PARAMS = ['code', 'state', 'error', 'error_description'];

/** URL tanpa parameter login, supaya kode otorisasi tidak tertinggal di riwayat atau terbagi. */
function stripCallbackParams(rawUrl: string): string {
  const url = new URL(rawUrl);
  for (const key of CALLBACK_PARAMS) url.searchParams.delete(key);
  return url.toString();
}

function isMobileUserAgent(ua: string, maxTouchPoints: number): boolean {
  if (/Android|iPhone|iPad|iPod/i.test(ua)) return true;
  // iPadOS memakai agen pengguna Mac; layar sentuh yang membedakannya.
  return /Macintosh/i.test(ua) && maxTouchPoints > 1;
}

function pickDevice(devices: SpotifyDevice[]): SpotifyDevice {
  const usable = devices.filter((d) => !d.isRestricted);
  const chosen = usable.find((d) => d.isActive) ?? (usable.length === 1 ? usable[0] : undefined);
  if (chosen === undefined) throw spotifyError('spotify-tanpa-perangkat');
  return chosen;
}

function withUtm(path: string): string {
  return `${OPEN_SPOTIFY_WEB}${path}?utm_campaign=${encodeURIComponent(UTM_CAMPAIGN)}`;
}

export function createSpotifyServiceWith(
  deps: SpotifyDeps,
  envOverrides: Partial<SpotifyEnv> = {},
): SpotifyService {
  const env: SpotifyEnv = { ...defaultEnv(), ...envOverrides };
  const { platform } = deps;
  const clientId = (): string => resolveClientId(deps.getSettings(), env.envClientId);
  const auth = createAuth({
    tokens: createTokenStore(env.storage),
    pkce: createPkceStore(env.storage),
    fetch: env.fetch,
    now: env.now,
    clientId,
    locks: env.locks,
  });
  const api = createApiClient({ auth, fetch: env.fetch, sleep: env.sleep });
  const library = createLibrary(api);
  let currentUser: SpotifyUser | null = null;
  let lastTrack: SpotifyTrack | null = null;

  function resetSession(): void {
    auth.logout();
    currentUser = null;
    library.clear();
    api.resetQuota();
  }

  async function loadUser(): Promise<SpotifyUser> {
    const user = await library.me();
    currentUser = user;
    return user;
  }

  // Profil hanya disimpan di memori (05 bagian 2.20), jadi dimuat ulang saat aplikasi dibuka.
  if (auth.hasToken()) void loadUser().catch(() => undefined);

  async function createConnect(
    track: SpotifyTrack,
    deviceId: string | undefined,
    audioOffsetMs: number,
  ): Promise<SongPlayer> {
    const id = deviceId ?? pickDevice(await library.devices()).id;
    return createConnectPlayer({ api, track, deviceId: id, audioOffsetMs, timers: env.timers });
  }

  const service: SpotifyService = {
    get configured() {
      return clientId() !== '';
    },
    get connected() {
      return auth.hasToken();
    },
    user: () => currentUser,

    async connect() {
      const url = await auth.beginLogin(redirectUriFor(platform, deps.webRedirectUri));
      if (platform.native) {
        if (platform.openAuth) await platform.openAuth(url);
        else await platform.openExternal(url);
      } else env.navigate(url);
    },

    async handleRedirect(url) {
      // Deep link hanya sah di native, redirect web hanya sah di web.
      if (platform.native !== url.startsWith(`${NATIVE_REDIRECT_URI}`)) return false;
      const params = parseCallback(url, deps.webRedirectUri);
      if (params === null) return false;
      if (!platform.native) env.replaceUrl(stripCallbackParams(url));

      await auth.completeLogin(params);
      library.clear();
      api.resetQuota();
      try {
        await loadUser();
      } catch (error) {
        const code = isAppError(error) ? error.code : null;
        if (code === 'spotify-belum-terdaftar' || code === 'spotify-login') {
          resetSession();
          throw error;
        }
        // Login tetap sah walau profil gagal dimuat karena jaringan; profil dicoba lagi nanti.
      }
      return true;
    },

    disconnect: resetSession,

    likedTracks: (offset, limit) => library.likedTracks(offset, limit),
    playlists: (offset, limit) => library.playlists(offset, limit),
    playlistTracks: (id, offset, limit) => library.playlistTracks(id, offset, limit),
    search: (query, offset, limit) => library.search(query, offset, limit),
    devices: () => library.devices(),

    canUseBrowserPlayer() {
      if (platform.native || platform.os !== 'web' || platform.mobile) return false;
      if (isMobileUserAgent(env.userAgent, env.maxTouchPoints)) return false;
      return env.browserSupportsEme();
    },

    async createPlayer(track, opts) {
      lastTrack = track;
      if (opts.mode === 'browser' && service.canUseBrowserPlayer()) {
        try {
          const sdk = await env.loadSdk();
          return await createSdkPlayer({
            sdk,
            api,
            track,
            getToken: () => auth.getAccessToken(),
            audioOffsetMs: opts.audioOffsetMs,
            timers: env.timers,
          });
        } catch (error) {
          // initialization_error (EME tidak ada) tidak ditampilkan; pemain dialihkan ke Connect.
          if (!(error instanceof SdkUnsupportedError)) throw error;
        }
      }
      return createConnect(track, opts.deviceId, opts.audioOffsetMs);
    },

    async openSpotifyApp() {
      const id = lastTrack === null ? null : encodeURIComponent(lastTrack.id);
      const webUrl = withUtm(id === null ? '/' : `/track/${id}`);
      if (!platform.native) {
        await platform.openExternal(webUrl);
        return;
      }
      try {
        await platform.openExternal(id === null ? 'spotify:' : `spotify:track:${id}`);
      } catch {
        // Aplikasi Spotify tidak terpasang: tautan web membuka browser sistem.
        await platform.openExternal(webUrl);
      }
    },
  };
  return service;
}

export function createSpotifyService(deps: SpotifyDeps): SpotifyService {
  return createSpotifyServiceWith(deps);
}
