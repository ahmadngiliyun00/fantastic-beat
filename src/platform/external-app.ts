import { registerPlugin } from '@capacitor/core';

/**
 * Plugin native kecil milik aplikasi (android/.../ExternalAppPlugin.java dan
 * ios/App/App/ExternalAppPlugin.swift). Dipakai untuk memeriksa dan membuka
 * aplikasi lain lewat skema URL, misalnya spotify:, karena @capacitor/app-launcher
 * tidak termasuk dependensi proyek.
 */
export interface ExternalAppPlugin {
  canOpenUrl(options: { url: string }): Promise<{ value: boolean }>;
  openUrl(options: { url: string }): Promise<{ completed: boolean }>;
}

export const ExternalApp = registerPlugin<ExternalAppPlugin>('ExternalApp');
