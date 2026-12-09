import { Capacitor } from '@capacitor/core';
import type { PlatformService } from '../core/services';
import { capacitorDeps, createNativePlatform } from './native';
import { registerServiceWorker } from './sw';
import { createWebPlatform } from './web';

export function createPlatformService(): PlatformService {
  if (Capacitor.isNativePlatform()) return createNativePlatform(capacitorDeps());
  void registerServiceWorker();
  return createWebPlatform();
}
