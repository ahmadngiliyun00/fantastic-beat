import {
  AdditiveBlending,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from 'three';
import type { BufferGeometry } from 'three';
import { LANE_STYLES } from '../core/palette';
import type { LaneGlyph } from '../core/palette';
import type { Chart, Judgement, LaneCount } from '../core/types';
import type { FrameContext, VisualOptions } from './context';
import { createCrackEffect, createShardPool } from './effects';
import {
  createCrystalGeometry,
  createGlyphGeometry,
  createGlyphOutlineGeometry,
  createHexDiscGeometry,
  createHexRingGeometry,
  createRectsGeometry,
  disposeTree,
} from './geometry';
import {
  LANE_WIDTH,
  FLOOR_FRONT,
  PAST_DISTANCE,
  TRACK_LENGTH,
  laneCenterX,
  laneEdgesX,
  lowerBound,
  noteZ,
  placeNote,
  trackSpeed,
  trackWidth,
  visibleNoteRange,
  visibleSeconds,
} from './layout';
import type { QualityPreset } from './quality';

export const CRYSTAL_RADIUS = 0.36;
const CRYSTAL_HEIGHT = 0.16;
const CRYSTAL_Y = 0.1;
const NOTE_CAPACITY = 384;
const HOLD_CAPACITY = 96;
const BEAT_CAPACITY = 64;
/** Gerbang menyala 80 ms saat ditekan dan 150 ms saat nada kena (DESIGN.md, anggaran glow). */
const PRESS_GLOW_SEC = 0.08;
const HIT_GLOW_SEC = 0.15;
const MISS_MARK_SEC = 0.28;

const DIM_COLOR = new Color('#3A4466');
const BEAT_COLOR = new Color('#26325A');
const DOWNBEAT_COLOR = new Color('#5A6A91');
const GLYPH_DARK = '#070B1A';

export interface Track {
  readonly group: Group;
  readonly laneCount: LaneCount;
  setVisual(visual: VisualOptions): void;
  update(ctx: FrameContext): void;
  setLanePressed(lane: number, pressed: boolean): void;
  judgement(j: Judgement): void;
  multiplierUp(): void;
  dispose(): void;
}

interface GateState {
  pressed: boolean;
  glow: number;
  glowDecay: number;
  miss: number;
}

function instanced(
  geometry: BufferGeometry,
  material: MeshBasicMaterial,
  capacity: number,
): InstancedMesh {
  const mesh = new InstancedMesh(geometry, material, capacity);
  // Instans bergerak tiap frame; batas statis dari geometri akan salah memotong nada.
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.visible = false;
  return mesh;
}

function finish(mesh: InstancedMesh, count: number): void {
  mesh.count = count;
  // Instans nol tetap dihitung sebagai draw call bila mesh terlihat.
  mesh.visible = count > 0;
  if (count === 0) return;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}

/** Tandai ketukan yang juga awal birama, dengan toleransi 2 ms karena keduanya angka pecahan. */
function markDownbeats(beats: readonly number[], downbeats: readonly number[]): Uint8Array {
  const flags = new Uint8Array(beats.length);
  for (const d of downbeats) {
    const i = lowerBound(beats, d - 0.002);
    if (i < beats.length && Math.abs((beats[i] as number) - d) <= 0.002) flags[i] = 1;
  }
  return flags;
}

export function createTrack(
  chart: Chart,
  noteSpeed: number,
  preset: QualityPreset,
  initialVisual: VisualOptions,
): Track {
  const laneCount = chart.meta.laneCount;
  const styles = LANE_STYLES[laneCount];
  const laneColors = styles.map((s) => new Color(s.color));
  const speed = trackSpeed(noteSpeed);
  const lookAhead = visibleSeconds(noteSpeed);
  const width = trackWidth(laneCount);
  let visual = { ...initialVisual };

  const notes = chart.notes;
  const noteTimes = Float64Array.from(notes, (n) => n.t);
  const maxDur = notes.reduce((max, n) => Math.max(max, n.dur), 0);
  const beats = chart.beats;
  const downbeatFlags = markDownbeats(chart.beats, chart.downbeats);

  const group = new Group();
  group.name = 'jalur';
  const centerZ = (-TRACK_LENGTH + FLOOR_FRONT) / 2;
  const length = TRACK_LENGTH + FLOOR_FRONT;

  const floorGeometry = new PlaneGeometry(width + 0.3, length);
  floorGeometry.rotateX(-Math.PI / 2);
  floorGeometry.translate(0, 0, centerZ);
  const floor = new Mesh(
    floorGeometry,
    new MeshBasicMaterial({ color: '#0B1124', transparent: true, opacity: 0.94 }),
  );
  floor.renderOrder = 1;
  group.add(floor);

  const edges = laneEdgesX(laneCount);
  const inner = edges.slice(1, -1).map((x) => ({ x, z: centerZ, width: 0.02, depth: length }));
  const outer = [edges[0] as number, edges[edges.length - 1] as number].map((x) => ({
    x,
    z: centerZ,
    width: 0.06,
    depth: length,
  }));
  const dividers = new Mesh(
    createRectsGeometry(inner, 0.004),
    new MeshBasicMaterial({ color: '#24304F' }),
  );
  const rails = new Mesh(
    createRectsGeometry(outer, 0.005),
    new MeshBasicMaterial({ color: '#5A6A91' }),
  );
  const gateBar = new Mesh(
    createRectsGeometry([{ x: 0, z: 0, width: width + 0.12, depth: 0.05 }], 0.006),
    new MeshBasicMaterial({ color: '#A9B6D3' }),
  );
  group.add(dividers, rails, gateBar);

  const beatGeometry = new PlaneGeometry(1, 1);
  beatGeometry.rotateX(-Math.PI / 2);
  const beatLines = instanced(
    beatGeometry,
    new MeshBasicMaterial({ color: '#FFFFFF' }),
    BEAT_CAPACITY,
  );
  beatLines.name = 'garis-ketukan';
  beatLines.renderOrder = 2;
  group.add(beatLines);

  const ringMesh = instanced(
    createHexRingGeometry(0.42, 0.055),
    new MeshBasicMaterial({ color: '#FFFFFF' }),
    laneCount,
  );
  const gateGlow = instanced(
    createHexDiscGeometry(0.62),
    new MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
    laneCount,
  );
  gateGlow.name = 'cahaya-gerbang';
  gateGlow.renderOrder = 3;
  ringMesh.name = 'cincin-gerbang';
  group.add(ringMesh, gateGlow);

  // Simbol gerbang: garis tipis selalu tampil, isi penuh saat Simbol lajur aktif.
  const gateGlyphs = styles.map((style, lane) => {
    const outline = createGlyphOutlineGeometry(style.glyph, 0.15, 0.035);
    const filled = createGlyphGeometry(style.glyph, 0.15);
    const mesh = new Mesh(outline, new MeshBasicMaterial({ color: laneColors[lane] as Color }));
    mesh.name = `simbol-gerbang-${lane}`;
    mesh.position.y = 0.012;
    group.add(mesh);
    return { mesh, outline, filled };
  });

  const crystals = instanced(
    createCrystalGeometry(CRYSTAL_RADIUS, CRYSTAL_HEIGHT),
    new MeshBasicMaterial({ color: '#FFFFFF', vertexColors: true }),
    NOTE_CAPACITY,
  );
  crystals.name = 'kristal';
  crystals.renderOrder = 5;
  const noteGlow = instanced(
    createHexDiscGeometry(0.62),
    new MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
    NOTE_CAPACITY,
  );
  noteGlow.renderOrder = 3;
  const holdGeometry = new PlaneGeometry(0.24, 1);
  holdGeometry.rotateX(-Math.PI / 2);
  const holds = instanced(holdGeometry, new MeshBasicMaterial({ color: '#FFFFFF' }), HOLD_CAPACITY);
  holds.name = 'badan-hold';
  holds.renderOrder = 4;
  group.add(noteGlow, holds, crystals);

  // Satu InstancedMesh per jenis simbol, gelap di muka kristal (kontras 7:1 ke atas, DESIGN.md).
  const glyphKinds = [...new Set(styles.map((s) => s.glyph))];
  const noteGlyphs = new Map<LaneGlyph, { mesh: InstancedMesh; count: number }>();
  const glyphMaterial = new MeshBasicMaterial({ color: GLYPH_DARK });
  for (const kind of glyphKinds) {
    const mesh = instanced(createGlyphGeometry(kind, 0.14), glyphMaterial, NOTE_CAPACITY);
    mesh.name = `simbol-${kind}`;
    mesh.renderOrder = 6;
    group.add(mesh);
    noteGlyphs.set(kind, { mesh, count: 0 });
  }

  const shards = createShardPool(preset.particles);
  shards.mesh.name = 'serpih';
  shards.mesh.renderOrder = 7;
  const crack = createCrackEffect();
  crack.mesh.name = 'retakan';
  crack.mesh.renderOrder = 8;
  group.add(shards.mesh, crack.mesh);

  const gates: GateState[] = laneColors.map(() => ({
    pressed: false,
    glow: 0,
    glowDecay: PRESS_GLOW_SEC,
    miss: 0,
  }));

  const m = new Matrix4();
  const q = new Quaternion();
  const p = new Vector3();
  const s = new Vector3();
  const c = new Color();
  const one = new Vector3(1, 1, 1);

  function applyGlyphMode(): void {
    for (const g of gateGlyphs) g.mesh.geometry = visual.colorblindGlyphs ? g.filled : g.outline;
  }
  function placeGateGlyphs(): void {
    gateGlyphs.forEach((g, lane) => {
      g.mesh.position.x = laneCenterX(lane, laneCount, visual.leftHanded);
    });
  }
  applyGlyphMode();
  placeGateGlyphs();

  function updateGates(dt: number): void {
    gates.forEach((gate, lane) => {
      gate.glow = Math.max(0, gate.glow - dt / gate.glowDecay);
      gate.miss = Math.max(0, gate.miss - dt / MISS_MARK_SEC);
      const x = laneCenterX(lane, laneCount, visual.leftHanded);
      const base = laneColors[lane] as Color;
      c.copy(base).multiplyScalar(gate.pressed ? 1 : 0.55);
      if (gate.miss > 0) c.lerp(DIM_COLOR, gate.miss);
      // Meleset ditandai di gerbang lajurnya saja: cincin mengecil sesaat, tanpa kilatan layar.
      const ringScale = (gate.pressed ? 1.08 : 1) * (1 - 0.12 * gate.miss);
      p.set(x, 0.01, 0);
      s.set(ringScale, 1, ringScale);
      ringMesh.setMatrixAt(lane, m.compose(p, q.identity(), s));
      ringMesh.setColorAt(lane, c);
      p.set(x, 0.011, 0);
      gateGlow.setMatrixAt(lane, m.compose(p, q.identity(), one));
      gateGlow.setColorAt(lane, c.copy(base).multiplyScalar(0.9 * gate.glow));
    });
    finish(ringMesh, laneCount);
    finish(gateGlow, gates.some((g) => g.glow > 0) ? laneCount : 0);
  }

  function updateBeats(songTime: number): void {
    let n = 0;
    const fromT = songTime - PAST_DISTANCE / speed;
    const toT = songTime + lookAhead;
    for (let i = lowerBound(beats, fromT); i < beats.length && n < BEAT_CAPACITY; i++) {
      const t = beats[i] as number;
      if (t > toT) break;
      const down = downbeatFlags[i] === 1;
      p.set(0, 0.003, noteZ(t, songTime, speed));
      s.set(width, 1, down ? 0.08 : 0.035);
      beatLines.setMatrixAt(n, m.compose(p, q.identity(), s));
      beatLines.setColorAt(n, down ? DOWNBEAT_COLOR : BEAT_COLOR);
      n++;
    }
    finish(beatLines, n);
  }

  function updateNotes(ctx: FrameContext): void {
    const frame = ctx.frame;
    let nCrystal = 0;
    let nGlow = 0;
    let nHold = 0;
    for (const g of noteGlyphs.values()) g.count = 0;
    if (frame) {
      const songTime = frame.songTime;
      const [start, end] = visibleNoteRange(
        noteTimes,
        songTime - PAST_DISTANCE / speed,
        songTime + lookAhead,
        maxDur,
      );
      // Urut dari nada terdekat, jadi batas kapasitas hanya memotong nada terjauh.
      for (let i = start; i < end; i++) {
        const note = notes[i];
        if (!note) continue;
        const status = frame.noteStatus(i);
        const placed = placeNote(note, status, songTime, speed);
        if (placed.headZ === null && placed.body === null) continue;
        const lane = Math.min(laneCount - 1, Math.max(0, note.lane));
        const x = laneCenterX(lane, laneCount, visual.leftHanded);
        const base = laneColors[lane] as Color;

        if (placed.body && nHold < HOLD_CAPACITY) {
          const [far, near] = placed.body;
          const held = placed.look === 'ditahan';
          p.set(x, 0.02, (far + near) / 2);
          s.set(held ? 1.25 : 1, 1, near - far);
          holds.setMatrixAt(nHold, m.compose(p, q.identity(), s));
          if (placed.look === 'redup') c.copy(base).lerp(DIM_COLOR, 0.75).multiplyScalar(0.45);
          else c.copy(base).multiplyScalar(held ? 1 : 0.62);
          holds.setColorAt(nHold, c);
          nHold++;
        }

        if (placed.headZ !== null && nCrystal < NOTE_CAPACITY) {
          const dim = placed.look === 'redup';
          const size = placed.look === 'ditahan' ? 1.08 : 1;
          p.set(x, CRYSTAL_Y, placed.headZ);
          s.setScalar(size);
          m.compose(p, q.identity(), s);
          crystals.setMatrixAt(nCrystal, m);
          if (dim) c.copy(base).lerp(DIM_COLOR, 0.7).multiplyScalar(0.55);
          else c.copy(base);
          crystals.setColorAt(nCrystal, c);
          nCrystal++;

          if (!dim) {
            p.y = 0.008;
            noteGlow.setMatrixAt(nGlow, m.compose(p, q.identity(), one));
            noteGlow.setColorAt(nGlow, c.copy(base).multiplyScalar(0.35));
            nGlow++;
          }

          if (visual.colorblindGlyphs) {
            const style = styles[lane];
            const slot = style ? noteGlyphs.get(style.glyph) : undefined;
            if (slot) {
              p.set(x, CRYSTAL_Y + (CRYSTAL_HEIGHT / 2) * size + 0.004, placed.headZ);
              slot.mesh.setMatrixAt(slot.count, m.compose(p, q.identity(), s));
              slot.count++;
            }
          }
        }
      }
    }
    finish(crystals, nCrystal);
    finish(noteGlow, nGlow);
    finish(holds, nHold);
    for (const g of noteGlyphs.values()) finish(g.mesh, g.count);
  }

  return {
    group,
    laneCount,
    setVisual(next) {
      visual = { ...next };
      applyGlyphMode();
      placeGateGlyphs();
    },
    update(ctx) {
      updateGates(ctx.dt);
      if (ctx.frame) updateBeats(ctx.frame.songTime);
      else finish(beatLines, 0);
      updateNotes(ctx);
      shards.update(ctx.dt);
      crack.update(ctx.dt);
    },
    setLanePressed(lane, pressed) {
      const gate = gates[lane];
      if (!gate) return;
      if (pressed && !gate.pressed) {
        gate.glow = 1;
        gate.glowDecay = PRESS_GLOW_SEC;
      }
      gate.pressed = pressed;
    },
    judgement(j) {
      const gate = gates[j.lane];
      if (!gate) return;
      if (j.kind === 'meleset') {
        gate.miss = 1;
        return;
      }
      gate.glow = 1;
      gate.glowDecay = HIT_GLOW_SEC;
      const x = laneCenterX(j.lane, laneCount, visual.leftHanded);
      const color = laneColors[j.lane] as Color;
      if (visual.reducedMotion) shards.ghost(x, CRYSTAL_Y, 0, CRYSTAL_RADIUS, color);
      else shards.burst(x, CRYSTAL_Y + 0.05, 0, color);
    },
    multiplierUp() {
      if (visual.reducedMotion) return;
      const half = width / 2 + 0.3 * LANE_WIDTH;
      crack.trigger(-half, half, 0.35, -0.9);
    },
    dispose() {
      shards.dispose();
      crack.dispose();
      for (const g of gateGlyphs) {
        g.outline.dispose();
        g.filled.dispose();
      }
      disposeTree(group);
    },
  };
}
