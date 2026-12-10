import { createContext } from 'preact';
import { useContext } from 'preact/hooks';
import type { Services } from '../core/services';
import type { GameController } from './GameController';

export interface AppContext {
  services: Services;
  controller: GameController;
}

export const AppContextValue = createContext<AppContext | null>(null);

export function useApp(): AppContext {
  const ctx = useContext(AppContextValue);
  if (!ctx) throw new Error('useApp dipakai di luar App.');
  return ctx;
}

export function useServices(): Services {
  return useApp().services;
}

export function useController(): GameController {
  return useApp().controller;
}
