import { BoxGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import type { GuitarId, QualityLevel } from '../core/types';

// Versi sementara dari T03 agar renderer (T08) bisa dikembangkan paralel. Diganti penuh di T09.
const COLORS: Record<GuitarId, number> = {
  komet: 0x4da8ff,
  petir: 0xffc53d,
  aurora: 0x2ee6c5,
  kuasar: 0xc77dff,
};

export function createGuitarModel(id: GuitarId, _quality: QualityLevel): Group {
  const group = new Group();
  group.name = `gitar-${id}`;
  const material = new MeshStandardMaterial({ color: COLORS[id], roughness: 0.4 });
  const body = new Mesh(new BoxGeometry(0.45, 0.32, 0.08), material);
  const neck = new Mesh(new BoxGeometry(0.7, 0.06, 0.05), material);
  neck.position.x = 0.55;
  group.add(body, neck);
  return group;
}
