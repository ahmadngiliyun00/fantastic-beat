import type { PlatformService, Settings } from '../../core';

export const AUTHORIZE_URL = 'https://accounts.spotify.com/authorize';
export const TOKEN_URL = 'https://accounts.spotify.com/api/token';
export const API_BASE = 'https://api.spotify.com/v1';
export const SDK_URL = 'https://sdk.scdn.co/spotify-player.js';
export const NATIVE_REDIRECT_URI = 'fantasticbeat://spotify-callback';
export const OPEN_SPOTIFY_WEB = 'https://open.spotify.com';
export const UTM_CAMPAIGN = 'id.my.ngiliyun.fantasticbeat';

export const TOKEN_KEY = 'fb.spotify.token.v1';
export const PKCE_KEY = 'fb.spotify.pkce.v1';

/** Enam scope di 05 bagian 2.8, tidak lebih. */
export const SCOPES: readonly string[] = [
  'user-read-playback-state',
  'user-modify-playback-state',
  'streaming',
  'user-library-read',
  'playlist-read-private',
  'playlist-read-collaborative',
];

/** Margin refresh dari tutorial PKCE Spotify. */
export const REFRESH_MARGIN_MS = 60_000;
/** Login yang tidak kembali dalam waktu ini dianggap basi supaya verifier lama tidak dipakai ulang. */
export const PKCE_MAX_AGE_MS = 15 * 60_000;
export const REQUEST_TIMEOUT_MS = 10_000;
export const MAX_RATE_LIMIT_RETRIES = 3;
export const DEFAULT_RETRY_AFTER_SEC = 1;

export const LIBRARY_MAX_LIMIT = 50;
/** Batas search turun ke 10 sejak changelog Februari 2026. */
export const SEARCH_MAX_LIMIT = 10;

export function resolveClientId(settings: Settings, envClientId: string | undefined): string {
  const override = settings.spotify.clientIdOverride.trim();
  if (override !== '') return override;
  return (envClientId ?? '').trim();
}

export function redirectUriFor(platform: PlatformService, webRedirectUri: string): string {
  return platform.native ? NATIVE_REDIRECT_URI : webRedirectUri;
}
