import type { GameRenderer, SceneSpec } from '../core/services';

// Membangun scene 3D mahal, jadi layar yang berurutan dengan scene sama tidak membangunnya ulang.
let lastKey = '';

export function sceneKey(spec: SceneSpec): string {
  if (spec.kind === 'menu') return `menu:${spec.stage}:${spec.mood}`;
  if (spec.kind === 'loadout') {
    return `loadout:${spec.stage}:${spec.loadout.characterId}:${spec.loadout.guitarId}`;
  }
  return `permainan:${spec.chart.meta.songId}:${spec.chart.meta.difficulty}:${spec.noteSpeed}`;
}

/** Memasang scene. Scene permainan selalu dibangun ulang karena membawa chart baru. */
export function showScene(renderer: GameRenderer, spec: SceneSpec): void {
  const key = sceneKey(spec);
  if (key === lastKey && spec.kind !== 'permainan') return;
  lastKey = key;
  renderer.setScene(spec);
}

/** Dipakai tes agar keadaan antar-tes tidak bocor. */
export function resetSceneCache(): void {
  lastKey = '';
}
