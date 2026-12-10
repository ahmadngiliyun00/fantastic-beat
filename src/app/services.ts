import { createAnalysisService } from '../analysis';
import { createAudioService } from '../audio';
import { createChartService } from '../chart';
import type { Services } from '../core/services';
import { createLoadoutService } from '../game/loadout';
import { createInputService } from '../input';
import { createSpotifyService } from '../integrations/spotify';
import { createPlatformService } from '../platform';
import { createGameRenderer } from '../render';
import { createBuiltinSongService } from '../songs';
import { createStorageService } from '../storage';
import { settings } from './state';

/** Satu-satunya tempat semua fungsi pabrik dipanggil (docs/04-ARSITEKTUR.md bagian 1). */
export function createServices(): Services {
  const platform = createPlatformService();
  const storage = createStorageService();
  const audio = createAudioService(platform);
  const songs = createBuiltinSongService(audio);
  const charts = createChartService();
  const analysis = createAnalysisService();
  const loadouts = createLoadoutService();
  const input = createInputService();
  const renderer = createGameRenderer();
  const spotify = createSpotifyService({
    platform,
    getSettings: () => settings.value,
    webRedirectUri: `${location.origin}${import.meta.env.BASE_URL}`,
  });
  return { platform, storage, audio, songs, charts, analysis, loadouts, input, renderer, spotify };
}

export interface RedirectResult {
  /** true bila URL berisi hasil login Spotify. */
  handled: boolean;
  /** Galat login yang siap ditampilkan, bila ada. */
  error: unknown;
}

/**
 * Menyelesaikan login Spotify dari URL (redirect web) dan dari deep link (native). Layanan Spotify
 * sengaja tidak berlangganan deep link sendiri supaya URL tidak diproses dua kali.
 */
export async function handleSpotifyRedirect(
  services: Services,
  url: string,
): Promise<RedirectResult> {
  try {
    const handled = await services.spotify.handleRedirect(url);
    return { handled, error: null };
  } catch (error) {
    return { handled: true, error };
  }
}
