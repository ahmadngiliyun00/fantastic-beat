import {
  Color,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  Vector3,
} from 'three';
import type { CharacterModel } from '../core/render';
import type { SceneSpec } from '../core/services';
import type {
  CharacterId,
  GuitarId,
  LaneBounds,
  QualityLevel,
  SessionEvent,
  StageId,
} from '../core/types';
import { clamp } from '../core/time';
import { createCharacterModel } from './characters';
import type { ActiveScene, BuildContext, FrameContext, VisualOptions } from './context';
import { createHexDiscGeometry, createHexRingGeometry, disposeTree } from './geometry';
import { createGuitarModel } from './guitars';
import {
  GATE_NDC_Y,
  PAST_DISTANCE,
  TRACK_LENGTH,
  boundsFromEdges,
  gameCameraPose,
  laneEdgesX,
  ndcToPixels,
  trackWidth,
} from './layout';
import { createStage } from './stages';
import type { Stage } from './stages';
import { createTrack } from './track';

const CHARACTER_ORDER: readonly CharacterId[] = ['nara', 'bimo', 'zuzu', 'volta'];
const GUITAR_ORDER: readonly GuitarId[] = ['komet', 'petir', 'aurora', 'kuasar'];

/** Denyut kamera: maju 0,6% di ketukan pertama birama, kembali dalam 180 ms (DESIGN.md). */
const CAMERA_PULSE = 0.006;
const CAMERA_PULSE_SEC = 0.18;

type PlaySpec = Extract<SceneSpec, { kind: 'permainan' }>;
type MenuSpec = Extract<SceneSpec, { kind: 'menu' }>;
type LoadoutSpec = Extract<SceneSpec, { kind: 'loadout' }>;

interface Performer {
  readonly group: Group;
  readonly model: CharacterModel;
  dispose(): void;
}

function createPerformer(
  characterId: CharacterId,
  guitarId: GuitarId,
  quality: QualityLevel,
): Performer {
  const model = createCharacterModel(characterId, quality);
  const guitar = createGuitarModel(guitarId, quality);
  model.setGuitar(guitar);
  return {
    group: model.group,
    model,
    dispose() {
      // Model gitar sementara tidak punya dispose sendiri, jadi pohonnya dibebaskan di sini.
      disposeTree(guitar);
      model.dispose();
    },
  };
}

/** Rekan band: karakter dan gitar berikutnya dalam urutan, supaya selalu berbeda dari pemain. */
export function partnerOf(characterId: CharacterId, guitarId: GuitarId): [CharacterId, GuitarId] {
  const c = CHARACTER_ORDER[(CHARACTER_ORDER.indexOf(characterId) + 1) % CHARACTER_ORDER.length];
  const g = GUITAR_ORDER[(GUITAR_ORDER.indexOf(guitarId) + 2) % GUITAR_ORDER.length];
  return [c ?? 'bimo', g ?? 'aurora'];
}

function addLights(scene: Scene): void {
  // Hanya model karakter yang memakai material berlampu; panggung dan jalur memakai warna datar.
  scene.add(new HemisphereLight('#C9D6FF', '#1A1030', 1.6));
  const key = new DirectionalLight('#FFFFFF', 1.8);
  key.position.set(3, 6, 5);
  scene.add(key);
}

function baseScene(stageId: StageId, build: BuildContext): { scene: Scene; stage: Stage } {
  const scene = new Scene();
  const stage = createStage(stageId, build.preset);
  scene.background = new Color('#070B1A');
  scene.add(stage.group);
  addLights(scene);
  return { scene, stage };
}

function createPedestal(radius: number): Group {
  const pedestal = new Group();
  const disc = new Mesh(createHexDiscGeometry(radius), new MeshBasicMaterial({ color: '#10172E' }));
  const ring = new Mesh(
    createHexRingGeometry(radius * 1.08, radius * 0.06),
    new MeshBasicMaterial({ color: '#5A6A91' }),
  );
  ring.position.y = 0.005;
  pedestal.add(disc, ring);
  return pedestal;
}

function intensityFrom(ctx: FrameContext): number {
  const combo = ctx.frame ? Math.min(50, ctx.frame.session.combo) / 50 : 0;
  return clamp(ctx.pulse.energy * 0.6 + combo * 0.4, 0, 1);
}

