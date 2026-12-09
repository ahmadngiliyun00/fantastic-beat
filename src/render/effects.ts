import {
  AdditiveBlending,
  Color,
  CylinderGeometry,
  DoubleSide,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  Vector3,
} from 'three';
import { createRibbonGeometry, setRibbon, zigzag } from './geometry';

/** Kristal kena pecah menjadi paling banyak 6 serpih selama 200 ms (DESIGN.md bagian Gerak). */
export const SHARDS_PER_HIT = 6;
export const SHARD_LIFE_SEC = 0.2;
const SHARD_RADIUS = 0.07;

interface Shard {
  life: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spin: number;
  scale: number;
  color: Color;
}

export interface ShardPool {
  readonly mesh: InstancedMesh;
  /** Serpih heksagon yang terlempar dari titik kena. */
  burst(x: number, y: number, z: number, color: Color): void;
  /** Pengganti serpih saat Kurangi gerakan aktif: satu kristal yang memudar di tempat. */
  ghost(x: number, y: number, z: number, crystalRadius: number, color: Color): void;
  update(dt: number): void;
  dispose(): void;
}

/**
 * Pool serpih dengan kapasitas tetap. Saat penuh, serpih tertua didaur ulang, sehingga
 * akor padat tidak pernah membuat objek baru atau menambah draw call.
 */
export function createShardPool(capacity: number): ShardPool {
  const geometry = new CylinderGeometry(SHARD_RADIUS, SHARD_RADIUS, 0.04, 6);
  const material = new MeshBasicMaterial({
    color: '#FFFFFF',
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const mesh = new InstancedMesh(geometry, material, Math.max(1, capacity));
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.visible = false;
  const shards: Shard[] = [];
  for (let i = 0; i < capacity; i++) {
    shards.push({
      life: 0,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      spin: 0,
      scale: 1,
      color: new Color(),
    });
  }
  let cursor = 0;
  const m = new Matrix4();
  const q = new Quaternion();
  const p = new Vector3();
  const s = new Vector3();
  const axis = new Vector3(0, 1, 0);
  const c = new Color();

  function take(): Shard | null {
    if (shards.length === 0) return null;
    const shard = shards[cursor] as Shard;
    cursor = (cursor + 1) % shards.length;
    return shard;
  }

  return {
    mesh,
    burst(x, y, z, color) {
      for (let i = 0; i < SHARDS_PER_HIT; i++) {
        const shard = take();
        if (!shard) return;
        const a = (i / SHARDS_PER_HIT) * Math.PI * 2 + Math.random() * 0.6;
        const speed = 2.2 + Math.random() * 1.6;
        Object.assign(shard, {
          life: 1,
          x,
          y,
          z,
          vx: Math.cos(a) * speed,
          vy: 1.5 + Math.random() * 2,
          vz: Math.sin(a) * speed * 0.6,
          spin: (Math.random() * 2 - 1) * 12,
          scale: 0.8 + Math.random() * 0.6,
        });
        shard.color.copy(color);
      }
    },
    ghost(x, y, z, crystalRadius, color) {
      const shard = take();
      if (!shard) return;
      Object.assign(shard, { life: 1, x, y, z, vx: 0, vy: 0, vz: 0, spin: 0 });
      shard.scale = crystalRadius / SHARD_RADIUS;
      shard.color.copy(color);
    },
    update(dt) {
      let n = 0;
      for (const shard of shards) {
        if (shard.life <= 0) continue;
        shard.life -= dt / SHARD_LIFE_SEC;
        if (shard.life <= 0) continue;
        shard.x += shard.vx * dt;
        shard.y += shard.vy * dt;
        shard.z += shard.vz * dt;
        shard.vy -= 9 * dt;
        q.setFromAxisAngle(axis, shard.spin * (1 - shard.life));
        p.set(shard.x, shard.y, shard.z);
        s.setScalar(shard.scale * (0.6 + 0.4 * shard.life));
        mesh.setMatrixAt(n, m.compose(p, q, s));
        // Blending aditif: memperkecil warna sama dengan memudarkan.
        mesh.setColorAt(n, c.copy(shard.color).multiplyScalar(shard.life));
        n++;
      }
      mesh.count = n;
      mesh.visible = n > 0;
      if (n > 0) {
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      mesh.dispose();
    },
  };
}

export const CRACK_LIFE_SEC = 0.3;

export interface CrackEffect {
  readonly mesh: Mesh;
  /** Retakan kilat Emas melintang jalur, dipicu saat pengali naik. */
  trigger(fromX: number, toX: number, y: number, z: number): void;
  update(dt: number): void;
  dispose(): void;
}

export function createCrackEffect(): CrackEffect {
  const geometry = createRibbonGeometry(18);
  const base = new Color('#FFC53D');
  const material = new MeshBasicMaterial({
    color: base.clone(),
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    side: DoubleSide,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  let life = 0;
  return {
    mesh,
    trigger(fromX, toX, y, z) {
      setRibbon(geometry, zigzag([fromX, y, z], [toX, y + 0.15, z], 16, 0.22), 0.07);
      life = 1;
      mesh.visible = true;
    },
    update(dt) {
      if (life <= 0) return;
      life = Math.max(0, life - dt / CRACK_LIFE_SEC);
      material.color.copy(base).multiplyScalar(life);
      mesh.visible = life > 0;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
