import { describe, expect, it, vi } from 'vitest';
import { audioSessionTypeFor, isMobileBrowser, isWebUrl, toPlatformOs } from './detect';
import { sanitizeFilename, textMimeType } from './files';
import { createDeepLinkFilter, createListenerSet, DEEP_LINK_DEDUPE_MS } from './listeners';

describe('deteksi platform', () => {
  it('memetakan platform Capacitor ke os kontrak', () => {
    expect(toPlatformOs('ios')).toBe('ios');
    expect(toPlatformOs('android')).toBe('android');
    expect(toPlatformOs('web')).toBe('web');
    expect(toPlatformOs('electron')).toBe('web');
  });

  it('mengenali HP, tablet, dan iPad yang mengaku Macintosh', () => {
    const android = 'Mozilla/5.0 (Linux; Android 16; Pixel 10 Pro) Mobile Safari/537.36';
    const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_5 like Mac OS X) Mobile/15E148';
    const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 15_0) Safari/605.1.15';
    expect(isMobileBrowser({ userAgent: android, maxTouchPoints: 5 })).toBe(true);
    expect(isMobileBrowser({ userAgent: iphone, maxTouchPoints: 5 })).toBe(true);
    expect(isMobileBrowser({ userAgent: mac, maxTouchPoints: 5 })).toBe(true);
    expect(isMobileBrowser({ userAgent: mac, maxTouchPoints: 0 })).toBe(false);
    expect(isMobileBrowser({ userAgent: 'Windows NT 10.0', maxTouchPoints: 10 })).toBe(false);
  });

  it('hanya http dan https yang dianggap tautan web', () => {
    expect(isWebUrl('https://open.spotify.com/track/abc')).toBe(true);
    expect(isWebUrl('HTTP://example.com')).toBe(true);
    expect(isWebUrl('spotify:track:abc')).toBe(false);
    expect(isWebUrl('fantasticbeat://spotify-callback')).toBe(false);
    expect(isWebUrl('javascript:alert(1)')).toBe(false);
  });

  it('mode mandiri memakai playback dan mode campur memakai ambient', () => {
    expect(audioSessionTypeFor('mandiri')).toBe('playback');
    expect(audioSessionTypeFor('campur')).toBe('ambient');
  });
});

describe('nama berkas', () => {
  it('membuang garis miring, karakter kendali, dan titik di depan', () => {
    expect(sanitizeFilename('../../etc/passwd')).toBe('-etc-passwd');
    expect(sanitizeFilename('a/b\\c:d.json')).toBe('a-b-c-d.json');
    expect(sanitizeFilename('lagu\u0000\u001f baru.json')).toBe('lagu baru.json');
    expect(sanitizeFilename('.tersembunyi')).toBe('tersembunyi');
  });

  it('memakai nama cadangan bila hasilnya kosong', () => {
    expect(sanitizeFilename('   ')).toBe('fantastic-beat.txt');
    expect(sanitizeFilename('...')).toBe('fantastic-beat.txt');
  });

  it('memotong nama panjang tanpa membuang ekstensi', () => {
    const name = sanitizeFilename(`${'x'.repeat(300)}.json`);
    expect(name.length).toBe(120);
    expect(name.endsWith('.json')).toBe(true);
  });

  it('memilih tipe MIME dari ekstensi', () => {
    expect(textMimeType('cadangan.JSON')).toBe('application/json');
    expect(textMimeType('catatan.txt')).toBe('text/plain');
  });
});

describe('pendengar', () => {
  it('mengirim ke semua pendengar walau satu galat, lalu bisa berhenti berlangganan', () => {
    const set = createListenerSet<number>();
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const seen: number[] = [];
    set.add(() => {
      throw new Error('rusak');
    });
    const off = set.add((v) => seen.push(v));
    set.emit(1);
    off();
    set.emit(2);
    expect(seen).toEqual([1]);
    expect(set.size).toBe(1);
    expect(err).toHaveBeenCalledTimes(2);
    err.mockRestore();
  });

  it('membuang deep link yang sama dalam jeda dedupe saja', () => {
    let t = 0;
    const accept = createDeepLinkFilter(() => t);
    expect(accept('fantasticbeat://spotify-callback?code=a')).toBe(true);
    t = 100;
    expect(accept('fantasticbeat://spotify-callback?code=a')).toBe(false);
    expect(accept('fantasticbeat://spotify-callback?code=b')).toBe(true);
    t += DEEP_LINK_DEDUPE_MS;
    expect(accept('fantasticbeat://spotify-callback?code=b')).toBe(true);
  });
});
