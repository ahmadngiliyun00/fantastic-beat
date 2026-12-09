import { CapsuleGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry } from 'three';
import type { CharacterModel } from '../core/render';
import type { CharacterId, QualityLevel } from '../core/types';

// Versi sementara dari T03 agar renderer (T08) bisa dikembangkan paralel. Diganti penuh di T09.
const COLORS: Record<CharacterId, number> = {
  nara: 0x2ee6c5,
  bimo: 0xff6b5a,
  zuzu: 0xc77dff,
  volta: 0xffc53d,
};

export function createCharacterModel(id: CharacterId, _quality: QualityLevel): CharacterModel {
  const group = new Group();
  group.name = `karakter-${id}`;
  const rig = new Group();
  group.add(rig);
  const material = new MeshStandardMaterial({ color: COLORS[id], roughness: 0.6 });
  const bodyGeometry = new CapsuleGeometry(0.35, 0.9, 4, 8);
  const headGeometry = new SphereGeometry(0.28, 12, 10);
  const body = new Mesh(bodyGeometry, material);
  body.position.y = 0.8;
  const head = new Mesh(headGeometry, material);
  head.position.y = 1.65;
  rig.add(body, head);

  let guitar: Group | null = null;
  let bounce = 0;

  return {
    group,
    setGuitar(next) {
      if (guitar) rig.remove(guitar);
      guitar = next;
      next.position.set(0.15, 0.8, 0.35);
      next.rotation.z = -0.6;
      rig.add(next);
    },
    update(dt, beatPhase, intensity) {
      bounce = Math.max(0, bounce - dt * 4);
      rig.position.y = Math.sin(beatPhase * Math.PI * 2) * 0.04 * (0.5 + intensity) + bounce * 0.15;
    },
    react(kind) {
      if (kind === 'kena' || kind === 'tonggak' || kind === 'skill') bounce = 1;
    },
    dispose() {
      bodyGeometry.dispose();
      headGeometry.dispose();
      material.dispose();
    },
  };
}
