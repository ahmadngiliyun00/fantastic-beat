import {
  BoxGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
  type Object3D,
} from 'three';
import type { CharacterModel } from '../core/render';
import type { CharacterId, QualityLevel } from '../core/types';
import { GLOW_FLAG, GUITAR_FRET_POINT, GUITAR_STRUM_POINT, disposeObjectTree } from './guitars';

type ReactionKind = Parameters<CharacterModel['react']>[0];
type Vec3 = readonly [number, number, number];

interface Detail {
  sphereW: number;
  sphereH: number;
  radial: number;
  coilSegments: number;
}

const DETAIL: Record<QualityLevel, Detail> = {
  rendah: { sphereW: 8, sphereH: 6, radial: 6, coilSegments: 36 },
  sedang: { sphereW: 12, sphereH: 9, radial: 8, coilSegments: 64 },
  tinggi: { sphereW: 18, sphereH: 13, radial: 12, coilSegments: 96 },
};

/** Jumlah mesh dan segitiga di bawah sebuah objek, dipakai untuk memeriksa anggaran model. */
export function modelStats(root: Object3D): { meshes: number; triangles: number } {
  let meshes = 0;
  let triangles = 0;
  root.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    meshes++;
    const geometry = child.geometry as BufferGeometry;
    const index = geometry.getIndex();
    triangles += (index ? index.count : geometry.getAttribute('position').count) / 3;
  });
  return { meshes, triangles };
}

// ───────────────────────────── perakit bagian ─────────────────────────────

interface Kit {
  detail: Detail;
  solid(color: string): MeshStandardMaterial;
  glow(color: string, intensity: number): MeshStandardMaterial;
  add(
    parent: Object3D,
    name: string,
    geometry: BufferGeometry,
    material: Material,
    position: Vec3,
    rotation?: Vec3,
    scale?: Vec3,
  ): Mesh;
  sphere(radius: number, half?: boolean): SphereGeometry;
  cylinder(top: number, bottom: number, height: number, radial?: number): CylinderGeometry;
}

function createKit(detail: Detail): Kit {
  // Material warna sama dipakai bersama agar jumlah material dan perpindahan state GPU kecil.
  const solids = new Map<string, MeshStandardMaterial>();
  return {
    detail,
    solid(color) {
      const cached = solids.get(color);
      if (cached) return cached;
      const material = new MeshStandardMaterial({
        color,
        roughness: 0.6,
        metalness: 0.15,
        flatShading: true,
      });
      solids.set(color, material);
      return material;
    },
    glow(color, intensity) {
      const material = new MeshStandardMaterial({
        color,
        emissive: new Color(color),
        emissiveIntensity: intensity,
        roughness: 0.3,
        flatShading: true,
      });
      material.userData[GLOW_FLAG] = intensity;
      return material;
    },
    add(parent, name, geometry, material, position, rotation, scale) {
      const mesh = new Mesh(geometry, material);
      mesh.name = name;
      mesh.position.set(...position);
      if (rotation) mesh.rotation.set(...rotation);
      if (scale) mesh.scale.set(...scale);
      parent.add(mesh);
      return mesh;
    },
    sphere(radius, half = false) {
      return half
        ? new SphereGeometry(
            radius,
            detail.sphereW,
            Math.ceil(detail.sphereH / 2),
            0,
            Math.PI * 2,
            0,
            Math.PI / 2,
          )
        : new SphereGeometry(radius, detail.sphereW, detail.sphereH);
    },
    cylinder(top, bottom, height, radial) {
      return new CylinderGeometry(top, bottom, height, radial ?? detail.radial);
    },
  };
}

// ───────────────────────────── kerangka bersama ─────────────────────────────

interface Rig {
  root: Group;
  /** Seluruh tubuh: lompat, putar, dan turun saat lunglai. */
  body: Group;
  /** Badan atas berporos di pinggul: condong ke depan dan ke belakang. */
  upper: Group;
  head: Group;
  legLeft: Group;
  legRight: Group;
  mount: Group;
}

interface Spec {
  hipY: number;
  legX: number;
  neckY: number;
  shoulderX: number;
  shoulderY: number;
  armRadius: number;
  armRadial?: number;
  armColor: string;
  handRadius: number;
  handColor: string;
  handBox?: boolean;
  mountPosition: Vec3;
  mountRotationZ: number;
  guitarScale: number;
}

