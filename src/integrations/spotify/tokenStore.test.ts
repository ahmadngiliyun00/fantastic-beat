import { describe, expect, it } from 'vitest';
import { PKCE_KEY, TOKEN_KEY } from './config';
import { createPkceStore, createTokenStore, memoryStorage } from './tokenStore';

describe('tokenStore', () => {
  it('menyimpan, membaca, dan menghapus token', () => {
    const storage = memoryStorage();
    const store = createTokenStore(storage);
    expect(store.load()).toBeNull();
    const token = { accessToken: 'A', refreshToken: 'R', expiresAt: 1000, scope: 'streaming' };
    store.save(token);
    expect(JSON.parse(storage.getItem(TOKEN_KEY) ?? '')).toEqual(token);
    expect(store.load()).toEqual(token);
    store.clear();
    expect(storage.getItem(TOKEN_KEY)).toBeNull();
  });

  it('isi rusak dianggap tidak ada dan dibuang', () => {
    const storage = memoryStorage();
    storage.setItem(TOKEN_KEY, '{bukan json');
    expect(createTokenStore(storage).load()).toBeNull();
    storage.setItem(TOKEN_KEY, JSON.stringify({ accessToken: 1 }));
    expect(createTokenStore(storage).load()).toBeNull();
    expect(storage.getItem(TOKEN_KEY)).toBeNull();
  });
});

describe('pkceStore', () => {
  it('take membaca lalu langsung menghapus', () => {
    const storage = memoryStorage();
    const store = createPkceStore(storage);
    store.save({ verifier: 'V', state: 'S', redirectUri: 'u', createdAt: 5 });
    expect(store.take()).toEqual({ verifier: 'V', state: 'S', redirectUri: 'u', createdAt: 5 });
    expect(storage.getItem(PKCE_KEY)).toBeNull();
    expect(store.take()).toBeNull();
  });

  it('isi rusak menghasilkan null dan ikut terhapus', () => {
    const storage = memoryStorage();
    storage.setItem(PKCE_KEY, JSON.stringify({ verifier: 'V' }));
    expect(createPkceStore(storage).take()).toBeNull();
    expect(storage.getItem(PKCE_KEY)).toBeNull();
  });
});
