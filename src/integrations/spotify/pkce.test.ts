import { describe, expect, it } from 'vitest';
import {
  base64UrlEncode,
  buildAuthorizeUrl,
  challengeFromVerifier,
  generateState,
  generateVerifier,
  parseCallback,
} from './pkce';
import { NATIVE_REDIRECT_URI, SCOPES } from './config';

// Vektor uji RFC 7636 Lampiran B.
const RFC_OCTETS = [
  116, 24, 223, 180, 151, 153, 224, 37, 79, 250, 96, 125, 216, 173, 187, 186, 22, 212, 37, 77, 105,
  214, 191, 240, 91, 88, 5, 88, 83, 132, 141, 121,
];
const RFC_VERIFIER = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
const RFC_CHALLENGE = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM';

describe('PKCE', () => {
  it('base64url oktet RFC 7636 menghasilkan verifier contoh', () => {
    expect(base64UrlEncode(new Uint8Array(RFC_OCTETS))).toBe(RFC_VERIFIER);
  });

  it('challenge S256 dari verifier RFC 7636 sama dengan contoh', async () => {
    expect(await challengeFromVerifier(RFC_VERIFIER)).toBe(RFC_CHALLENGE);
  });

  it('verifier memakai sumber acak yang diberikan dan hanya karakter unreserved', () => {
    const calls: number[] = [];
    const fill = (bytes: Uint8Array<ArrayBuffer>): Uint8Array<ArrayBuffer> => {
      calls.push(bytes.length);
      bytes.set(RFC_OCTETS.concat(RFC_OCTETS).slice(0, bytes.length));
      return bytes;
    };
    const verifier = generateVerifier(fill);
    expect(calls).toEqual([48]);
    expect(verifier).toHaveLength(64);
    expect(verifier).toMatch(/^[A-Za-z0-9\-._~]{43,128}$/);
  });

  it('verifier dan state berbeda tiap pemanggilan dengan crypto bawaan', () => {
    expect(generateVerifier()).not.toBe(generateVerifier());
    expect(generateState()).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(generateState()).not.toBe(generateState());
  });

  it('URL otorisasi memuat semua parameter wajib', () => {
    const url = new URL(
      buildAuthorizeUrl({
        clientId: 'abc',
        redirectUri: NATIVE_REDIRECT_URI,
        state: 'st',
        challenge: RFC_CHALLENGE,
      }),
    );
    expect(url.origin + url.pathname).toBe('https://accounts.spotify.com/authorize');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      client_id: 'abc',
      response_type: 'code',
      redirect_uri: 'fantasticbeat://spotify-callback',
      scope: SCOPES.join(' '),
      state: 'st',
      code_challenge_method: 'S256',
      code_challenge: RFC_CHALLENGE,
    });
  });

  it('scope persis enam yang didokumentasikan', () => {
    expect(SCOPES.join(' ')).toBe(
      'user-read-playback-state user-modify-playback-state streaming user-library-read playlist-read-private playlist-read-collaborative',
    );
  });
});

describe('parseCallback', () => {
  const web = 'https://ahmadngiliyun00.github.io/fantastic-beat/';

  it('mengenali redirect web dengan code dan state', () => {
    expect(parseCallback(`${web}?code=K&state=S`, web)).toEqual({ code: 'K', state: 'S' });
  });

  it('mengenali deep link native', () => {
    expect(parseCallback('fantasticbeat://spotify-callback?code=K&state=S', web)).toEqual({
      code: 'K',
      state: 'S',
    });
  });

  it('mengenali galat dari Spotify', () => {
    expect(parseCallback(`${web}?error=access_denied&state=S`, web)).toEqual({
      error: 'access_denied',
      state: 'S',
    });
  });

  it('mengabaikan URL yang bukan callback', () => {
    expect(parseCallback(web, web)).toBeNull();
    expect(parseCallback(`${web}?foo=1`, web)).toBeNull();
    expect(parseCallback('https://jahat.example/fantastic-beat/?code=K&state=S', web)).toBeNull();
    expect(parseCallback(`${web}lain?code=K&state=S`, web)).toBeNull();
    expect(parseCallback('fantasticbeat://lain?code=K&state=S', web)).toBeNull();
    expect(parseCallback('bukan url', web)).toBeNull();
  });

  it('menerima port loopback lain selama path sama', () => {
    expect(
      parseCallback('http://127.0.0.1:4173/?code=K&state=S', 'http://127.0.0.1:5173/'),
    ).toEqual({ code: 'K', state: 'S' });
  });
});