interface Extras {
  /** Animasi khusus karakter, dipanggil tiap frame setelah pose dasar. */
  animate?(time: number, pulse: number, intensity: number): void;
}

function createRig(id: CharacterId, spec: Spec): Rig {
  const root = new Group();
  root.name = `karakter-${id}`;
  const body = new Group();
  body.name = 'tubuh';
  const upper = new Group();
  upper.name = 'badan-atas';
  upper.position.y = spec.hipY;
  const head = new Group();
  head.name = 'kepala-poros';
  head.position.y = spec.neckY;
  const legLeft = new Group();
  legLeft.name = 'kaki-kiri-poros';
  legLeft.position.set(spec.legX, spec.hipY, 0);
  const legRight = new Group();
  legRight.name = 'kaki-kanan-poros';
  legRight.position.set(-spec.legX, spec.hipY, 0);
  const mount = new Group();
  mount.name = 'pegangan-gitar';
  mount.position.set(...spec.mountPosition);
  mount.rotation.z = spec.mountRotationZ;
  mount.scale.setScalar(spec.guitarScale);

  upper.add(head, mount);
  body.add(upper, legLeft, legRight);
  root.add(body);
  return { root, body, upper, head, legLeft, legRight, mount };
}

interface Arm {
  pivot: Group;
  limb: Mesh;
  hand: Mesh;
}

// Lengan dibentuk ulang tiap frame dari bahu ke titik pegangan gitar, sehingga tangan
// selalu menempel di gitar apa pun pose dan ukuran gitarnya.
function createArm(kit: Kit, rig: Rig, spec: Spec, side: 'kiri' | 'kanan'): Arm {
  const pivot = new Group();
  pivot.name = `lengan-${side}-poros`;
  const x = side === 'kiri' ? spec.shoulderX : -spec.shoulderX;
  pivot.position.set(x, spec.shoulderY, 0);
  rig.upper.add(pivot);

  const geometry = kit.cylinder(spec.armRadius, spec.armRadius * 0.85, 1, spec.armRadial);
  geometry.translate(0, -0.5, 0);
  const limb = kit.add(pivot, `lengan-${side}`, geometry, kit.solid(spec.armColor), [0, 0, 0]);
  const handGeometry = spec.handBox
    ? new BoxGeometry(spec.handRadius * 2, spec.handRadius * 2, spec.handRadius * 2)
    : kit.sphere(spec.handRadius);
  const hand = kit.add(
    pivot,
    `tangan-${side}`,
    handGeometry,
    kit.solid(spec.handColor),
    [0, -1, 0],
  );
  return { pivot, limb, hand };
}

const DOWN = new Vector3(0, -1, 0);
const scratchTarget = new Vector3();

function aimArm(arm: Arm, target: Vector3): void {
  scratchTarget.copy(target).sub(arm.pivot.position);
  const length = Math.max(scratchTarget.length(), 0.05);
  arm.pivot.quaternion.setFromUnitVectors(DOWN, scratchTarget.divideScalar(length));
  arm.limb.scale.y = length;
  arm.hand.position.y = -length;
}

function addLeg(
  kit: Kit,
  pivot: Group,
  side: string,
  spec: Spec,
  leg: { top: number; bottom: number; color: string; radial?: number },
  foot: { geometry: BufferGeometry; color: string; scale?: Vec3 },
): void {
  const footHeight = 0.07;
  const length = spec.hipY - footHeight;
  kit.add(
    pivot,
    `kaki-${side}`,
    kit.cylinder(leg.top, leg.bottom, length, leg.radial),
    kit.solid(leg.color),
    [0, -length / 2, 0],
  );
  kit.add(
    pivot,
    `telapak-${side}`,
    foot.geometry,
    kit.solid(foot.color),
    [0, -spec.hipY + footHeight, 0.04],
    undefined,
    foot.scale,
  );
}

// ───────────────────────────── empat karakter ─────────────────────────────