export function createPlayScene(spec: PlaySpec, build: BuildContext): ActiveScene {
  const { scene, stage } = baseScene(spec.stage, build);
  let visual: VisualOptions = { ...build.visual };
  const laneCount = spec.chart.meta.laneCount;
  const track = createTrack(spec.chart, spec.noteSpeed, build.preset, visual);
  scene.add(track.group);

  const player = createPerformer(spec.loadout.characterId, spec.loadout.guitarId, build.quality);
  const [partnerChar, partnerGuitar] = partnerOf(spec.loadout.characterId, spec.loadout.guitarId);
  const partner = createPerformer(partnerChar, partnerGuitar, build.quality);
  const sideX = trackWidth(laneCount) / 2 + 1.7;
  player.group.position.set(-sideX, 0, -6);
  player.group.rotation.y = 0.45;
  partner.group.position.set(sideX, 0, -6);
  partner.group.rotation.y = -0.45;
  player.group.scale.setScalar(1.25);
  partner.group.scale.setScalar(1.25);
  scene.add(player.group, partner.group);
  // Alas heksagon supaya karakter tidak tampak melayang di panggung tanpa lantai (Orbit Neon).
  for (const x of [-sideX, sideX]) {
    const base = createPedestal(0.85);
    base.position.set(x, -0.02, -6);
    scene.add(base);
  }

  const camera = new PerspectiveCamera(60, 1, 0.1, 500);
  const basePosition = new Vector3();
  const forward = new Vector3();
  let cameraDistance = 1;
  let pulseAge = Number.POSITIVE_INFINITY;
  let width = 1;
  let height = 1;
  let bounds: LaneBounds[] = [];
  let gateY = 0;
  let lastMultiplier = 1;
  let pendingSkillFlash = false;

  function refreshLayout(): void {
    const pose = gameCameraPose(width / height, laneCount);
    camera.fov = pose.fov;
    camera.aspect = width / height;
    camera.position.set(...pose.position);
    camera.lookAt(new Vector3(...pose.target));
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    basePosition.copy(camera.position);
    camera.getWorldDirection(forward);
    cameraDistance = camera.position.length();
    scene.fog = new Fog(
      stage.fogColor,
      cameraDistance + TRACK_LENGTH * 0.55,
      cameraDistance + TRACK_LENGTH + PAST_DISTANCE,
    );

    const edges = laneEdgesX(laneCount).map((x) => {
      const v = new Vector3(x, 0, 0).project(camera);
      return ndcToPixels(v.x, v.y, width, height).x;
    });
    bounds = boundsFromEdges(edges);
    const gate = new Vector3(0, 0, 0).project(camera);
    gateY = ndcToPixels(0, Number.isFinite(gate.y) ? gate.y : GATE_NDC_Y, width, height).y;
  }

  return {
    scene,
    camera,
    resize(w, h) {
      width = Math.max(1, w);
      height = Math.max(1, h);
      refreshLayout();
    },
    update(ctx) {
      if (pendingSkillFlash) {
        pendingSkillFlash = false;
        if (ctx.requestFlash()) stage.skyFlash(1);
      }
      if (ctx.pulse.newBar && !visual.reducedMotion) pulseAge = 0;
      else pulseAge += ctx.dt;
      const push = visual.reducedMotion ? 0 : Math.max(0, 1 - pulseAge / CAMERA_PULSE_SEC);
      camera.position
        .copy(basePosition)
        .addScaledVector(forward, push * CAMERA_PULSE * cameraDistance);

      stage.update(ctx, visual);
      track.update(ctx);
      const intensity = intensityFrom(ctx);
      player.model.update(ctx.dt, ctx.pulse.beatPhase, intensity);
      partner.model.update(ctx.dt, (ctx.pulse.beatPhase + 0.5) % 1, intensity * 0.8);
    },
    setVisual(next) {
      visual = { ...next };
      track.setVisual(visual);
      if (visual.reducedMotion) camera.position.copy(basePosition);
    },
    onSessionEvent(e: SessionEvent) {
      switch (e.type) {
        case 'judgement':
          track.judgement(e.judgement);
          player.model.react(e.judgement.kind === 'meleset' ? 'meleset' : 'kena');
          break;
        case 'multiplier':
          if (e.value > lastMultiplier) track.multiplierUp();
          lastMultiplier = e.value;
          break;
        case 'combo-milestone':
          player.model.react('tonggak');
          partner.model.react('tonggak');
          break;
        case 'skill-start':
          player.model.react('skill');
          pendingSkillFlash = true;
          break;
        case 'fail':
          player.model.react('gagal');
          partner.model.react('gagal');
          break;
        default:
          break;
      }
    },
    setLanePressed(lane, pressed) {
      track.setLanePressed(lane, pressed);
    },
    laneScreenBounds() {
      return bounds.map((b) => ({ ...b }));
    },
    gateScreenY() {
      return gateY;
    },
    dispose() {
      scene.fog = null;
      track.dispose();
      stage.dispose();
      player.dispose();
      partner.dispose();
      disposeTree(scene);
    },
  };
}

