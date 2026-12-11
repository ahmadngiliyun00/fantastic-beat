import { describe, expect, it } from 'vitest';
import {
  AppError,
  DEFAULT_SETTINGS,
  type PlatformService,
  type Settings,
  type SpotifyTrack,
} from '../../core';
import { PKCE_KEY, TOKEN_KEY } from './config';
import { createSpotifyService, createSpotifyServiceWith, type SpotifyEnv } from './index';
import { SdkUnsupportedError, type SpotifySdk } from './sdkPlayer';
import { createFakeFetch, fakeTimers, json, noContent, type RecordedRequest } from './testing';
import { createTokenStore, memoryStorage } from './tokenStore';

const WEB = 'https://ahmadngiliyun00.github.io/fantastic-beat/';

const track: SpotifyTrack = {
  id: 't1',
  uri: 'spotify:track:t1',
  name: 'Lagu',
  artists: ['A'],
  album: 'Al',
  imageUrl: null,
  durationMs: 60_000,
  isrc: null,
  isPlayable: true,
};

function fakePlatform(over: Partial<PlatformService> = {}): PlatformService & { opened: string[] } {
  const opened: string[] = [];
  return {
    native: false,
    os: 'web',
    mobile: false,
    openExternal: (url) => {
      opened.push(url);
      return Promise.resolve();
    },
    onDeepLink: () => () => undefined,
    haptic: () => undefined,
    keepAwake: () => Promise.resolve(),
    onBackground: () => () => undefined,
    onForeground: () => () => undefined,
    setAudioSessionMode: () => undefined,
    hideSplash: () => undefined,
    pickAudioFile: () => Promise.resolve(null),
    shareText: () => Promise.resolve(),
    ...over,
    opened,
  };
}

function settingsWith(clientIdOverride: string): Settings {
  return { ...DEFAULT_SETTINGS, spotify: { ...DEFAULT_SETTINGS.spotify, clientIdOverride } };
}

function setup(
  opts: { platform?: Partial<PlatformService>; env?: Partial<SpotifyEnv>; clientId?: string } = {},
) {
  const storage = memoryStorage();
  const fake = createFakeFetch();
  const navigated: string[] = [];
  const replaced: string[] = [];
  const platform = fakePlatform(opts.platform);
  const timers = fakeTimers();
  const service = createSpotifyServiceWith(
    { platform, getSettings: () => settingsWith(opts.clientId ?? ''), webRedirectUri: WEB },
    {
      storage,
      fetch: fake.fetch,
      now: () => 5_000_000,
      timers,
      sleep: () => Promise.resolve(),
      envClientId: 'env-client',
      locks: null,
      navigate: (url) => navigated.push(url),
      replaceUrl: (url) => replaced.push(url),
      loadSdk: () => Promise.reject(new Error('SDK tidak dipakai di tes ini')),
      browserSupportsEme: () => true,
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 15_0) Chrome/140',
      maxTouchPoints: 0,
      ...opts.env,
    },
  );
  return { service, storage, fake, navigated, replaced, platform, timers };
}

function stateFrom(url: string | undefined): string {
  return new URL(url ?? '').searchParams.get('state') ?? '';
}

async function codeOf(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (e) {
    if (e instanceof AppError) return e.code;
    throw e;
  }
  return 'tidak-gagal';
}

const tokenResponse = json(200, {
  access_token: 'A',
  refresh_token: 'R',
  expires_in: 3600,
  scope: 'streaming',
});