const NARA: Spec = {
  hipY: 0.8,
  legX: 0.12,
  neckY: 0.66,
  shoulderX: 0.3,
  shoulderY: 0.52,
  armRadius: 0.075,
  armColor: '#C9D4E8',
  handRadius: 0.07,
  handColor: '#5A6A91',
  mountPosition: [-0.06, 0.2, 0.34],
  mountRotationZ: 0.5,
  guitarScale: 1,
};

function buildNara(kit: Kit, rig: Rig): Extras {
  const suit = '#EAF2FF';
  const trim = '#5A6A91';
  const visorGlow = kit.glow('#2EE6C5', 1.1);
  for (const [pivot, side] of [
    [rig.legLeft, 'kiri'],
    [rig.legRight, 'kanan'],
  ] as const) {
    addLeg(
      kit,
      pivot,
      side,
      NARA,
      { top: 0.1, bottom: 0.09, color: suit },
      {
        geometry: new BoxGeometry(0.17, 0.14, 0.26),
        color: trim,
      },
    );
  }
  const u = rig.upper;
  kit.add(u, 'baju', kit.cylinder(0.27, 0.23, 0.62), kit.solid(suit), [0, 0.31, 0]);
  kit.add(
    u,
    'panel-dada',
    new BoxGeometry(0.16, 0.1, 0.03),
    kit.glow('#2EE6C5', 0.9),
    [0.06, 0.42, 0.25],
  );
  kit.add(u, 'ransel', new BoxGeometry(0.42, 0.52, 0.2), kit.solid('#C9D4E8'), [0, 0.36, -0.3]);
  kit.add(
    u,
    'antena-ransel',
    kit.cylinder(0.012, 0.012, 0.32, 4),
    kit.solid(trim),
    [0.14, 0.76, -0.33],
  );
  kit.add(u, 'lampu-ransel', kit.sphere(0.035), kit.glow('#FFC53D', 1.2), [0.14, 0.93, -0.33]);
  kit.add(u, 'kerah', kit.cylinder(0.2, 0.23, 0.07), kit.solid(trim), [0, 0.64, 0]);
  kit.add(rig.head, 'helm', kit.sphere(0.28), kit.solid(suit), [0, 0.25, 0]);
  kit.add(
    rig.head,
    'visor',
    kit.sphere(0.22),
    visorGlow,
    [0, 0.25, 0.17],
    undefined,
    [1.05, 0.72, 0.62],
  );
  return {};
}

const BIMO: Spec = {
  hipY: 0.74,
  legX: 0.15,
  neckY: 0.66,
  shoulderX: 0.38,
  shoulderY: 0.5,
  armRadius: 0.088,
  armColor: '#FF8A4C',
  handRadius: 0.08,
  handColor: '#2A2F3F',
  mountPosition: [-0.06, 0.18, 0.36],
  mountRotationZ: 0.45,
  guitarScale: 1,
};

