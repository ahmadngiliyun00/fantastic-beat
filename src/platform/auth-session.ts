import { registerPlugin } from '@capacitor/core';

/**
 * Plugin iOS milik aplikasi (ios/App/App/AuthSessionPlugin.swift) untuk login OAuth lewat
 * ASWebAuthenticationSession. `url` berisi tautan balik bila login selesai, `cancelled` bila
 * pemain menutup jendela login.
 */
export interface AuthSessionPlugin {
  start(options: {
    url: string;
    callbackScheme: string;
  }): Promise<{ url?: string; cancelled?: boolean }>;
}

export const AuthSession = registerPlugin<AuthSessionPlugin>('AuthSession');
