import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CapsuleGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Quaternion,
  RingGeometry,
  SphereGeometry,
  Vector3,
} from 'three';
import type { Texture } from 'three';
import { createRng } from '../core/rng';
import type { Rng } from '../core/rng';
import type { StageId } from '../core/types';
import type { FrameContext, VisualOptions } from './context';
import {
  createRadialTexture,
  createRibbonGeometry,
  disposeTree,
  setRibbon,
  zigzag,
} from './geometry';
import type { QualityPreset } from './quality';

export interface Stage {
  readonly id: StageId;
  readonly group: Group;
  /** Warna kabut jalur, sama dengan warna cakrawala supaya nada muncul dari kejauhan dengan halus. */
  readonly fogColor: Color;
  update(ctx: FrameContext, visual: VisualOptions): void;
  /** Kilatan area besar (sambaran kilat, skill). Pemanggil sudah mendapat izin pembatas kilatan. */
  skyFlash(strength: number): void;
  dispose(): void;
}

export const STAGE_NAMES: Readonly<Record<StageId, string>> = {
  'orbit-neon': 'Orbit Neon',
  'planet-xylo': 'Planet Xylo',
  'badai-listrik': 'Badai Listrik',
};

/** Lama kilatan langit, detik. Pendek supaya satu kilatan tidak menumpuk dengan berikutnya. */
const SKY_FLASH_DECAY = 0.16;
/** Puncak kilatan langit. Cukup terasa tanpa membuat seluruh layar putih. */
const SKY_FLASH_PEAK = 0.3;
const SKY_RADIUS = 220;

interface SkyColors {
  top: string;
  horizon: string;
  bottom: string;
}

/** Kubah langit bergradasi. Satu draw call, tanpa tekstur. */
function createSkyDome(colors: SkyColors, segments: number): Mesh {
  const geometry = new SphereGeometry(SKY_RADIUS, segments, Math.max(8, segments / 2));
  const top = new Color(colors.top);
  const horizon = new Color(colors.horizon);
  const bottom = new Color(colors.bottom);
  const pos = geometry.getAttribute('position');
  const cols = new Float32Array(pos.count * 3);
  const c = new Color();
  for (let i = 0; i < pos.count; i++) {
    const h = pos.getY(i) / SKY_RADIUS;
    if (h >= 0) c.copy(horizon).lerp(top, Math.pow(h, 0.6));
    else c.copy(horizon).lerp(bottom, Math.min(1, -h * 3));
    cols.set([c.r, c.g, c.b], i * 3);
  }
  geometry.setAttribute('color', new BufferAttribute(cols, 3));
  const material = new MeshBasicMaterial({
    vertexColors: true,
    side: BackSide,
    fog: false,
    depthWrite: false,
  });
  const mesh = new Mesh(geometry, material);
  mesh.renderOrder = -10;
  return mesh;
}

/**
 * Lapisan kilatan langit: kubah aditif yang hanya terlihat selama kilatan, sehingga tidak
 * menambah draw call di luar kilatan.
 */
function createFlashDome(color: string): { mesh: Mesh; set(intensity: number): void } {
  const material = new MeshBasicMaterial({
    color,
    side: BackSide,
    fog: false,
    depthWrite: false,
    transparent: true,
    blending: AdditiveBlending,
  });
  const base = new Color(color);
  const mesh = new Mesh(new SphereGeometry(SKY_RADIUS * 0.98, 16, 8), material);
  mesh.renderOrder = -9;
  mesh.visible = false;
  return {
    mesh,
    set(intensity) {
      mesh.visible = intensity > 0.01;
      material.color.copy(base).multiplyScalar(intensity);
    },
  };
}