function buildBimo(kit: Kit, rig: Rig): Extras {
  const jacket = '#FF8A4C';
  const plate = '#8D9BBB';
  const dark = '#2A2F3F';
  const skin = '#C68A5E';
  for (const [pivot, side] of [
    [rig.legLeft, 'kiri'],
    [rig.legRight, 'kanan'],
  ] as const) {
    addLeg(
      kit,
      pivot,
      side,
      BIMO,
      { top: 0.12, bottom: 0.11, color: '#3A4466' },
      {
        geometry: new BoxGeometry(0.21, 0.16, 0.3),
        color: dark,
      },
    );
  }
  const u = rig.upper;
  kit.add(u, 'jaket', new BoxGeometry(0.64, 0.62, 0.38), kit.solid(jacket), [0, 0.33, 0]);
  kit.add(u, 'pelat-dada', new BoxGeometry(0.42, 0.22, 0.06), kit.solid(plate), [0, 0.46, 0.2]);
  kit.add(u, 'pelat-perut', new BoxGeometry(0.34, 0.12, 0.05), kit.solid(plate), [0, 0.2, 0.2]);
  kit.add(
    u,
    'pelat-bahu-kiri',
    new BoxGeometry(0.26, 0.1, 0.36),
    kit.solid(plate),
    [0.37, 0.62, 0],
    [0, 0, -0.3],
  );
  kit.add(
    u,
    'pelat-bahu-kanan',
    new BoxGeometry(0.26, 0.1, 0.36),
    kit.solid(plate),
    [-0.37, 0.62, 0],
    [0, 0, 0.3],
  );
  kit.add(u, 'sabuk', new BoxGeometry(0.66, 0.08, 0.4), kit.solid(dark), [0, 0.04, 0]);
  kit.add(
    u,
    'kunci-gagang',
    new BoxGeometry(0.04, 0.22, 0.03),
    kit.solid('#C9D4E8'),
    [0.25, -0.04, 0.22],
    [0, 0, 0.2],
  );
  kit.add(
    u,
    'kunci-kepala',
    new BoxGeometry(0.09, 0.06, 0.03),
    kit.solid('#C9D4E8'),
    [0.27, -0.16, 0.22],
    [0, 0, 0.2],
  );
  const h = rig.head;
  kit.add(h, 'leher-tubuh', kit.cylinder(0.08, 0.09, 0.1), kit.solid(skin), [0, 0.03, 0]);
  kit.add(h, 'wajah', kit.sphere(0.21), kit.solid(skin), [0, 0.22, 0], undefined, [1, 1.05, 1]);
  kit.add(h, 'topi', kit.sphere(0.222, true), kit.solid(dark), [0, 0.25, 0]);
  kit.add(
    h,
    'tali-kacamata',
    new TorusGeometry(0.218, 0.022, 3, kit.detail.sphereW),
    kit.solid(dark),
    [0, 0.3, 0],
    [Math.PI / 2, 0, 0],
  );
  const lens = kit.glow('#FFC53D', 0.9);
  kit.add(
    h,
    'lensa-kacamata-1',
    kit.cylinder(0.062, 0.062, 0.05),
    lens,
    [0.085, 0.31, 0.19],
    [Math.PI / 2, 0, 0],
  );
  kit.add(
    h,
    'lensa-kacamata-2',
    kit.cylinder(0.062, 0.062, 0.05),
    lens,
    [-0.085, 0.31, 0.19],
    [Math.PI / 2, 0, 0],
  );
  return {};
}

const ZUZU: Spec = {
  hipY: 0.42,
  legX: 0.13,
  neckY: 0.6,
  shoulderX: 0.3,
  shoulderY: 0.4,
  armRadius: 0.05,
  armColor: '#C77DFF',
  handRadius: 0.06,
  handColor: '#7CF2B0',
  mountPosition: [-0.04, 0.2, 0.38],
  mountRotationZ: 0.5,
  guitarScale: 0.85,
};

function buildZuzu(kit: Kit, rig: Rig): Extras {
  const skin = '#C77DFF';
  const mint = '#7CF2B0';
  for (const [pivot, side] of [
    [rig.legLeft, 'kiri'],
    [rig.legRight, 'kanan'],
  ] as const) {
    addLeg(
      kit,
      pivot,
      side,
      ZUZU,
      { top: 0.075, bottom: 0.07, color: skin },
      {
        geometry: kit.sphere(0.1),
        color: mint,
        scale: [1, 0.55, 1.4],
      },
    );
  }
  const u = rig.upper;
  kit.add(
    u,
    'badan-bulat',
    kit.sphere(0.33),
    kit.solid(skin),
    [0, 0.28, 0],
    undefined,
    [1, 1.1, 0.9],
  );
  kit.add(
    u,
    'perut',
    kit.sphere(0.22),
    kit.solid('#B8F7D4'),
    [0, 0.24, 0.15],
    undefined,
    [1, 1.1, 0.7],
  );
  const h = rig.head;
  kit.add(
    h,
    'kepala-alien',
    kit.sphere(0.3),
    kit.solid(skin),
    [0, 0.24, 0],
    undefined,
    [1.1, 0.95, 1],
  );
  const white = kit.solid('#F4F7FF');
  const pupil = kit.solid('#070B1A');
  const eyes: Array<{ at: Vec3; r: number }> = [
    { at: [0, 0.37, 0.24], r: 0.085 },
    { at: [-0.13, 0.21, 0.26], r: 0.07 },
    { at: [0.13, 0.21, 0.26], r: 0.07 },
  ];
  eyes.forEach(({ at, r }, i) => {
    kit.add(h, `mata-${i + 1}`, kit.sphere(r), white, at);
    kit.add(h, `pupil-${i + 1}`, kit.sphere(r * 0.45), pupil, [at[0], at[1], at[2] + r * 0.75]);
  });
  kit.add(h, 'mulut', new BoxGeometry(0.1, 0.022, 0.02), pupil, [0, 0.09, 0.27]);

  const antennaGlow = kit.glow(mint, 1.2);
  const antennas = [-1, 1].map((sideSign, i) => {
    const pivot = new Group();
    pivot.name = `antena-${i + 1}`;
    pivot.position.set(sideSign * 0.12, 0.48, 0);
    pivot.rotation.z = -sideSign * 0.3;
    h.add(pivot);
    kit.add(
      pivot,
      `tangkai-antena-${i + 1}`,
      kit.cylinder(0.014, 0.02, 0.3, 5),
      kit.solid(skin),
      [0, 0.15, 0],
    );
    kit.add(pivot, `bola-antena-${i + 1}`, kit.sphere(0.05), antennaGlow, [0, 0.32, 0]);
    return { pivot, sideSign };
  });
  return {
    animate(time, pulse, intensity) {
      for (const { pivot, sideSign } of antennas) {
        // Dua antena bergoyang berlawanan fase supaya terlihat hidup walau musik tenang.
        pivot.rotation.z = -sideSign * (0.3 + 0.12 * pulse * (0.4 + intensity));
        pivot.rotation.x = Math.sin(time * 3 + sideSign) * 0.12;
      }
    },
  };
}