describe('createSpotifyService', () => {
  it('diekspor dengan tanda tangan kontrak', () => {
    const service = createSpotifyService({
      platform: fakePlatform(),
      getSettings: () => DEFAULT_SETTINGS,
      webRedirectUri: WEB,
    });
    expect(typeof service.connect).toBe('function');
    expect(service.connected).toBe(false);
  });

  it('configured dari pengaturan atau env; tanpa keduanya connect menolak', async () => {
    expect(setup().service.configured).toBe(true);
    expect(setup({ clientId: 'override' }).service.configured).toBe(true);
    const { service } = setup({ env: { envClientId: undefined } });
    expect(service.configured).toBe(false);
    expect(await codeOf(service.connect())).toBe('spotify-belum-diatur');
  });

  it('Client ID pengaturan didahulukan daripada env', async () => {
    const { service, navigated } = setup({ clientId: ' milik-pemain ' });
    await service.connect();
    expect(new URL(navigated[0] ?? '').searchParams.get('client_id')).toBe('milik-pemain');
  });

  it('connect di web mengalihkan halaman dengan redirect web', async () => {
    const { service, navigated, platform } = setup();
    await service.connect();
    expect(navigated).toHaveLength(1);
    expect(platform.opened).toHaveLength(0);
    expect(new URL(navigated[0] ?? '').searchParams.get('redirect_uri')).toBe(WEB);
  });

  it('connect di native memakai sesi login platform (openAuth) bila ada', async () => {
    const auth: string[] = [];
    const { service, platform } = setup({
      platform: {
        native: true,
        os: 'ios',
        mobile: true,
        openAuth: (url) => {
          auth.push(url);
          return Promise.resolve();
        },
      },
    });
    await service.connect();
    expect(auth).toHaveLength(1);
    expect(platform.opened).toHaveLength(0);
    expect(new URL(auth[0] ?? '').searchParams.get('redirect_uri')).toBe(
      'fantasticbeat://spotify-callback',
    );
  });

  it('connect di native membuka browser sistem dengan deep link', async () => {
    const { service, navigated, platform } = setup({
      platform: { native: true, os: 'ios', mobile: true },
    });
    await service.connect();
    expect(navigated).toHaveLength(0);
    expect(new URL(platform.opened[0] ?? '').searchParams.get('redirect_uri')).toBe(
      'fantasticbeat://spotify-callback',
    );
  });

  it('handleRedirect web: tukar kode, bersihkan URL, ambil profil', async () => {
    const { service, navigated, replaced, fake, storage } = setup();
    await service.connect();
    const state = stateFrom(navigated[0]);
    fake.queue(tokenResponse, json(200, { id: 'u1', display_name: 'Ahmad', images: [] }));
    expect(await service.handleRedirect(`${WEB}?code=KODE&state=${state}`)).toBe(true);
    expect(replaced).toEqual([WEB]);
    expect(service.connected).toBe(true);
    expect(service.user()).toEqual({ id: 'u1', displayName: 'Ahmad', product: '', imageUrl: null });
    expect(fake.requests.map((r) => r.url)).toEqual([
      'https://accounts.spotify.com/api/token',
      'https://api.spotify.com/v1/me',
    ]);
    expect(storage.getItem(PKCE_KEY)).toBeNull();
  });

  it('handleRedirect native menerima deep link fantasticbeat://spotify-callback', async () => {
    const { service, platform, fake, replaced } = setup({
      platform: { native: true, os: 'android', mobile: true },
    });
    await service.connect();
    const state = stateFrom(platform.opened[0]);
    fake.queue(tokenResponse, json(200, { id: 'u1', display_name: 'Ahmad' }));
    expect(
      await service.handleRedirect(`fantasticbeat://spotify-callback?code=K&state=${state}`),
    ).toBe(true);
    expect(replaced).toEqual([]);
    expect(service.connected).toBe(true);
  });

  it('state salah ditolak dengan spotify-login tanpa menukar kode', async () => {
    const { service, fake, replaced } = setup();
    await service.connect();
    expect(await codeOf(service.handleRedirect(`${WEB}?code=K&state=salah`))).toBe('spotify-login');
    expect(fake.requests).toHaveLength(0);
    expect(service.connected).toBe(false);
    expect(replaced).toEqual([WEB]);
  });

  it('URL yang bukan callback atau milik platform lain tidak ditangani', async () => {
    const web = setup().service;
    expect(await web.handleRedirect(WEB)).toBe(false);
    expect(await web.handleRedirect('fantasticbeat://spotify-callback?code=K&state=S')).toBe(false);
    const native = setup({ platform: { native: true, os: 'ios', mobile: true } }).service;
    expect(await native.handleRedirect(`${WEB}?code=K&state=S`)).toBe(false);
  });

  it('akun belum terdaftar memutus sambungan dan melempar spotify-belum-terdaftar', async () => {
    const { service, navigated, fake, storage } = setup();
    await service.connect();
    fake.queue(
      tokenResponse,
      json(403, {
        error: { status: 403, message: 'Check settings, the user may not be registered.' },
      }),
    );
    expect(
      await codeOf(service.handleRedirect(`${WEB}?code=K&state=${stateFrom(navigated[0])}`)),
    ).toBe('spotify-belum-terdaftar');
    expect(service.connected).toBe(false);
    expect(storage.getItem(TOKEN_KEY)).toBeNull();
  });

  it('galat jaringan saat mengambil profil tidak membatalkan login', async () => {
    const { service, navigated, fake } = setup();
    await service.connect();
    fake.queue(tokenResponse, json(503, {}));
    expect(await service.handleRedirect(`${WEB}?code=K&state=${stateFrom(navigated[0])}`)).toBe(
      true,
    );
    expect(service.connected).toBe(true);
    expect(service.user()).toBeNull();
  });

  it('disconnect menghapus token, PKCE, dan profil seketika', async () => {
    const { service, navigated, fake, storage } = setup();
    await service.connect();
    fake.queue(tokenResponse, json(200, { id: 'u1', display_name: 'Ahmad' }));
    await service.handleRedirect(`${WEB}?code=K&state=${stateFrom(navigated[0])}`);
    await service.connect();
    service.disconnect();
    expect(storage.getItem(TOKEN_KEY)).toBeNull();
    expect(storage.getItem(PKCE_KEY)).toBeNull();
    expect(service.user()).toBeNull();
    expect(service.connected).toBe(false);
  });

  it('profil dimuat di latar saat layanan dibuat dengan token tersimpan', async () => {
    const storage = memoryStorage();
    createTokenStore(storage).save({
      accessToken: 'A',
      refreshToken: 'R',
      expiresAt: 9e15,
      scope: '',
    });
    const fake = createFakeFetch();
    fake.queue(json(200, { id: 'u1', display_name: 'Ahmad' }));
    const service = createSpotifyServiceWith(
      { platform: fakePlatform(), getSettings: () => DEFAULT_SETTINGS, webRedirectUri: WEB },
      { storage, fetch: fake.fetch, envClientId: 'c', locks: null },
    );
    expect(service.connected).toBe(true);
    await new Promise((r) => setTimeout(r, 0));
    expect(service.user()?.displayName).toBe('Ahmad');
  });

  it('pustaka diteruskan ke API dengan token', async () => {
    const storage = memoryStorage();
    createTokenStore(storage).save({
      accessToken: 'A',
      refreshToken: 'R',
      expiresAt: 9e15,
      scope: '',
    });
    const fake = createFakeFetch();
    fake.queue(
      json(200, { id: 'u1' }),
      json(200, { items: [], total: 0, offset: 0, limit: 20, next: null }),
    );
    const service = createSpotifyServiceWith(
      { platform: fakePlatform(), getSettings: () => DEFAULT_SETTINGS, webRedirectUri: WEB },
      { storage, fetch: fake.fetch, envClientId: 'c', locks: null },
    );
    await service.likedTracks(0, 20);
    await service.playlists(0, 20);
    expect(fake.requests.at(-1)?.headers.authorization).toBe('Bearer A');
  });
});

