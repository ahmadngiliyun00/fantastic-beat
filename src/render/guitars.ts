import {
  BoxGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Shape,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
  type Object3D,
} from 'three';
import type { GuitarId, QualityLevel } from '../core/types';

// Warna sama dengan GuitarInfo.colors di src/game/loadout.ts. Disalin, bukan diimpor, supaya
// renderer tidak bergantung pada modul game (aturan ketergantungan 04-ARSITEKTUR.md bagian 1).
const GUITAR_COLORS: Record<GuitarId, { body: string; accent: string }> = {
  komet: { body: '#4DA8FF', accent: '#EAF2FF' },
  petir: { body: '#FFC53D', accent: '#24304F' },
  aurora: { body: '#1C8F86', accent: '#2EE6C5' },
  kuasar: { body: '#5B3FB8', accent: '#FFC53D' },
};

const NECK_COLOR = '#1A2238';
const BODY_DEPTH = 0.07;
const NECK_START_X = 0.16;
const NECK_END_X = 0.74;
const NECK_WIDTH = 0.06;
const NECK_DEPTH = 0.035;

/**
 * Titik pegangan di ruang lokal gitar, sama untuk semua gitar karena leher dan badan
 * selalu ditaruh di koordinat yang sama. Leher menghadap +x, muka gitar menghadap +z.
 */
export const GUITAR_STRUM_POINT = { x: 0.02, y: -0.03, z: 0.07 } as const;
export const GUITAR_FRET_POINT = { x: 0.56, y: 0.0, z: 0.05 } as const;

/** Penanda di userData material yang boleh dinaikkan cahayanya oleh animasi karakter. */
export const GLOW_FLAG = 'fbGlow';

interface Detail {
  curveSegments: number;
  bevel: boolean;
  tubeSegments: number;
  radialSegments: number;
}

const DETAIL: Record<QualityLevel, Detail> = {
  rendah: { curveSegments: 3, bevel: false, tubeSegments: 10, radialSegments: 3 },
  sedang: { curveSegments: 6, bevel: true, tubeSegments: 20, radialSegments: 4 },
  tinggi: { curveSegments: 10, bevel: true, tubeSegments: 32, radialSegments: 6 },
};

function solid(color: string): MeshStandardMaterial {
  return new MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.25, flatShading: true });
}

function glow(color: string, intensity: number): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    color,
    emissive: new Color(color),
    emissiveIntensity: intensity,
    roughness: 0.3,
    flatShading: true,
  });
  material.userData[GLOW_FLAG] = intensity;
  return material;
}

function extrudeBody(shape: Shape, detail: Detail): ExtrudeGeometry {
  const geometry = new ExtrudeGeometry(shape, {
    depth: BODY_DEPTH,
    curveSegments: detail.curveSegments,
    bevelEnabled: detail.bevel,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
  });
  geometry.translate(0, 0, -BODY_DEPTH / 2);
  return geometry;
}

// Badan bulat di sisi leher, lalu dua ekor menyapu ke belakang dengan celah di antaranya:
// siluet komet yang melaju ke arah leher.
function kometShape(): Shape {
  const s = new Shape();
  s.moveTo(0.1, 0.173);
  s.absarc(0, 0, 0.2, Math.PI / 3, -Math.PI / 3, true);
  s.quadraticCurveTo(-0.12, -0.24, -0.44, -0.14);
  s.quadraticCurveTo(-0.3, -0.07, -0.25, -0.01);
  s.quadraticCurveTo(-0.32, 0.04, -0.52, 0.08);
  s.quadraticCurveTo(-0.18, 0.26, 0.1, 0.173);
  return s;
}

// Tepi atas dan bawah sama-sama patah zig-zag, tanpa satu pun lengkung.
function petirShape(): Shape {
  const points: Array<[number, number]> = [
    [0.18, 0.08],
    [0.06, 0.21],
    [-0.08, 0.12],
    [-0.2, 0.25],
    [-0.38, 0.07],
    [-0.26, 0.0],
    [-0.44, -0.18],
    [-0.17, -0.11],
    [-0.06, -0.23],
    [0.18, -0.08],
  ];
  const s = new Shape();
  const [first, ...rest] = points;
  if (first) s.moveTo(first[0], first[1]);
  for (const [x, y] of rest) s.lineTo(x, y);
  s.closePath();
  return s;
}

// Lengkung halus asimetris seperti tirai cahaya yang berkibar.
function auroraShape(): Shape {
  const s = new Shape();
  s.moveTo(0.18, 0.07);
  s.bezierCurveTo(0.1, 0.27, -0.16, 0.1, -0.3, 0.22);
  s.bezierCurveTo(-0.46, 0.32, -0.52, 0.02, -0.42, -0.08);
  s.bezierCurveTo(-0.32, -0.19, -0.3, -0.27, -0.12, -0.23);
  s.bezierCurveTo(0.02, -0.2, 0.08, -0.08, 0.18, -0.07);
  s.closePath();
  return s;
}

