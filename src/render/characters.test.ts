import { describe, expect, it } from 'vitest';
import { Box3, Mesh, MeshStandardMaterial, Vector3, type Object3D } from 'three';
import type { CharacterId, GuitarId, QualityLevel } from '../core/types';
import { createCharacterModel, modelStats } from './characters';
import { GLOW_FLAG, createGuitarModel } from './guitars';

const CHARACTER_IDS: CharacterId[] = ['nara', 'bimo', 'zuzu', 'volta'];
const GUITAR_IDS: GuitarId[] = ['komet', 'petir', 'aurora', 'kuasar'];
const QUALITIES: QualityLevel[] = ['rendah', 'sedang', 'tinggi'];
const REACTIONS = ['kena', 'meleset', 'skill', 'tonggak', 'gagal'] as const;

function names(root: Object3D): string[] {
  const list: string[] = [];
  root.traverse((child) => list.push(child.name));
  return list;
}

function isFiniteTree(root: Object3D): boolean {
  let ok = true;
  root.traverse((child) => {
    const values = [
      ...child.position.toArray(),
      ...child.quaternion.toArray(),
      ...child.scale.toArray(),
    ];
    if (values.some((v) => !Number.isFinite(v))) ok = false;
  });
  return ok;
}

function poseSignature(root: Object3D): number[] {
  root.updateMatrixWorld(true);
  const values: number[] = [];
  root.traverse((child) => values.push(...child.matrixWorld.elements));
  return values;
}

function withGuitar(characterId: CharacterId, guitarId: GuitarId, quality: QualityLevel) {
  const model = createCharacterModel(characterId, quality);
  model.setGuitar(createGuitarModel(guitarId, quality));
  return model;
}

describe('anggaran model karakter', () => {
  it.each(CHARACTER_IDS.flatMap((c) => GUITAR_IDS.map((g): [CharacterId, GuitarId] => [c, g])))(
    '%s dengan %s di kualitas rendah di bawah 40 mesh dan 3.000 segitiga',
    (characterId, guitarId) => {
      const model = withGuitar(characterId, guitarId, 'rendah');
      const stats = modelStats(model.group);
      expect(stats.meshes).toBeLessThan(40);
      expect(stats.triangles).toBeLessThan(3000);
      model.dispose();
    },
  );

  it('kualitas lebih tinggi tidak pernah memakai segitiga lebih sedikit', () => {
    for (const id of CHARACTER_IDS) {
      const counts = QUALITIES.map((q) => {
        const model = withGuitar(id, 'aurora', q);
        const { triangles } = modelStats(model.group);
        model.dispose();
        return triangles;
      });
      expect(counts[0]).toBeLessThanOrEqual(counts[1] ?? 0);
      expect(counts[1]).toBeLessThanOrEqual(counts[2] ?? 0);
    }
  });
});

describe('siluet karakter', () => {
  it('Nara punya visor bercahaya dan ransel', () => {
    const list = names(createCharacterModel('nara', 'rendah').group);
    expect(list).toContain('visor');
    expect(list).toContain('ransel');
  });

  it('Bimo punya kacamata pelindung dan pelat jaket', () => {
    const list = names(createCharacterModel('bimo', 'rendah').group);
    expect(list.filter((n) => n.startsWith('lensa-kacamata'))).toHaveLength(2);
    expect(list.filter((n) => n.startsWith('pelat')).length).toBeGreaterThanOrEqual(3);
  });

  it('Zuzu punya tiga mata dan dua antena', () => {
    const list = names(createCharacterModel('zuzu', 'rendah').group);
    expect(list.filter((n) => /^mata-\d$/.test(n))).toHaveLength(3);
    expect(list.filter((n) => /^antena-\d$/.test(n))).toHaveLength(2);
  });

  it('Volta punya dua kumparan petir', () => {
    const list = names(createCharacterModel('volta', 'rendah').group);
    expect(list.filter((n) => /^kumparan-\d$/.test(n))).toHaveLength(2);
  });

  it('ukuran kotak pembatas keempat karakter berbeda satu sama lain', () => {
    const sizes = CHARACTER_IDS.map((id) => {
      const size = new Box3().setFromObject(createCharacterModel(id, 'rendah').group);
      const v = size.getSize(new Vector3());
      return `${v.x.toFixed(2)}x${v.y.toFixed(2)}x${v.z.toFixed(2)}`;
    });
    expect(new Set(sizes).size).toBe(4);
  });
});

