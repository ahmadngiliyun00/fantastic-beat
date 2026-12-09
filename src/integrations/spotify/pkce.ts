import { AUTHORIZE_URL, NATIVE_REDIRECT_URI, SCOPES } from './config';

export type RandomFill = (bytes: Uint8Array<ArrayBuffer>) => Uint8Array<ArrayBuffer>;

const cryptoFill: RandomFill = (bytes) => globalThis.crypto.getRandomValues(bytes);

/** 48 oktet acak menjadi 64 karakter base64url, panjang yang dipakai tutorial Spotify. */
const VERIFIER_BYTES = 48;
const STATE_BYTES = 16;

export function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// Base64url dari oktet acak dipilih ketimbang memilih karakter dengan modulo, supaya tidak ada bias.
export function generateVerifier(fill: RandomFill = cryptoFill): string {
  return base64UrlEncode(fill(new Uint8Array(VERIFIER_BYTES)));
}

export function generateState(fill: RandomFill = cryptoFill): string {
  return base64UrlEncode(fill(new Uint8Array(STATE_BYTES)));
}

export async function challengeFromVerifier(verifier: string): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(verifier),
  );
  return base64UrlEncode(new Uint8Array(digest));
}

export function buildAuthorizeUrl(p: {
  clientId: string;
  redirectUri: string;
  state: string;
  challenge: string;
}): string {
  const params = new URLSearchParams({
    client_id: p.clientId,
    response_type: 'code',
    redirect_uri: p.redirectUri,
    scope: SCOPES.join(' '),
    state: p.state,
    code_challenge_method: 'S256',
    code_challenge: p.challenge,
  });
  return `${AUTHORIZE_URL}?${params.toString()}`;
}

export type CallbackParams = { code: string; state: string } | { error: string; state: string };

function isLoopback(host: string): boolean {
  return host === '127.0.0.1' || host === '[::1]';
}

/** Spotify menerima port loopback apa pun dalam permintaan PKCE selama path sama (05 bagian 2.7). */
function sameRedirectTarget(url: URL, expected: URL): boolean {
  if (url.protocol !== expected.protocol || url.pathname !== expected.pathname) return false;
  if (url.host === expected.host) return true;
  return isLoopback(url.hostname) && isLoopback(expected.hostname);
}

/**
 * Mengurai URL callback login. null bila URL bukan callback milik aplikasi ini, sehingga kode dari
 * alamat lain tidak pernah ditukar.
 */
export function parseCallback(rawUrl: string, webRedirectUri: string): CallbackParams | null {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }
  const isNative = rawUrl.startsWith(`${NATIVE_REDIRECT_URI}?`) || rawUrl === NATIVE_REDIRECT_URI;
  if (!isNative) {
    let expected: URL;
    try {
      expected = new URL(webRedirectUri);
    } catch {
      return null;
    }
    if (!sameRedirectTarget(url, expected)) return null;
  }
  const state = url.searchParams.get('state') ?? '';
  const error = url.searchParams.get('error');
  if (error !== null) return { error, state };
  const code = url.searchParams.get('code');
  if (code === null || code === '') return null;
  return { code, state };
}