interface MenuPose {
  position: [number, number, number];
  target: [number, number, number];
}

const MENU_POSES: Readonly<Record<MenuSpec['mood'], MenuPose>> = {
  judul: { position: [0, 2, 14], target: [-8, 16, -100] },
  menu: { position: [0, 6, 16], target: [0, 6, -80] },
  hasil: { position: [6, 4, 14], target: [-14, 10, -90] },
};

export function createMenuScene(spec: MenuSpec, build: BuildContext): ActiveScene {
  const { scene, stage } = baseScene(spec.stage, build);
  let visual: VisualOptions = { ...build.visual };
  const camera = new PerspectiveCamera(55, 1, 0.1, 500);
  const pose = MENU_POSES[spec.mood];
  const target = new Vector3(...pose.target);
  let drift = 0;

  function placeCamera(): void {
    // Kamera menu berayun sangat pelan; diam total saat Kurangi gerakan aktif.
    const sway = visual.reducedMotion ? 0 : Math.sin(drift * 0.08) * 0.08;
    camera.position.set(pose.position[0], pose.position[1], pose.position[2]);
    camera.lookAt(target.x + Math.sin(sway) * 30, target.y, target.z);
  }
  placeCamera();

  return {
    scene,
    camera,
    resize(w, h) {
      camera.aspect = Math.max(1, w) / Math.max(1, h);
      camera.updateProjectionMatrix();
    },
    update(ctx) {
      if (!visual.reducedMotion) drift += ctx.dt;
      placeCamera();
      stage.update(ctx, visual);
    },
    setVisual(next) {
      visual = { ...next };
    },
    onSessionEvent() {},
    setLanePressed() {},
    laneScreenBounds() {
      return [];
    },
    gateScreenY() {
      return 0;
    },
    dispose() {
      stage.dispose();
      disposeTree(scene);
    },
  };
}

/** Tinggi model karakter ditambah ruang kepala, satuan dunia. */
const PREVIEW_HEIGHT = 2.5;
const PREVIEW_FOV = 40;

export function createLoadoutScene(spec: LoadoutSpec, build: BuildContext): ActiveScene {
  const { scene, stage } = baseScene(spec.stage, build);
  let visual: VisualOptions = { ...build.visual };
  const performer = createPerformer(spec.loadout.characterId, spec.loadout.guitarId, build.quality);
  const pedestal = createPedestal(1.1);
  pedestal.add(performer.group);
  scene.add(pedestal);

  const camera = new PerspectiveCamera(PREVIEW_FOV, 1, 0.1, 500);
  let spin = -0.5;

  return {
    scene,
    camera,
    resize(w, h) {
      const width = Math.max(1, w);
      const height = Math.max(1, h);
      const portrait = width < height;
      // Potret: pratinjau di pita 40% di bawah judul dan tab, tengahnya sekitar 32% dari atas.
      // Lanskap: separuh kanan (03-LAYAR-DAN-ALUR.md bagian 10).
      const share = portrait ? 0.34 : 0.7;
      const tanHalf = Math.tan(((PREVIEW_FOV / 2) * Math.PI) / 180);
      const distance = PREVIEW_HEIGHT / (share * 2 * tanHalf);
      camera.aspect = width / height;
      camera.position.set(0, 1.3, distance);
      camera.lookAt(0, 1.1, 0);
      if (portrait) camera.setViewOffset(width, height, 0, height * 0.18, width, height);
      else camera.setViewOffset(width, height, -width * 0.22, 0, width, height);
      camera.updateProjectionMatrix();
    },
    update(ctx) {
      if (!visual.reducedMotion) spin += ctx.dt * 0.6;
      performer.group.rotation.y = spin;
      performer.model.update(ctx.dt, ctx.pulse.beatPhase, 0.4 + 0.4 * ctx.pulse.energy);
      stage.update(ctx, visual);
    },
    setVisual(next) {
      visual = { ...next };
    },
    onSessionEvent() {},
    setLanePressed() {},
    laneScreenBounds() {
      return [];
    },
    gateScreenY() {
      return 0;
    },
    dispose() {
      performer.dispose();
      stage.dispose();
      disposeTree(scene);
    },
  };
}

export function createActiveScene(spec: SceneSpec, build: BuildContext): ActiveScene {
  switch (spec.kind) {
    case 'permainan':
      return createPlayScene(spec, build);
    case 'loadout':
      return createLoadoutScene(spec, build);
    case 'menu':
      return createMenuScene(spec, build);
  }
}