describe('canUseBrowserPlayer', () => {
  it('hanya browser desktop dengan EME', () => {
    expect(setup().service.canUseBrowserPlayer()).toBe(true);
    expect(setup({ env: { browserSupportsEme: () => false } }).service.canUseBrowserPlayer()).toBe(
      false,
    );
    expect(
      setup({
        platform: { native: true, os: 'android', mobile: true },
      }).service.canUseBrowserPlayer(),
    ).toBe(false);
    expect(
      setup({ platform: { native: true, os: 'ios', mobile: true } }).service.canUseBrowserPlayer(),
    ).toBe(false);
    expect(setup({ platform: { mobile: true } }).service.canUseBrowserPlayer()).toBe(false);
  });

  it('menolak agen pengguna iOS, Android, dan iPad yang mengaku Mac', () => {
    const ua = (userAgent: string, maxTouchPoints = 0) =>
      setup({ env: { userAgent, maxTouchPoints } }).service.canUseBrowserPlayer();
    expect(ua('Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)')).toBe(false);
    expect(ua('Mozilla/5.0 (Linux; Android 16; Pixel 10)')).toBe(false);
    expect(ua('Mozilla/5.0 (Macintosh; Intel Mac OS X 15_0) Safari', 5)).toBe(false);
    expect(ua('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140')).toBe(true);
  });
});