describe('gitar di tangan karakter', () => {
  it('setGuitar mengganti gitar lama sehingga hanya ada satu gitar', () => {
    const model = createCharacterModel('nara', 'sedang');
    const first = createGuitarModel('komet', 'sedang');
    const second = createGuitarModel('kuasar', 'sedang');
    model.setGuitar(first);
    model.setGuitar(second);
    const guitars = names(model.group).filter((n) => n.startsWith('gitar-'));
    expect(guitars).toEqual(['gitar-kuasar']);
    expect(first.parent).toBeNull();
  });

  it('gitar yang dilepas kembali ke cahaya dasarnya', () => {
    const model = createCharacterModel('zuzu', 'rendah');
    const kuasar = createGuitarModel('kuasar', 'rendah');
    model.setGuitar(kuasar);
    model.react('skill');
    model.update(0.1, 0, 1);
    const core = kuasar.getObjectByName('inti');
    if (!(core instanceof Mesh) || !(core.material instanceof MeshStandardMaterial)) {
      throw new Error('inti kuasar tidak ada');
    }
    const base = core.material.userData[GLOW_FLAG] as number;
    expect(core.material.emissiveIntensity).not.toBeCloseTo(base, 3);
    model.setGuitar(createGuitarModel('komet', 'rendah'));
    expect(core.material.emissiveIntensity).toBe(base);
  });

  it('tangan kiri berada dekat leher gitar dan tangan kanan dekat badan gitar', () => {
    for (const id of CHARACTER_IDS) {
      const model = withGuitar(id, 'petir', 'rendah');
      model.update(0.016, 0.5, 0);
      model.group.updateMatrixWorld(true);
      const find = (name: string): Vector3 => {
        const obj = model.group.getObjectByName(name);
        if (!obj) throw new Error(`bagian ${name} tidak ada pada ${id}`);
        return obj.getWorldPosition(new Vector3());
      };
      const neck = find('leher');
      const body = find('badan');
      expect(find('tangan-kiri').distanceTo(neck)).toBeLessThan(0.3);
      expect(find('tangan-kanan').distanceTo(body)).toBeLessThan(0.3);
    }
  });
});

describe('animasi karakter', () => {
  it('update dan semua react menghasilkan transformasi yang tetap terhingga', () => {
    for (const id of CHARACTER_IDS) {
      const model = withGuitar(id, 'komet', 'rendah');
      for (const kind of REACTIONS) {
        model.react(kind);
        for (let i = 0; i < 40; i++) model.update(1 / 60, (i % 30) / 30, 0.8);
      }
      model.update(Number.NaN, Number.NaN, Number.NaN);
      model.update(10, 2, 5);
      expect(isFiniteTree(model.group)).toBe(true);
    }
  });

  it('pose berubah mengikuti ketukan', () => {
    const model = withGuitar('zuzu', 'aurora', 'rendah');
    model.update(0.016, 0, 1);
    const onBeat = poseSignature(model.group);
    model.update(0.016, 0.5, 1);
    expect(poseSignature(model.group)).not.toEqual(onBeat);
  });

  it.each(REACTIONS)('react %s mengubah pose dibanding tanpa reaksi', (kind) => {
    const idle = withGuitar('bimo', 'komet', 'rendah');
    const reacting = withGuitar('bimo', 'komet', 'rendah');
    reacting.react(kind);
    for (let i = 0; i < 3; i++) {
      idle.update(0.05, 0.3, 0.5);
      reacting.update(0.05, 0.3, 0.5);
    }
    expect(poseSignature(reacting.group)).not.toEqual(poseSignature(idle.group));
  });

  it('gagal membuat karakter tetap lunglai sampai ada reaksi pulih', () => {
    const model = withGuitar('volta', 'kuasar', 'rendah');
    const upper = model.group.getObjectByName('badan-atas');
    if (!upper) throw new Error('badan-atas tidak ada');
    model.react('gagal');
    for (let i = 0; i < 300; i++) model.update(1 / 60, 0, 0);
    const slumped = upper.rotation.x;
    expect(slumped).toBeGreaterThan(0.3);
    model.react('kena');
    for (let i = 0; i < 300; i++) model.update(1 / 60, 0, 0);
    expect(upper.rotation.x).toBeLessThan(0.05);
  });
});

describe('dispose', () => {
  it('membebaskan semua geometri karakter dan gitar yang terpasang', () => {
    const model = withGuitar('nara', 'aurora', 'rendah');
    let total = 0;
    let disposed = 0;
    const seen = new Set<unknown>();
    model.group.traverse((child) => {
      if (child instanceof Mesh && !seen.has(child.geometry)) {
        seen.add(child.geometry);
        total++;
        child.geometry.addEventListener('dispose', () => disposed++);
      }
    });
    model.dispose();
    expect(total).toBeGreaterThan(0);
    expect(disposed).toBe(total);
  });
});