const VOLTA: Spec = {
  hipY: 0.82,
  legX: 0.15,
  neckY: 0.68,
  shoulderX: 0.36,
  shoulderY: 0.54,
  armRadius: 0.07,
  armRadial: 4,
  armColor: '#9AA8C7',
  handRadius: 0.065,
  handColor: '#2A2F3F',
  handBox: true,
  mountPosition: [-0.06, 0.22, 0.34],
  mountRotationZ: 0.45,
  guitarScale: 1,
};

function helixCurve(radius: number, height: number, turns: number): CatmullRomCurve3 {
  const points: Vector3[] = [];
  const steps = turns * 8;
  for (let i = 0; i <= steps; i++) {
    const a = (i / 8) * Math.PI * 2;
    points.push(
      new Vector3(Math.cos(a) * radius, (i / steps) * height - height / 2, Math.sin(a) * radius),
    );
  }
  return new CatmullRomCurve3(points);
}

function buildVolta(kit: Kit, rig: Rig): Extras {
  const metal = '#9AA8C7';
  const dark = '#2A2F3F';
  const spark = kit.glow('#FFC53D', 1.3);
  for (const [pivot, side] of [
    [rig.legLeft, 'kiri'],
    [rig.legRight, 'kanan'],
  ] as const) {
    addLeg(
      kit,
      pivot,
      side,
      VOLTA,
      { top: 0.08, bottom: 0.08, color: metal, radial: 4 },
      {
        geometry: new BoxGeometry(0.2, 0.12, 0.3),
        color: dark,
      },
    );
  }
  const u = rig.upper;
  kit.add(u, 'dada-robot', new BoxGeometry(0.58, 0.66, 0.38), kit.solid(metal), [0, 0.36, 0]);
  kit.add(u, 'panel-robot', new BoxGeometry(0.36, 0.3, 0.04), kit.solid('#24304F'), [0, 0.42, 0.2]);
  kit.add(
    u,
    'inti-robot',
    kit.cylinder(0.08, 0.08, 0.03, 6),
    spark,
    [0, 0.42, 0.225],
    [Math.PI / 2, 0, 0],
  );

  const coils: Mesh[] = [];
  [-1, 1].forEach((sideSign, i) => {
    // Kumparan di bahu, di luar lebar kepala, supaya tidak tertutup kepala dari arah kamera.
    const x = sideSign * 0.36;
    kit.add(u, `dudukan-kumparan-${i + 1}`, kit.cylinder(0.08, 0.1, 0.08), kit.solid(dark), [
      x,
      0.72,
      -0.04,
    ]);
    const coil = kit.add(
      u,
      `kumparan-${i + 1}`,
      new TubeGeometry(helixCurve(0.06, 0.3, 4), kit.detail.coilSegments, 0.013, 3, false),
      spark,
      [x, 0.91, -0.04],
    );
    coils.push(coil);
    kit.add(u, `ujung-kumparan-${i + 1}`, kit.sphere(0.045), spark, [x, 1.1, -0.04]);
  });

  const h = rig.head;
  kit.add(h, 'leher-robot', kit.cylinder(0.06, 0.07, 0.1, 6), kit.solid(dark), [0, 0.03, 0]);
  kit.add(h, 'kepala-robot', new BoxGeometry(0.42, 0.3, 0.34), kit.solid(metal), [0, 0.22, 0]);
  kit.add(h, 'visor-robot', new BoxGeometry(0.32, 0.07, 0.02), spark, [0, 0.25, 0.175]);
  kit.add(
    h,
    'baut-kiri',
    kit.cylinder(0.05, 0.05, 0.04, 6),
    kit.solid(dark),
    [0.23, 0.22, 0],
    [0, 0, Math.PI / 2],
  );
  kit.add(
    h,
    'baut-kanan',
    kit.cylinder(0.05, 0.05, 0.04, 6),
    kit.solid(dark),
    [-0.23, 0.22, 0],
    [0, 0, Math.PI / 2],
  );
  return {
    animate(time, pulse, intensity) {
      for (const coil of coils) coil.rotation.y = time * (1.5 + 4 * intensity) + pulse * 0.4;
    },
  };
}