describe('createPlayer', () => {
  function connectedSetup(env: Partial<SpotifyEnv> = {}, platform: Partial<PlatformService> = {}) {
    const s = setup({ env, platform });
    createTokenStore(s.storage).save({
      accessToken: 'A',
      refreshToken: 'R',
      expiresAt: 9e15,
      scope: '',
    });
    return s;
  }

  const devices = (list: unknown[]) => json(200, { devices: list });
  const routeConnect =
    (deviceList: unknown[]) =>
    (req: RecordedRequest): Response => {
      if (req.url.endsWith('/me/player/devices')) return devices(deviceList);
      if (req.method === 'PUT') return noContent();
      return json(200, { is_playing: false, progress_ms: 0, item: { id: 't1' } });
    };

  it('mode connect memakai deviceId yang diberikan', async () => {
    const { service, fake } = connectedSetup();
    fake.queue(routeConnect([]));
    const player = await service.createPlayer(track, {
      mode: 'connect',
      deviceId: 'd9',
      audioOffsetMs: 0,
    });
    expect(player.kind).toBe('spotify-connect');
    await player.play(0);
    expect(fake.requests.at(-1)?.url).toBe(
      'https://api.spotify.com/v1/me/player/play?device_id=d9',
    );
    player.dispose();
  });

  it('tanpa deviceId memilih perangkat aktif yang tidak dibatasi', async () => {
    const { service, fake } = connectedSetup();
    fake.queue(
      routeConnect([
        { id: 'r', name: 'Speaker', type: 'Speaker', is_active: true, is_restricted: true },
        { id: 'a', name: 'HP', type: 'Smartphone', is_active: true, is_restricted: false },
        { id: 'b', name: 'PC', type: 'Computer', is_active: false, is_restricted: false },
      ]),
    );
    const player = await service.createPlayer(track, { mode: 'connect', audioOffsetMs: 0 });
    await player.play(0);
    expect(fake.requests.at(-1)?.url).toContain('device_id=a');
    player.dispose();
  });

  it('daftar perangkat kosong atau hanya yang dibatasi menjadi spotify-tanpa-perangkat', async () => {
    const { service, fake } = connectedSetup();
    fake.queue(
      routeConnect([{ id: 'r', name: 'x', type: 'y', is_active: true, is_restricted: true }]),
    );
    expect(await codeOf(service.createPlayer(track, { mode: 'connect', audioOffsetMs: 0 }))).toBe(
      'spotify-tanpa-perangkat',
    );
    fake.queue(routeConnect([]));
    expect(await codeOf(service.createPlayer(track, { mode: 'connect', audioOffsetMs: 0 }))).toBe(
      'spotify-tanpa-perangkat',
    );
  });

  it('mode browser beralih ke Connect bila SDK tidak didukung', async () => {
    const throwingSdk = {
      Player: class {
        constructor() {
          throw new SdkUnsupportedError();
        }
      },
    } as unknown as SpotifySdk;
    const { service, fake } = connectedSetup({ loadSdk: () => Promise.resolve(throwingSdk) });
    fake.queue(routeConnect([{ id: 'a', name: 'HP', type: 'Smartphone', is_active: true }]));
    const player = await service.createPlayer(track, { mode: 'browser', audioOffsetMs: 0 });
    expect(player.kind).toBe('spotify-connect');
    player.dispose();
  });

  it('mode browser di lingkungan yang tidak mendukung langsung memakai Connect', async () => {
    let loaded = 0;
    const { service, fake } = connectedSetup(
      {
        loadSdk: () => {
          loaded += 1;
          return Promise.reject(new Error('tidak dipanggil'));
        },
      },
      { mobile: true },
    );
    fake.queue(routeConnect([{ id: 'a', name: 'HP', type: 'Smartphone', is_active: true }]));
    const player = await service.createPlayer(track, { mode: 'browser', audioOffsetMs: 0 });
    expect(player.kind).toBe('spotify-connect');
    expect(loaded).toBe(0);
    player.dispose();
  });
});

describe('openSpotifyApp', () => {
  it('web membuka open.spotify.com dengan utm_campaign', async () => {
    const { service, platform } = setup();
    await service.openSpotifyApp();
    expect(platform.opened).toEqual([
      'https://open.spotify.com/?utm_campaign=id.my.ngiliyun.fantasticbeat',
    ]);
  });

  it('memakai lagu terakhir yang disiapkan pemutar', async () => {
    const { service, platform, fake, storage } = setup();
    createTokenStore(storage).save({
      accessToken: 'A',
      refreshToken: 'R',
      expiresAt: 9e15,
      scope: '',
    });
    fake.queue(noContent());
    const player = await service.createPlayer(track, {
      mode: 'connect',
      deviceId: 'd',
      audioOffsetMs: 0,
    });
    player.dispose();
    await service.openSpotifyApp();
    expect(platform.opened.at(-1)).toBe(
      'https://open.spotify.com/track/t1?utm_campaign=id.my.ngiliyun.fantasticbeat',
    );
  });

  it('native membuka skema spotify: dan jatuh ke web bila gagal', async () => {
    const opened: string[] = [];
    const { service } = setup({
      platform: {
        native: true,
        os: 'android',
        mobile: true,
        openExternal: (url) => {
          opened.push(url);
          return url.startsWith('spotify:')
            ? Promise.reject(new Error('tidak terpasang'))
            : Promise.resolve();
        },
      },
    });
    await service.openSpotifyApp();
    expect(opened).toEqual([
      'spotify:',
      'https://open.spotify.com/?utm_campaign=id.my.ngiliyun.fantasticbeat',
    ]);
  });
});
