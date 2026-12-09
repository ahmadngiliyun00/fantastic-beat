import { describe, expect, it } from 'vitest';
import { SDK_URL } from './config';
import { loadSpotifySdk, type SpotifySdk } from './sdkPlayer';

// Jendela palsu: happy-dom akan mencoba memuat skrip, jadi DOM yang dipakai cukup tiruan kecil
// tanpa pemuatan apa pun. Tidak ada permintaan jaringan di tes ini.
interface FakeScript {
  id: string;
  src: string;
  async: boolean;
  onerror: ((e: unknown) => void) | null;
  remove(): void;
}

function fakeWindow() {
  const head: FakeScript[] = [];
  const win = {
    Spotify: undefined as SpotifySdk | undefined,
    onSpotifyWebPlaybackSDKReady: () => undefined,
    setTimeout: (cb: () => void, ms: number) => setTimeout(cb, ms),
    clearTimeout: (id: ReturnType<typeof setTimeout>) => clearTimeout(id),
    document: {
      head: { appendChild: (s: FakeScript) => head.push(s) },
      getElementById: (id: string) => head.find((s) => s.id === id) ?? null,
      createElement: (): FakeScript => {
        const script: FakeScript = {
          id: '',
          src: '',
          async: false,
          onerror: null,
          remove: () => {
            const i = head.indexOf(script);
            if (i >= 0) head.splice(i, 1);
          },
        };
        return script;
      },
    },
  };
  return { win, head, asWindow: win as unknown as Window & { Spotify?: SpotifySdk } };
}

const sdkStub = { Player: class {} } as unknown as SpotifySdk;

describe('pemuat Web Playback SDK', () => {
  it('menyisipkan skrip SDK sekali dan selesai saat SDK siap', async () => {
    const { win, head, asWindow } = fakeWindow();
    const first = loadSpotifySdk(asWindow);
    const second = loadSpotifySdk(asWindow);
    expect(head).toHaveLength(1);
    expect(head[0]?.src).toBe(SDK_URL);
    expect(head[0]?.async).toBe(true);
    expect(first).toBe(second);
    win.Spotify = sdkStub;
    win.onSpotifyWebPlaybackSDKReady();
    expect(await first).toBe(sdkStub);
  });

  it('memakai SDK yang sudah ada tanpa skrip baru', async () => {
    const { win, head, asWindow } = fakeWindow();
    win.Spotify = sdkStub;
    expect(await loadSpotifySdk(asWindow)).toBe(sdkStub);
    expect(head).toHaveLength(0);
  });

  it('skrip gagal dimuat menjadi spotify-jaringan dan bisa dicoba lagi', async () => {
    const { win, head, asWindow } = fakeWindow();
    const promise = loadSpotifySdk(asWindow);
    head[0]?.onerror?.(new Error('gagal'));
    await expect(promise).rejects.toMatchObject({ code: 'spotify-jaringan' });
    expect(head).toHaveLength(0);
    const retry = loadSpotifySdk(asWindow);
    expect(retry).not.toBe(promise);
    expect(head).toHaveLength(1);
    win.Spotify = sdkStub;
    win.onSpotifyWebPlaybackSDKReady();
    await retry;
  });

  it('batas waktu memuat menjadi spotify-jaringan', async () => {
    const { asWindow } = fakeWindow();
    await expect(loadSpotifySdk(asWindow, 5)).rejects.toMatchObject({ code: 'spotify-jaringan' });
  });
});
