import {
  AmbientLight,
  CircleGeometry,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three';
import type { CharacterModel } from '../../core/render';
import type { CharacterId, GuitarId, QualityLevel } from '../../core/types';
import { createCharacterModel, modelStats } from '../characters';
import { createGuitarModel } from '../guitars';

// Halaman pengembangan saja (loadout-preview.html), tidak ikut build produksi.
// Dipakai untuk memeriksa siluet, gitar di tangan, animasi ketukan, dan anggaran mesh.

type ReactionKind = Parameters<CharacterModel['react']>[0];

const CHARACTER_IDS: readonly CharacterId[] = ['nara', 'bimo', 'zuzu', 'volta'];
const GUITAR_IDS: readonly GuitarId[] = ['komet', 'petir', 'aurora', 'kuasar'];
const CHARACTER_NAMES: Record<CharacterId, string> = {
  nara: 'Nara',
  bimo: 'Bimo',
  zuzu: 'Zuzu',
  volta: 'Volta',
};
const GUITAR_NAMES: Record<GuitarId, string> = {
  komet: 'Komet',
  petir: 'Petir',
  aurora: 'Aurora',
  kuasar: 'Kuasar',
};
const REACTIONS: ReadonlyArray<{ kind: ReactionKind; label: string }> = [
  { kind: 'kena', label: 'Kena' },
  { kind: 'meleset', label: 'Meleset' },
  { kind: 'skill', label: 'Skill' },
  { kind: 'tonggak', label: 'Tonggak' },
  { kind: 'gagal', label: 'Gagal' },
];
const QUALITY_LABELS: Record<QualityLevel, string> = {
  rendah: 'Kualitas rendah',
  sedang: 'Kualitas sedang',
  tinggi: 'Kualitas tinggi',
};

const BPM = 120;
const SPACING = 1.45;

interface Slot {
  characterId: CharacterId;
  guitarId: GuitarId;
  model: CharacterModel;
  label: HTMLElement;
}

function requireElement(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) throw new Error(`elemen #${id} tidak ada di loadout-preview.html`);
  return element;
}

const params = new URLSearchParams(location.search);
const stage = requireElement('stage');
const panel = requireElement('panel');
const labels = requireElement('labels');

const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
stage.appendChild(renderer.domElement);

const scene = new Scene();
scene.background = new Color('#070B1A');
const camera = new PerspectiveCamera(32, 1, 0.1, 50);
camera.position.set(0, 1.5, 7.2);
camera.lookAt(0, 0.85, 0);

scene.add(new AmbientLight('#A9B6D3', 0.5));
scene.add(new HemisphereLight('#EAF2FF', '#10172E', 1.2));
const key = new DirectionalLight('#FFFFFF', 2.2);
key.position.set(2.5, 4, 5);
scene.add(key);
const rim = new DirectionalLight('#2EE6C5', 1.4);
rim.position.set(-3, 2.5, -4);
scene.add(rim);

const floor = new Mesh(
  new CircleGeometry(4.2, 6),
  new MeshStandardMaterial({ color: '#10172E', roughness: 0.9, flatShading: true }),
);
floor.rotation.x = -Math.PI / 2;
floor.rotation.z = Math.PI / 6;
scene.add(floor);

const lineup = new Group();
scene.add(lineup);

let quality: QualityLevel = (['rendah', 'sedang', 'tinggi'] as const).includes(
  params.get('kualitas') as QualityLevel,
)
  ? (params.get('kualitas') as QualityLevel)
  : 'rendah';
let guitarOffset = 0;
let slots: Slot[] = [];

function describeSlot(slot: Slot): void {
  const { meshes, triangles } = modelStats(slot.model.group);
  slot.label.replaceChildren();
  const title = document.createElement('strong');
  title.textContent = CHARACTER_NAMES[slot.characterId];
  const detail = document.createElement('span');
  detail.textContent = `Gitar ${GUITAR_NAMES[slot.guitarId]} · ${meshes} mesh · ${triangles} segitiga`;
  slot.label.append(title, detail);
}

function buildLineup(): void {
  for (const slot of slots) slot.model.dispose();
  labels.replaceChildren();
  slots = CHARACTER_IDS.map((characterId, index) => {
    const guitarId = GUITAR_IDS[(index + guitarOffset) % GUITAR_IDS.length] ?? 'komet';
    const model = createCharacterModel(characterId, quality);
    model.setGuitar(createGuitarModel(guitarId, quality));
    model.group.position.x = (index - (CHARACTER_IDS.length - 1) / 2) * SPACING;
    // Sedikit diputar ke kamera supaya profil gitar terbaca, bukan hanya tampak depan.
    model.group.rotation.y = -0.25;
    lineup.add(model.group);
    const label = document.createElement('div');
    labels.appendChild(label);
    const slot: Slot = { characterId, guitarId, model, label };
    describeSlot(slot);
    return slot;
  });
  // Atribut data dibaca skrip tangkapan layar untuk mencatat anggaran tanpa mengurai teks.
  document.body.dataset.stats = JSON.stringify(
    slots.map((s) => ({ id: s.characterId, guitar: s.guitarId, ...modelStats(s.model.group) })),
  );
}

function addButton(text: string, onClick: () => void): void {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = text;
  button.addEventListener('click', onClick);
  panel.appendChild(button);
}

const qualitySelect = document.createElement('select');
qualitySelect.setAttribute('aria-label', 'Kualitas grafis');
for (const level of ['rendah', 'sedang', 'tinggi'] as const) {
  const option = document.createElement('option');
  option.value = level;
  option.textContent = QUALITY_LABELS[level];
  option.selected = level === quality;
  qualitySelect.appendChild(option);
}
qualitySelect.addEventListener('change', () => {
  quality = qualitySelect.value as QualityLevel;
  buildLineup();
});
panel.appendChild(qualitySelect);

for (const { kind, label } of REACTIONS) {
  addButton(label, () => slots.forEach((s) => s.model.react(kind)));
}
addButton('Tukar gitar', () => {
  guitarOffset = (guitarOffset + 1) % GUITAR_IDS.length;
  buildLineup();
});

function resize(): void {
  const width = stage.clientWidth || window.innerWidth;
  const height = stage.clientHeight || window.innerHeight;
  renderer.setSize(width, height);
  camera.aspect = width / height;
  // Layar sempit (potret) butuh kamera lebih jauh agar keempat karakter tetap masuk.
  camera.position.z = camera.aspect < 1.2 ? 7.2 * (1.6 / camera.aspect) : 7.2;
  camera.updateProjectionMatrix();
}

buildLineup();
resize();
window.addEventListener('resize', resize);

// ?beku=0.25 menahan fase ketukan supaya tangkapan layar bisa diulang dengan hasil sama.
const frozenPhase = params.has('beku') ? Number(params.get('beku')) : null;
const start = performance.now();
let last = start;
function frame(now: number): void {
  const dt = (now - last) / 1000;
  last = now;
  const beats = ((now - start) / 1000) * (BPM / 60);
  const phase = frozenPhase ?? beats - Math.floor(beats);
  for (const slot of slots) slot.model.update(dt, phase, 0.8);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
