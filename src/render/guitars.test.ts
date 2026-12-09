import { describe, expect, it } from 'vitest';
import { Box3, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import type { GuitarId } from '../core/types';
import { GLOW_FLAG, createGuitarModel, disposeGuitarModel } from './guitars';
import { modelStats } from './characters';

const GUITAR_IDS: GuitarId[] = ['komet', 'petir', 'aurora', 'kuasar'];

function bodyOf(id: GuitarId): Mesh {
  const body = createGuitarModel(id, 'sedang').getObjectByName('badan');
  if (!(body instanceof Mesh)) throw new Error(`badan ${id} tidak ada`);
  return body;
}

describe('createGuitarModel', () => {
  it.each(GUITAR_IDS)('%s punya badan, leher, kepala, dan senar', (id) => {
    const guitar = createGuitarModel(id, 'rendah');
    expect(guitar.name).toBe(`gitar-${id}`);
    for (const part of ['badan', 'leher', 'kepala', 'senar']) {
      expect(guitar.getObjectByName(part)).toBeDefined();
    }
  });

  it('bentuk badan keempat gitar berbeda', () => {
    const signatures = GUITAR_IDS.map((id) => {
      const geometry = bodyOf(id).geometry;
      geometry.computeBoundingBox();
      const size = (geometry.boundingBox ?? new Box3()).getSize(new Vector3());
      const vertices = geometry.getAttribute('position').count;
      return `${size.x.toFixed(2)}x${size.y.toFixed(2)}:${vertices}`;
    });
    expect(new Set(signatures).size).toBe(4);
  });

  it('Aurora punya garis bercahaya dan Kuasar punya inti bercahaya', () => {
    const aurora = createGuitarModel('aurora', 'rendah');
    const kuasar = createGuitarModel('kuasar', 'rendah');
    const glows = (mesh: unknown): boolean =>
      mesh instanceof Mesh &&
      mesh.material instanceof MeshStandardMaterial &&
      typeof mesh.material.userData[GLOW_FLAG] === 'number';
    expect(glows(aurora.getObjectByName('garis-cahaya-1'))).toBe(true);
    expect(glows(aurora.getObjectByName('garis-cahaya-2'))).toBe(true);
    expect(glows(kuasar.getObjectByName('inti'))).toBe(true);
  });

  it('kualitas rendah memakai segitiga paling sedikit', () => {
    for (const id of GUITAR_IDS) {
      const low = modelStats(createGuitarModel(id, 'rendah')).triangles;
      const high = modelStats(createGuitarModel(id, 'tinggi')).triangles;
      expect(low).toBeLessThanOrEqual(high);
      expect(modelStats(createGuitarModel(id, 'rendah')).meshes).toBeLessThanOrEqual(8);
    }
  });

  it('disposeGuitarModel membebaskan semua geometri', () => {
    const guitar = createGuitarModel('kuasar', 'tinggi');
    let total = 0;
    let disposed = 0;
    guitar.traverse((child) => {
      if (child instanceof Mesh) {
        total++;
        child.geometry.addEventListener('dispose', () => disposed++);
      }
    });
    disposeGuitarModel(guitar);
    expect(disposed).toBe(total);
  });
});
