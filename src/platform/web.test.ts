// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createWebPlatform, pickAudioFileWith } from './web';

function setVisibility(state: 'hidden' | 'visible') {
  Object.defineProperty(document, 'visibilityState', { value: state, configurable: true });
  document.dispatchEvent(new Event('visibilitychange'));
}

function defineNavigator(key: string, value: unknown) {
  Object.defineProperty(navigator, key, { value, configurable: true });
}

function fakeWakeLock() {
  const sentinels: Array<{ released: boolean; release: () => Promise<void> }> = [];
  const request = vi.fn(async () => {
    const listeners: Array<() => void> = [];
    const s = {
      released: false,
      release: async () => {
        s.released = true;
        listeners.forEach((l) => l());
      },
      addEventListener: (_: string, l: () => void) => listeners.push(l),
    };
    sentinels.push(s);
    return s;
  });
  defineNavigator('wakeLock', { request });
  return { request, sentinels };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  for (const key of ['wakeLock', 'vibrate', 'audioSession']) {
    Reflect.deleteProperty(navigator, key);
  }
  setVisibility('visible');
});

describe('platform web', () => {
  it('bukan native dan os web', () => {
    const p = createWebPlatform();
    expect(p.native).toBe(false);
    expect(p.os).toBe('web');
    expect(typeof p.mobile).toBe('boolean');
  });

  it('membuka tautan di tab baru, atau tab sama bila popup diblokir', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    const assign = vi.spyOn(window.location, 'assign').mockImplementation(() => {});
    await createWebPlatform().openExternal('https://open.spotify.com/track/x');
    expect(open).toHaveBeenCalledWith('https://open.spotify.com/track/x', '_blank', 'noopener');
    expect(assign).toHaveBeenCalledWith('https://open.spotify.com/track/x');
  });

  it('getar memakai navigator.vibrate bila ada dan diam bila tidak ada', () => {
    const p = createWebPlatform();
    expect(() => p.haptic('ringan')).not.toThrow();
    const vibrate = vi.fn(() => true);
    defineNavigator('vibrate', vibrate);
    p.haptic('ringan');
    p.haptic('sedang');
    expect(vibrate.mock.calls).toEqual([[10], [20]]);
  });

  it('mengatur navigator.audioSession sesuai mode bila tersedia', () => {
    const session = { type: 'auto' };
    defineNavigator('audioSession', session);
    const p = createWebPlatform();
    p.setAudioSessionMode('mandiri');
    expect(session.type).toBe('playback');
    p.setAudioSessionMode('campur');
    expect(session.type).toBe('ambient');
  });

  it('wake lock diminta, dilepas, dan diminta ulang setelah tab kembali terlihat', async () => {
    const wl = fakeWakeLock();
    const p = createWebPlatform();
    await p.keepAwake(true);
    expect(wl.request).toHaveBeenCalledTimes(1);

    // Browser melepas wake lock saat tab disembunyikan.
    await wl.sentinels[0]!.release();
    setVisibility('hidden');
    setVisibility('visible');
    await Promise.resolve();
    expect(wl.request).toHaveBeenCalledTimes(2);

    await p.keepAwake(false);
    expect(wl.sentinels[1]!.released).toBe(true);
    setVisibility('hidden');
    setVisibility('visible');
    expect(wl.request).toHaveBeenCalledTimes(2);
  });

  it('keepAwake aman tanpa Wake Lock API', async () => {
    await expect(createWebPlatform().keepAwake(true)).resolves.toBeUndefined();
  });

  it('visibilitychange memicu latar dan depan', () => {
    const p = createWebPlatform();
    const log: string[] = [];
    const offBack = p.onBackground(() => log.push('latar'));
    p.onForeground(() => log.push('depan'));
    setVisibility('hidden');
    setVisibility('visible');
    offBack();
    setVisibility('hidden');
    expect(log).toEqual(['latar', 'depan']);
  });

  it('deep link di web tidak pernah dipanggil', () => {
    const cb = vi.fn();
    const off = createWebPlatform().onDeepLink(cb);
    off();
    expect(cb).not.toHaveBeenCalled();
  });

  it('shareText mengunduh Blob dengan nama aman', async () => {
    vi.useFakeTimers();
    const create = vi.fn(() => 'blob:fb');
    const revoke = vi.fn();
    URL.createObjectURL = create;
    URL.revokeObjectURL = revoke;
    let clicked: HTMLAnchorElement | null = null;
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clicked = this;
    });
    await createWebPlatform().shareText('cadangan/fb.json', '{}');
    expect(clicked).not.toBeNull();
    expect(clicked!.download).toBe('cadangan-fb.json');
    expect(clicked!.href).toBe('blob:fb');
    expect(document.querySelector('a[download]')).toBeNull();
    vi.runAllTimers();
    expect(revoke).toHaveBeenCalledWith('blob:fb');
  });
});

describe('pilih berkas audio', () => {
  function captureInput() {
    let input: HTMLInputElement | null = null;
    vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(function (
      this: HTMLInputElement,
    ) {
      input = this;
    });
    return () => input!;
  }

  it('memakai input audio tersembunyi dan mengembalikan berkas pilihan', async () => {
    const getInput = captureInput();
    const promise = pickAudioFileWith(window);
    const input = getInput();
    expect(input.type).toBe('file');
    expect(input.accept).toBe('audio/*');
    const file = new File(['x'], 'lagu.mp3', { type: 'audio/mpeg' });
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    input.dispatchEvent(new Event('change'));
    await expect(promise).resolves.toBe(file);
    expect(document.querySelector('input[type=file]')).toBeNull();
  });

  it('mengembalikan null saat pemain membatalkan', async () => {
    const getInput = captureInput();
    const promise = pickAudioFileWith(window);
    getInput().dispatchEvent(new Event('cancel'));
    await expect(promise).resolves.toBeNull();
  });
});
