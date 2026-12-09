import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  Path,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  Vector2,
} from 'three';
import type { Material, Object3D, Texture } from 'three';
import type { LaneGlyph } from '../core/palette';

/** Titik kontur simbol lajur di bidang XY, berpusat di asal, kira-kira selebar 2 x size. */
export function glyphPoints(glyph: LaneGlyph, size: number): Vector2[] {
  const s = size;
  switch (glyph) {
    case 'segitiga':
      return [new Vector2(0, s), new Vector2(-0.95 * s, -0.7 * s), new Vector2(0.95 * s, -0.7 * s)];
    case 'bulat': {
      const points: Vector2[] = [];
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2;
        points.push(new Vector2(Math.cos(a) * 0.82 * s, Math.sin(a) * 0.82 * s));
      }
      return points;
    }
    case 'belah-ketupat':
      return [
        new Vector2(0, s),
        new Vector2(-0.78 * s, 0),
        new Vector2(0, -s),
        new Vector2(0.78 * s, 0),
      ];
    case 'kotak':
      return [
        new Vector2(-0.72 * s, -0.72 * s),
        new Vector2(0.72 * s, -0.72 * s),
        new Vector2(0.72 * s, 0.72 * s),
        new Vector2(-0.72 * s, 0.72 * s),
      ];
    case 'plus': {
      const a = 0.3 * s;
      const b = 0.92 * s;
      return [
        new Vector2(-a, -b),
        new Vector2(a, -b),
        new Vector2(a, -a),
        new Vector2(b, -a),
        new Vector2(b, a),
        new Vector2(a, a),
        new Vector2(a, b),
        new Vector2(-a, b),
        new Vector2(-a, a),
        new Vector2(-b, a),
        new Vector2(-b, -a),
        new Vector2(-a, -a),
      ];
    }
  }
}

/** Kristal dan gerbang berbaring di bidang XZ; puncak simbol menghadap -z (ke kejauhan, tampak "atas" di layar). */
function layFlat(geometry: BufferGeometry): BufferGeometry {
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

export function createGlyphGeometry(glyph: LaneGlyph, size: number): BufferGeometry {
  return layFlat(new ShapeGeometry(new Shape(glyphPoints(glyph, size))));
}

/** Simbol sebagai garis tipis: kontur luar dengan lubang yang diperkecil. */
export function createGlyphOutlineGeometry(
  glyph: LaneGlyph,
  size: number,
  thickness: number,
): BufferGeometry {
  const outer = glyphPoints(glyph, size);
  const k = Math.max(0.1, 1 - thickness / size);
  const shape = new Shape(outer);
  shape.holes.push(new Path(outer.map((p) => p.clone().multiplyScalar(k)).reverse()));
  return layFlat(new ShapeGeometry(shape));
}

/** Kontur heksagon dengan sudut menghadap pemain (+z), sebagai cincin tipis. */
export function createHexRingGeometry(radius: number, thickness: number): BufferGeometry {
  const outer: Vector2[] = [];
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 2 + (i / 6) * Math.PI * 2;
    outer.push(new Vector2(Math.cos(a) * radius, Math.sin(a) * radius));
  }
  const k = (radius - thickness) / radius;
  const shape = new Shape(outer);
  shape.holes.push(new Path(outer.map((p) => p.clone().multiplyScalar(k)).reverse()));
  return layFlat(new ShapeGeometry(shape));
}

export function createHexDiscGeometry(radius: number): BufferGeometry {
  const points: Vector2[] = [];
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 2 + (i / 6) * Math.PI * 2;
    points.push(new Vector2(Math.cos(a) * radius, Math.sin(a) * radius));
  }
  return layFlat(new ShapeGeometry(new Shape(points)));
}

/**
 * Kristal nada: prisma heksagon datar yang mengecil ke atas, satu sudut menghadap pemain.
 * Warna verteks memberi kesan faset tanpa cahaya, sehingga MeshBasicMaterial cukup.
 */