function hexagonShape(cx: number, cy: number, radius: number): Shape {
  const s = new Shape();
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

const KUASAR_CENTER_X = -0.1;

function kuasarShape(): Shape {
  // Heksagon dengan lubang heksagon kecil; inti bercahaya mengisi lubang itu.
  const s = hexagonShape(KUASAR_CENTER_X, 0, 0.25);
  s.holes.push(hexagonShape(KUASAR_CENTER_X, 0, 0.075));
  return s;
}

const SHAPES: Record<GuitarId, () => Shape> = {
  komet: kometShape,
  petir: petirShape,
  aurora: auroraShape,
  kuasar: kuasarShape,
};

function addNeck(group: Group, neckMaterial: Material, accentMaterial: Material): void {
  const length = NECK_END_X - NECK_START_X;
  const neck = new Mesh(new BoxGeometry(length, NECK_WIDTH, NECK_DEPTH), neckMaterial);
  neck.name = 'leher';
  neck.position.set(NECK_START_X + length / 2, 0, BODY_DEPTH / 2 - NECK_DEPTH / 2 + 0.01);

  // Satu bilah tipis mewakili senar dari jembatan sampai kepala, agar tetap satu mesh.
  const stringsLength = NECK_END_X - 0.02 + 0.06;
  const strings = new Mesh(new BoxGeometry(stringsLength, 0.03, 0.006), accentMaterial);
  strings.name = 'senar';
  strings.position.set(-0.06 + stringsLength / 2, 0, BODY_DEPTH / 2 + 0.014);

  // Kepala gitar dibuat miring dan bersudut terpancung, mengikuti motif DESIGN.md.
  const headShape = new Shape();
  headShape.moveTo(0, -0.04);
  headShape.lineTo(0.13, -0.055);
  headShape.lineTo(0.16, -0.02);
  headShape.lineTo(0.14, 0.05);
  headShape.lineTo(0, 0.035);
  headShape.closePath();
  const headGeometry = new ExtrudeGeometry(headShape, { depth: 0.03, bevelEnabled: false });
  headGeometry.translate(0, 0, -0.015);
  const head = new Mesh(headGeometry, neckMaterial);
  head.name = 'kepala';
  head.position.set(NECK_END_X - 0.01, 0, BODY_DEPTH / 2 - 0.01);
  head.rotation.z = 0.12;

  group.add(neck, strings, head);
}

function addBridge(group: Group, material: Material, x: number): void {
  const bridge = new Mesh(new BoxGeometry(0.05, 0.1, 0.02), material);
  bridge.name = 'jembatan';
  bridge.position.set(x, 0, BODY_DEPTH / 2 + 0.01);
  group.add(bridge);
}

function addAuroraLines(group: Group, material: Material, detail: Detail): void {
  const z = BODY_DEPTH / 2 + 0.012;
  const waves: Array<Array<[number, number]>> = [
    [
      [-0.4, 0.06],
      [-0.28, 0.13],
      [-0.16, 0.05],
      [-0.04, 0.11],
      [0.08, 0.06],
    ],
    [
      [-0.38, -0.06],
      [-0.26, 0.0],
      [-0.14, -0.1],
      [-0.02, -0.04],
      [0.08, -0.08],
    ],
  ];
  waves.forEach((wave, index) => {
    const curve = new CatmullRomCurve3(wave.map(([x, y]) => new Vector3(x, y, z)));
    const geometry = new TubeGeometry(
      curve,
      detail.tubeSegments,
      0.008,
      detail.radialSegments,
      false,
    );
    const line = new Mesh(geometry, material);
    line.name = `garis-cahaya-${index + 1}`;
    group.add(line);
  });
}

function addKuasarCore(group: Group, coreMaterial: Material, ringMaterial: Material): void {
  const core = new Mesh(new CylinderGeometry(0.07, 0.07, BODY_DEPTH + 0.02, 6), coreMaterial);
  core.name = 'inti';
  core.rotation.x = Math.PI / 2;
  core.rotation.y = Math.PI / 6;
  core.position.set(KUASAR_CENTER_X, 0, 0);

  const ring = new Mesh(new TorusGeometry(0.12, 0.01, 3, 6), ringMaterial);
  ring.name = 'cincin-inti';
  ring.position.set(KUASAR_CENTER_X, 0, BODY_DEPTH / 2 + 0.01);
  ring.rotation.z = Math.PI / 6;

  group.add(core, ring);
}

export function createGuitarModel(id: GuitarId, quality: QualityLevel): Group {
  const detail = DETAIL[quality];
  const colors = GUITAR_COLORS[id];
  const group = new Group();
  group.name = `gitar-${id}`;

  const bodyMaterial = solid(colors.body);
  const neckMaterial = solid(NECK_COLOR);
  const body = new Mesh(extrudeBody(SHAPES[id](), detail), bodyMaterial);
  body.name = 'badan';
  group.add(body);

  if (id === 'aurora' || id === 'kuasar') {
    const glowMaterial = glow(colors.accent, 1.4);
    addNeck(group, neckMaterial, glowMaterial);
    if (id === 'aurora') {
      addAuroraLines(group, glowMaterial, detail);
      addBridge(group, neckMaterial, -0.02);
    } else {
      addKuasarCore(group, glowMaterial, solid(colors.accent));
    }
  } else {
    const accentMaterial = solid(colors.accent);
    addNeck(group, neckMaterial, accentMaterial);
    addBridge(group, accentMaterial, -0.04);
  }
  return group;
}

/** Membebaskan geometri dan material di bawah sebuah objek. Material bersama hanya dibebaskan sekali. */
export function disposeObjectTree(root: Object3D): void {
  const geometries = new Set<BufferGeometry>();
  const materials = new Set<Material>();
  root.traverse((child) => {
    if (child instanceof Mesh) {
      geometries.add(child.geometry as BufferGeometry);
      const material = child.material as Material | Material[];
      for (const m of Array.isArray(material) ? material : [material]) materials.add(m);
    }
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
}

export function disposeGuitarModel(guitar: Group): void {
  disposeObjectTree(guitar);
}