/** Bola dengan bayangan palsu dari warna verteks, supaya tidak butuh lampu. */
function createShadedSphere(
  radius: number,
  segments: number,
  lit: string,
  dark: string,
  lightDir: Vector3,
): Mesh {
  const geometry = new SphereGeometry(radius, segments, Math.max(8, Math.round(segments * 0.75)));
  const normals = geometry.getAttribute('normal');
  const cols = new Float32Array(normals.count * 3);
  const a = new Color(dark);
  const b = new Color(lit);
  const c = new Color();
  const n = new Vector3();
  const dir = lightDir.clone().normalize();
  for (let i = 0; i < normals.count; i++) {
    n.set(normals.getX(i), normals.getY(i), normals.getZ(i));
    const k = Math.max(0, n.dot(dir));
    c.copy(a).lerp(b, Math.pow(k, 0.8));
    cols.set([c.r, c.g, c.b], i * 3);
  }
  geometry.setAttribute('color', new BufferAttribute(cols, 3));
  return new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true, fog: false }));
}

function createStars(count: number, rng: Rng, color: string, minY: number): Points {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const u = rng.next() * Math.PI * 2;
    const y = minY + rng.next() * (1 - minY);
    const r = Math.sqrt(1 - y * y);
    const d = 170 + rng.next() * 30;
    positions.set([Math.cos(u) * r * d, y * d, Math.sin(u) * r * d], i * 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  const material = new PointsMaterial({
    color,
    size: 2,
    sizeAttenuation: false,
    fog: false,
    transparent: true,
    depthWrite: false,
  });
  return new Points(geometry, material);
}

function createGlowPlane(texture: Texture | null, color: string, size: number): Mesh {
  const material = new MeshBasicMaterial({
    color,
    map: texture,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  return new Mesh(new PlaneGeometry(size, size), material);
}

/** Kurva denyut ketukan: 1 tepat di ketukan, turun cepat sesudahnya. */
function beatKick(beatPhase: number): number {
  const k = 1 - Math.min(1, Math.max(0, beatPhase));
  return k * k * k;
}

interface StageParts {
  group: Group;
  fogColor: Color;
  update(ctx: FrameContext, visual: VisualOptions, motionTime: number, motionDt: number): void;
  flashColor: string;
}

function buildOrbitNeon(preset: QualityPreset, rng: Rng, glow: Texture | null): StageParts {
  const group = new Group();
  group.add(
    createSkyDome({ top: '#0A0F2C', horizon: '#20164A', bottom: '#070B1A' }, preset.sphereSegments),
  );

  const stars = createStars(preset.stars, rng, '#D6E4FF', -0.15);
  group.add(stars);
  const starMaterial = stars.material as PointsMaterial;

  const nebulae = new Group();
  const nebulaSpecs: Array<[string, number, number, number, number]> = [
    ['#5B32C8', -60, 30, -170, 120],
    ['#1C5FD0', 50, 18, -175, 100],
    ['#178C7C', 10, 55, -180, 90],
  ];
  const nebulaMaterials: MeshBasicMaterial[] = [];
  const nebulaBase: Color[] = [];
  for (const [color, x, y, z, size] of nebulaSpecs) {
    const plane = createGlowPlane(glow, color, size);
    plane.position.set(x, y, z);
    nebulae.add(plane);
    nebulaMaterials.push(plane.material as MeshBasicMaterial);
    nebulaBase.push(new Color(color));
  }
  group.add(nebulae);

  const planet = new Group();
  const light = new Vector3(1, 0.6, 0.8);
  planet.add(createShadedSphere(14, preset.sphereSegments, '#7A5BD6', '#140E30', light));
  const ringMaterial = new MeshBasicMaterial({
    color: '#9C86E8',
    side: DoubleSide,
    transparent: true,
    opacity: 0.5,
    fog: false,
    depthWrite: false,
  });
  const ring = new Mesh(new RingGeometry(19, 28, preset.sphereSegments * 2), ringMaterial);
  ring.rotation.x = -Math.PI / 2.4;
  planet.add(ring);
  planet.position.set(-42, 22, -120);
  planet.rotation.z = 0.35;
  group.add(planet);

  const moon = createShadedSphere(5, preset.sphereSegments, '#5FD3C2', '#0B1F2A', light);
  moon.position.set(48, 34, -140);
  group.add(moon);

  return {
    group,
    fogColor: new Color('#20164A'),
    flashColor: '#8FA8FF',
    update(ctx, visual, motionTime, motionDt) {
      const kick = beatKick(ctx.pulse.beatPhase);
      starMaterial.size = 2 + 1.6 * kick * ctx.pulse.energy;
      starMaterial.opacity = 0.7 + 0.3 * ctx.pulse.energy;
      const glowLevel = 0.35 + 0.45 * ctx.pulse.energy + 0.2 * kick * ctx.pulse.energy;
      nebulaMaterials.forEach((m, i) =>
        m.color.copy(nebulaBase[i] as Color).multiplyScalar(glowLevel),
      );
      ringMaterial.opacity = 0.4 + 0.25 * ctx.pulse.energy;
      if (!visual.reducedMotion) {
        stars.rotation.y += motionDt * 0.004;
        planet.rotation.y = motionTime * 0.05;
        moon.position.x = 48 + Math.sin(motionTime * 0.03) * 6;
      }
    },
  };
}

function buildPlanetXylo(preset: QualityPreset, rng: Rng, glow: Texture | null): StageParts {
  const group = new Group();
  group.add(
    createSkyDome({ top: '#120A2E', horizon: '#4A2766', bottom: '#0B0716' }, preset.sphereSegments),
  );
  group.add(createStars(Math.round(preset.stars * 0.5), rng, '#E8DDFF', 0.15));

  const ground = new Mesh(
    new CircleGeometry(200, preset.sphereSegments * 2),
    new MeshBasicMaterial({ color: '#150F2C', fog: false }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.8;
  group.add(ground);

  const light = new Vector3(-0.8, 0.4, 1);
  const bigMoon = createShadedSphere(11, preset.sphereSegments, '#D9CCFF', '#2A1F55', light);
  bigMoon.position.set(36, 40, -150);
  const smallMoon = createShadedSphere(4.5, preset.sphereSegments, '#8EF0DD', '#123533', light);
  smallMoon.position.set(-30, 52, -160);
  group.add(bigMoon, smallMoon);

  const halo = createGlowPlane(glow, '#6E4BB8', 70);
  halo.position.set(36, 40, -152);
  group.add(halo);
  const haloMaterial = halo.material as MeshBasicMaterial;
  const haloBase = new Color('#6E4BB8');

  // Kristal raksasa di kiri, kanan, dan jauh di belakang; koridor jalur dibiarkan kosong.
  const spireMaterial = new MeshBasicMaterial({ color: '#FFFFFF', fog: false });
  const spires = new InstancedMesh(new ConeGeometry(1, 1, 6), spireMaterial, preset.spires);
  const spireColors = ['#3B2A6B', '#22507A', '#5B3C8F', '#2C6E78'].map((c) => new Color(c));
  const m = new Matrix4();
  const q = new Quaternion();
  const s = new Vector3();
  const p = new Vector3();
  const up = new Vector3(0, 1, 0);
  for (let i = 0; i < preset.spires; i++) {
    const side = rng.next() < 0.5 ? -1 : 1;
    const far = rng.next() < 0.3;
    const x = far ? (rng.next() * 2 - 1) * 70 : side * (9 + rng.next() * 45);
    const z = far ? -70 - rng.next() * 60 : -8 - rng.next() * 90;
    const h = 3 + rng.next() * (far ? 22 : 14);
    const w = 0.6 + rng.next() * 1.8;
    p.set(x, -0.8 + h / 2, z);
    q.setFromAxisAngle(up, rng.next() * Math.PI);
    s.set(w, h, w);
    spires.setMatrixAt(i, m.compose(p, q, s));
    spires.setColorAt(i, rng.pick(spireColors));
  }
  group.add(spires);

  // Siluet penonton alien di bukit kejauhan, ujung antenanya menyala mengikuti energi.
  const audienceCount = preset.audience;
  const bodies = new InstancedMesh(
    new CapsuleGeometry(0.45, 0.8, 2, 6),
    new MeshBasicMaterial({ color: '#0C0A1E', fog: false }),
    audienceCount,
  );
  const tipMaterial = new MeshBasicMaterial({
    color: '#9FF5E6',
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  const tips = new InstancedMesh(new SphereGeometry(0.16, 6, 4), tipMaterial, audienceCount);
  const crowd: Array<{ x: number; z: number; y: number; phase: number; scale: number }> = [];
  for (let i = 0; i < audienceCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    crowd.push({
      x: side * (8 + rng.next() * 26),
      z: -26 - rng.next() * 30,
      y: 0.2 + rng.next() * 1.5,
      phase: rng.next(),
      scale: 0.8 + rng.next() * 0.5,
    });
  }
  const identity = new Quaternion();
  const placeCrowd = (bounce: number, energy: number): void => {
    crowd.forEach((a, i) => {
      const jump = bounce * energy * (0.5 + a.phase) * 0.6;
      p.set(a.x, a.y + jump, a.z);
      s.setScalar(a.scale);
      bodies.setMatrixAt(i, m.compose(p, identity, s));
      p.set(a.x, a.y + jump + 1.15 * a.scale, a.z);
      tips.setMatrixAt(i, m.compose(p, identity, s));
    });
    bodies.instanceMatrix.needsUpdate = true;
    tips.instanceMatrix.needsUpdate = true;
  };
  placeCrowd(0, 0);
  bodies.computeBoundingSphere();
  tips.computeBoundingSphere();
  // Penonton bergerak tiap frame, jadi batas bola statis bisa salah dan memotong instans.
  bodies.frustumCulled = false;
  tips.frustumCulled = false;
  group.add(bodies, tips);

  const tipBase = new Color('#9FF5E6');
  return {
    group,
    fogColor: new Color('#4A2766'),
    flashColor: '#B9A4FF',
    update(ctx, visual, motionTime) {
      const kick = beatKick(ctx.pulse.beatPhase);
      const energy = ctx.pulse.energy;
      spireMaterial.color.setScalar(0.7 + 0.3 * energy * (0.4 + 0.6 * kick));
      haloMaterial.color.copy(haloBase).multiplyScalar(0.3 + 0.4 * energy);
      tipMaterial.color.copy(tipBase).multiplyScalar(0.35 + 0.65 * energy * (0.5 + 0.5 * kick));
      if (!visual.reducedMotion) {
        placeCrowd(Math.sin(Math.min(1, ctx.pulse.beatPhase) * Math.PI), energy);
        smallMoon.position.x = -30 + Math.sin(motionTime * 0.02) * 8;
      }
    },
  };
}

function buildBadaiListrik(
  preset: QualityPreset,
  rng: Rng,
): StageParts & {
  strike(kind: 'besar' | 'tipis'): void;
} {
  const group = new Group();
  group.add(
    createSkyDome({ top: '#060914', horizon: '#1C2744', bottom: '#04060D' }, preset.sphereSegments),
  );

  const cloudMaterial = new MeshBasicMaterial({ color: '#FFFFFF', fog: false });
  const clouds = new InstancedMesh(new IcosahedronGeometry(1, 1), cloudMaterial, preset.clouds);
  const cloudColors = ['#161D33', '#1D2640', '#232E4C', '#2A3554'].map((c) => new Color(c));
  const cloudData: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number }> =
    [];
  for (let i = 0; i < preset.clouds; i++) {
    cloudData.push({
      x: (rng.next() * 2 - 1) * 110,
      y: 16 + rng.next() * 22,
      z: -25 - rng.next() * 140,
      sx: 10 + rng.next() * 16,
      sy: 2.5 + rng.next() * 3,
      sz: 7 + rng.next() * 9,
    });
    clouds.setColorAt(i, rng.pick(cloudColors));
  }
  const m = new Matrix4();
  const q = new Quaternion();
  const s = new Vector3();
  const p = new Vector3();
  const placeClouds = (drift: number): void => {
    cloudData.forEach((c, i) => {
      const x = ((((c.x + drift + 120) % 240) + 240) % 240) - 120;
      p.set(x, c.y, c.z);
      s.set(c.sx, c.sy, c.sz);
      clouds.setMatrixAt(i, m.compose(p, q, s));
    });
    clouds.instanceMatrix.needsUpdate = true;
  };
  placeClouds(0);
  clouds.frustumCulled = false;
  group.add(clouds);

  const boltMaterial = new MeshBasicMaterial({
    color: '#CFE2FF',
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    side: DoubleSide,
    fog: false,
  });
  const boltGeometry = createRibbonGeometry(16);
  const bolt = new Mesh(boltGeometry, boltMaterial);
  bolt.frustumCulled = false;
  bolt.visible = false;
  group.add(bolt);
  const boltBase = new Color('#CFE2FF');
  let boltLife = 0;
  let cloudFlash = 0;

  return {
    group,
    fogColor: new Color('#1C2744'),
    flashColor: '#7FA0E0',
    strike(kind) {
      const x = (rng.next() * 2 - 1) * 60;
      const z = -90 - rng.next() * 50;
      const points = zigzag([x, 34, z], [x + (rng.next() * 2 - 1) * 14, -0.5, z], 14, 3.2, () =>
        rng.next(),
      );
      setRibbon(boltGeometry, points, kind === 'besar' ? 0.9 : 0.25);
      boltLife = 1;
      bolt.visible = true;
      if (kind === 'besar') cloudFlash = 1;
    },
    update(ctx, visual, motionTime) {
      if (boltLife > 0) {
        boltLife = Math.max(0, boltLife - ctx.dt / 0.14);
        boltMaterial.color.copy(boltBase).multiplyScalar(boltLife);
        bolt.visible = boltLife > 0;
      }
      cloudFlash = Math.max(0, cloudFlash - ctx.dt / SKY_FLASH_DECAY);
      const energy = ctx.pulse.energy;
      cloudMaterial.color.setScalar(Math.min(1, 0.55 + 0.25 * energy + 0.45 * cloudFlash));
      if (!visual.reducedMotion) placeClouds(motionTime * 1.5);
    },
  };
}

/**
 * Membangun panggung. Panggung bereaksi pada energi musik dan fase ketukan; gerak latar
 * (rotasi, awan, penonton) berhenti saat Kurangi gerakan aktif.
 */
export function createStage(id: StageId, preset: QualityPreset, seed = 7): Stage {
  const rng = createRng(seed);
  const glow = createRadialTexture(64);
  const storm = id === 'badai-listrik' ? buildBadaiListrik(preset, rng) : null;
  const parts =
    storm ??
    (id === 'planet-xylo' ? buildPlanetXylo(preset, rng, glow) : buildOrbitNeon(preset, rng, glow));
  const flash = createFlashDome(parts.flashColor);
  parts.group.add(flash.mesh);
  parts.group.name = `panggung-${id}`;

  let motionTime = 0;
  let flashLevel = 0;

  return {
    id,
    group: parts.group,
    fogColor: parts.fogColor,
    update(ctx, visual) {
      const motionDt = visual.reducedMotion ? 0 : ctx.dt;
      motionTime += motionDt;

      if (storm && ctx.pulse.newBeat && !visual.reducedMotion) {
        // Kilat mengikuti ketukan: lebih sering saat energi tinggi, selalu di awal birama yang keras.
        const want =
          (ctx.pulse.newBar && ctx.pulse.energy > 0.35) ||
          rng.next() < 0.15 + 0.45 * ctx.pulse.energy;
        if (want) {
          if (visual.flashes) {
            if (ctx.requestFlash()) {
              storm.strike('besar');
              flashLevel = Math.max(flashLevel, SKY_FLASH_PEAK);
            }
          } else if (ctx.pulse.newBar) {
            storm.strike('tipis');
          }
        }
      }

      flashLevel = Math.max(0, flashLevel - ctx.dt * (SKY_FLASH_PEAK / SKY_FLASH_DECAY));
      flash.set(flashLevel);
      parts.update(ctx, visual, motionTime, motionDt);
    },
    skyFlash(strength) {
      flashLevel = Math.max(flashLevel, Math.min(1, strength) * SKY_FLASH_PEAK);
    },
    dispose() {
      disposeTree(parts.group);
      glow?.dispose();
    },
  };
}