export function createCrystalGeometry(radius: number, height: number): BufferGeometry {
  const geometry = new CylinderGeometry(radius * 0.72, radius, height, 6, 1);
  const normals = geometry.getAttribute('normal');
  const colors = new Float32Array(normals.count * 3);
  for (let i = 0; i < normals.count; i++) {
    const ny = normals.getY(i);
    const nz = normals.getZ(i);
    let shade: number;
    if (ny > 0.9) shade = 1;
    else if (ny < -0.9) shade = 0.35;
    else shade = 0.6 + 0.3 * Math.max(0, nz);
    colors[i * 3] = shade;
    colors[i * 3 + 1] = shade;
    colors[i * 3 + 2] = shade;
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  return geometry;
}

export interface FlatRect {
  x: number;
  z: number;
  width: number;
  depth: number;
}

/** Banyak persegi datar dalam satu geometri, supaya garis pembagi jalur cukup satu draw call. */
export function createRectsGeometry(rects: readonly FlatRect[], y: number): BufferGeometry {
  const positions = new Float32Array(rects.length * 4 * 3);
  const indices: number[] = [];
  rects.forEach((r, i) => {
    const x0 = r.x - r.width / 2;
    const x1 = r.x + r.width / 2;
    const z0 = r.z - r.depth / 2;
    const z1 = r.z + r.depth / 2;
    positions.set([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z0], i * 12);
    const b = i * 4;
    indices.push(b, b + 1, b + 2, b, b + 2, b + 3);
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  return geometry;
}

/**
 * Pita untuk garis tebal (retakan kilat, sambaran). WebGL hanya menggambar garis 1 px,
 * jadi garis dibuat dari segitiga. Pita dibuat dengan kapasitas tetap lalu diisi ulang lewat setRibbon.
 */
export function createRibbonGeometry(maxPoints: number): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(maxPoints * 2 * 3), 3));
  const indices: number[] = [];
  for (let i = 0; i + 1 < maxPoints; i++) {
    const a = i * 2;
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  geometry.setIndex(indices);
  geometry.setDrawRange(0, 0);
  return geometry;
}

/** Mengisi pita dari titik di bidang z tetap; tebal diukur tegak lurus ruas di bidang XY. */
export function setRibbon(
  geometry: BufferGeometry,
  points: ReadonlyArray<readonly [number, number, number]>,
  width: number,
): void {
  const attr = geometry.getAttribute('position') as BufferAttribute;
  const maxPoints = attr.count / 2;
  const n = Math.min(points.length, maxPoints);
  const half = width / 2;
  for (let i = 0; i < n; i++) {
    const prev = points[Math.max(0, i - 1)] as readonly [number, number, number];
    const next = points[Math.min(n - 1, i + 1)] as readonly [number, number, number];
    const dx = next[0] - prev[0];
    const dy = next[1] - prev[1];
    const len = Math.hypot(dx, dy) || 1;
    const px = (-dy / len) * half;
    const py = (dx / len) * half;
    const p = points[i] as readonly [number, number, number];
    attr.setXYZ(i * 2, p[0] + px, p[1] + py, p[2]);
    attr.setXYZ(i * 2 + 1, p[0] - px, p[1] - py, p[2]);
  }
  attr.needsUpdate = true;
  geometry.setDrawRange(0, Math.max(0, n - 1) * 6);
  geometry.computeBoundingSphere();
}

/** Garis zig-zag acak dari a ke b. */
export function zigzag(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  segments: number,
  jitter: number,
  random: () => number = Math.random,
): Array<[number, number, number]> {
  const points: Array<[number, number, number]> = [];
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  for (let i = 0; i <= segments; i++) {
    const f = i / segments;
    const off = i === 0 || i === segments ? 0 : (random() * 2 - 1) * jitter;
    points.push([a[0] + dx * f + nx * off, a[1] + dy * f + ny * off, a[2] + (b[2] - a[2]) * f]);
  }
  return points;
}

/** Tekstur gradasi radial untuk cahaya nada dan nebula. Kanvas tidak tersedia di luar browser. */
export function createRadialTexture(size = 64): Texture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function disposeMaterial(material: Material): void {
  for (const value of Object.values(material)) {
    if (value && typeof value === 'object' && (value as Texture).isTexture) {
      (value as Texture).dispose();
    }
  }
  material.dispose();
}

/** Membebaskan geometri, material, dan tekstur seluruh pohon objek. Aman dipanggil dua kali. */
export function disposeTree(root: Object3D): void {
  root.traverse((obj) => {
    const withGeometry = obj as Object3D & {
      geometry?: BufferGeometry;
      material?: Material | Material[];
      dispose?: () => void;
    };
    withGeometry.geometry?.dispose();
    const mat = withGeometry.material;
    if (Array.isArray(mat)) mat.forEach(disposeMaterial);
    else if (mat) disposeMaterial(mat);
    // InstancedMesh menyimpan atribut instans sendiri yang dibebaskan lewat dispose().
    if ((obj as { isInstancedMesh?: boolean }).isInstancedMesh) withGeometry.dispose?.();
  });
}