const BUILDERS: Record<CharacterId, { spec: Spec; build: (kit: Kit, rig: Rig) => Extras }> = {
  nara: { spec: NARA, build: buildNara },
  bimo: { spec: BIMO, build: buildBimo },
  zuzu: { spec: ZUZU, build: buildZuzu },
  volta: { spec: VOLTA, build: buildVolta },
};

// ───────────────────────────── animasi ─────────────────────────────

const REACTION_DURATION: Record<ReactionKind, number> = {
  kena: 0.25,
  meleset: 0.45,
  skill: 1.1,
  tonggak: 0.8,
  gagal: 0,
};

/** Langkah waktu terbesar per frame, agar tab yang lama tertidur tidak membuat lompatan pose. */
const MAX_DT = 0.1;

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function collectGlow(root: Object3D): Array<{ material: MeshStandardMaterial; base: number }> {
  const found = new Map<MeshStandardMaterial, number>();
  root.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    const material = child.material as Material;
    if (material instanceof MeshStandardMaterial) {
      const base = material.userData[GLOW_FLAG] as unknown;
      if (typeof base === 'number') found.set(material, base);
    }
  });
  return [...found].map(([material, base]) => ({ material, base }));
}

export function createCharacterModel(id: CharacterId, quality: QualityLevel): CharacterModel {
  const { spec, build } = BUILDERS[id];
  const kit = createKit(DETAIL[quality]);
  const rig = createRig(id, spec);
  const extras = build(kit, rig);
  const armLeft = createArm(kit, rig, spec, 'kiri');
  const armRight = createArm(kit, rig, spec, 'kanan');

  const fretLocal = new Vector3(GUITAR_FRET_POINT.x, GUITAR_FRET_POINT.y, GUITAR_FRET_POINT.z);
  const strumLocal = new Vector3();
  const target = new Vector3();

  let guitar: Group | null = null;
  let glowMaterials = collectGlow(rig.root);
  let time = 0;
  let reaction: ReactionKind | null = null;
  let reactionElapsed = 0;
  let slumpTarget = 0;
  let slump = 0;

  function reactionProgress(): number {
    if (!reaction) return 1;
    const duration = REACTION_DURATION[reaction];
    return duration > 0 ? clamp01(reactionElapsed / duration) : 1;
  }

  function applyPose(beatPhase: number, intensity: number): void {
    // pulse bernilai 1 tepat di ketukan dan 0 di tengah ketukan.
    const pulse = 0.5 + 0.5 * Math.cos(beatPhase * Math.PI * 2);
    const swing = Math.sin(beatPhase * Math.PI * 2);
    const energy = 0.35 + 0.65 * intensity;
    const u = reactionProgress();
    const arc = reaction ? Math.sin(Math.PI * u) : 0;
    const fade = reaction ? 1 - u : 0;

    let jump = 0;
    let spin = 0;
    let lean = 0.04 * pulse * energy;
    let raise = 0;
    let shake = 0;
    let glowBoost = 0.35 * pulse * intensity;

    switch (reaction) {
      case 'kena':
        jump = 0.035 * arc;
        glowBoost += 0.6 * fade;
        break;
      case 'meleset':
        lean -= 0.12 * fade;
        shake = 0.18 * Math.sin(u * Math.PI * 4) * fade;
        glowBoost -= 0.6 * fade;
        break;
      case 'skill':
        jump = 0.28 * arc;
        spin = Math.PI * 2 * (u * u * (3 - 2 * u));
        glowBoost += 1.6 * fade;
        break;
      case 'tonggak':
        jump = 0.1 * arc;
        raise = 0.55 * arc;
        glowBoost += 0.9 * fade;
        break;
      default:
        break;
    }

    rig.body.position.y = 0.025 * pulse * energy + jump - 0.1 * slump;
    rig.body.rotation.y = spin;
    rig.upper.rotation.x = lean + 0.5 * slump;
    rig.upper.rotation.z = 0.03 * swing * energy;
    rig.head.rotation.x = 0.12 * pulse * energy + 0.35 * slump;
    rig.head.rotation.z = shake;
    // Satu kaki mengetuk lantai mengikuti ketukan, kaki lain menjadi tumpuan.
    rig.legLeft.rotation.x = -0.18 * pulse * intensity * (1 - slump);
    rig.legRight.rotation.x = 0;
    rig.mount.rotation.z = spec.mountRotationZ + raise - 0.4 * slump;
    rig.mount.updateMatrix();

    strumLocal.set(
      GUITAR_STRUM_POINT.x,
      GUITAR_STRUM_POINT.y + 0.06 * swing * energy * (1 - slump),
      GUITAR_STRUM_POINT.z,
    );
    aimArm(armRight, target.copy(strumLocal).applyMatrix4(rig.mount.matrix));
    aimArm(armLeft, target.copy(fretLocal).applyMatrix4(rig.mount.matrix));

    extras.animate?.(time, pulse, intensity * (1 - slump));

    const glowScale = Math.max(0.15, 1 + glowBoost - 0.7 * slump);
    for (const { material, base } of glowMaterials) material.emissiveIntensity = base * glowScale;
  }

  applyPose(0, 0);

  return {
    group: rig.root,
    setGuitar(next) {
      if (guitar === next) return;
      // Gitar lama dikembalikan ke cahaya dasarnya karena bisa dipakai lagi di layar lain.
      for (const { material, base } of glowMaterials) material.emissiveIntensity = base;
      if (guitar) rig.mount.remove(guitar);
      guitar = next;
      next.position.set(0, 0, 0);
      next.rotation.set(0, 0, 0);
      next.scale.setScalar(1);
      rig.mount.add(next);
      glowMaterials = collectGlow(rig.root);
    },
    update(dt, beatPhase, intensity) {
      const step = Math.min(Math.max(finiteOr(dt, 0), 0), MAX_DT);
      const phase = finiteOr(beatPhase, 0);
      time += step;
      if (reaction) {
        reactionElapsed += step;
        if (REACTION_DURATION[reaction] > 0 && reactionElapsed >= REACTION_DURATION[reaction]) {
          reaction = null;
        }
      }
      slump += (slumpTarget - slump) * Math.min(1, step * 4);
      applyPose(phase - Math.floor(phase), clamp01(finiteOr(intensity, 0)));
    },
    react(kind) {
      if (kind === 'gagal') {
        slumpTarget = 1;
        reaction = null;
        return;
      }
      // Kena, skill, dan tonggak menandakan permainan berlanjut, misalnya setelah checkpoint.
      if (kind !== 'meleset') slumpTarget = 0;
      // Kena beruntun tidak boleh memotong animasi skill atau tonggak yang lebih penting.
      if (kind === 'kena' && (reaction === 'skill' || reaction === 'tonggak')) return;
      reaction = kind;
      reactionElapsed = 0;
    },
    dispose() {
      // Gitar yang sedang terpasang ikut dibebaskan; gitar yang sudah dilepas lewat setGuitar
      // tetap milik pemanggil.
      disposeObjectTree(rig.root);
      rig.root.removeFromParent();
    },
  };
}
