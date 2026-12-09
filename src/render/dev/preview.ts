// Halaman uji renderer (render-preview.html). Hanya untuk pengembangan; tidak ikut build produksi
// karena vite build hanya memakai index.html sebagai titik masuk.
import { createRng } from '../../core/rng';
import type { RenderFrame, RenderOptions, SceneSpec } from '../../core/services';
import { beatPosition } from '../../core/time';
import type {
  Chart,
  ChartNote,
  LaneCount,
  QualityLevel,
  SessionConfig,
  StageId,
} from '../../core/types';
import { createGameSession } from '../../game/session';
import { DEFAULT_RENDER_OPTIONS, createDebugGameRenderer } from '../index';
import type { DebugGameRenderer } from '../index';
import { STAGE_NAMES } from '../stages';

const BPM = 120;
const BEAT = 60 / BPM;
const BARS = 48;
const LEAD_IN = 2;

type SceneKind = SceneSpec['kind'];

interface PreviewState {
  stage: StageId;
  laneCount: LaneCount;
  scene: SceneKind;
  options: RenderOptions;
  /** Peluang nada sengaja dilewatkan bot supaya tampilan meleset ikut teruji. */
  missRate: number;
}

/** Chart palsu 120 BPM: pola 1/8 dengan akor, hold, dan bagian berenergi berbeda. */
export function makeFakeChart(laneCount: LaneCount, seed = 11): Chart {
  const rng = createRng(seed);
  const beats: number[] = [];
  const downbeats: number[] = [];
  const energy: number[] = [];
  for (let i = 0; i < BARS * 4; i++) {
    const t = LEAD_IN + i * BEAT;
    beats.push(t);
    if (i % 4 === 0) downbeats.push(t);
    const section = Math.floor(i / 32) % 4;
    energy.push([0.35, 0.65, 0.95, 0.55][section] ?? 0.5);
  }
  const notes: ChartNote[] = [];
  const busyUntil = new Array<number>(laneCount).fill(0);
  for (let step = 0; step < BARS * 8; step++) {
    const t = LEAD_IN + step * (BEAT / 2);
    const beatIndex = Math.floor(step / 2);
    const e = energy[beatIndex] ?? 0.5;
    const onBeat = step % 2 === 0;
    if (!onBeat && !rng.chance(e * 0.7)) continue;
    const chord = onBeat && step % 8 === 0 && rng.chance(e * 0.6) ? 2 : 1;
    const lanes = new Set<number>();
    while (lanes.size < chord) lanes.add(rng.int(0, laneCount - 1));
    for (const lane of lanes) {
      if ((busyUntil[lane] ?? 0) > t - 0.05) continue;
      const hold = onBeat && chord === 1 && rng.chance(0.14) ? BEAT * rng.int(1, 3) : 0;
      notes.push({ id: 0, t, lane, dur: hold });
      busyUntil[lane] = t + hold;
    }
  }
  notes.sort((a, b) => a.t - b.t || a.lane - b.lane);
  notes.forEach((n, i) => (n.id = i));
  return {
    meta: {
      songId: 'uji:120',
      title: 'Uji 120',
      artist: 'Pratinjau',
      durationSec: LEAD_IN + BARS * 4 * BEAT + 2,
      difficulty: 'sulit',
      laneCount,
      origin: 'komposisi',
      seed,
    },
    notes,
    sections: [],
    beats,
    downbeats,
    energy,
  };
}

function sessionConfig(chart: Chart): SessionConfig {
  return {
    chart,
    tolerance: 'normal',
    noFail: true,
    modifiers: {
      windowBonusMs: 0,
      scoreMultiplier: 1,
      energyGainMultiplier: 2,
      multiplierStep: 10,
      holdScoreMultiplier: 1,
      missLifeDrainMultiplier: 1,
      skill: { kind: 'gema-ganda', durationSec: 6, magnitude: 2 },
    },
  };
}

function readParams(): PreviewState {
  const q = new URLSearchParams(location.search);
  const stage = (q.get('stage') ?? 'orbit-neon') as StageId;
  const quality = (q.get('quality') ?? 'sedang') as RenderOptions['quality'];
  const scene = (q.get('scene') ?? 'permainan') as SceneKind;
  return {
    stage: stage in STAGE_NAMES ? stage : 'orbit-neon',
    laneCount: q.get('lanes') === '5' ? 5 : 4,
    scene: ['menu', 'loadout', 'permainan'].includes(scene) ? scene : 'permainan',
    missRate: Number(q.get('miss') ?? '0.08'),
    options: {
      ...DEFAULT_RENDER_OPTIONS,
      quality: ['otomatis', 'rendah', 'sedang', 'tinggi'].includes(quality) ? quality : 'sedang',
      leftHanded: q.get('kidal') === '1',
      colorblindGlyphs: q.get('simbol') === '1',
      reducedMotion: q.get('gerak') === '1',
      flashes: q.get('kilat') !== '0',
      fpsCap: q.get('fps') === '30' ? 30 : q.get('fps') === '0' ? 0 : 60,
    },
  };
}

interface Autoplay {
  frame(nowMs: number): RenderFrame;
  dispose(): void;
}

/** Jam palsu ditambah bot yang menekan nada, supaya kena, hold, meleset, dan pengali teruji. */
function startAutoplay(
  renderer: DebugGameRenderer,
  chart: Chart,
  missRate: number,
  seekSec: number,
): Autoplay {
  const rng = createRng(5);
  const session = createGameSession(sessionConfig(chart));
  const off = session.on((e) => renderer.onSessionEvent(e));
  const startMs = performance.now() - seekSec * 1000;
  const releaseAt: Array<number | null> = new Array(chart.meta.laneCount).fill(null);
  let next = 0;
  while (next < chart.notes.length && (chart.notes[next] as ChartNote).t < seekSec) next++;

  return {
    frame(nowMs) {
      const t = (nowMs - startMs) / 1000;
      releaseAt.forEach((until, lane) => {
        if (until !== null && t >= until) {
          session.release(lane, until);
          renderer.setLanePressed(lane, false);
          releaseAt[lane] = null;
        }
      });
      while (next < chart.notes.length && (chart.notes[next] as ChartNote).t <= t) {
        const note = chart.notes[next] as ChartNote;
        next++;
        if (rng.chance(missRate)) continue;
        const hitT = note.t + (rng.next() - 0.5) * 0.04;
        if (releaseAt[note.lane] !== null) session.release(note.lane, hitT);
        session.press(note.lane, hitT);
        renderer.setLanePressed(note.lane, true);
        // Sebagian hold sengaja dilepas lebih awal supaya sisa badan redup ikut terlihat.
        const early = note.dur > 0 && rng.chance(0.2) ? note.dur * 0.5 : note.dur;
        releaseAt[note.lane] = note.t + Math.max(0.06, early);
      }
      session.update(t);
      if (session.state.energy >= 100) session.activateSkill(t);
      const beat = beatPosition(chart.beats, t);
      const bar = beatPosition(chart.downbeats, t);
      return {
        songTime: t,
        session: session.state,
        noteStatus: (i) => session.noteStatus(i),
        beatPhase: beat.phase,
        barPhase: bar.phase,
        musicEnergy: beat.index >= 0 ? (chart.energy[beat.index] ?? 0.5) : 0.3,
      };
    },
    dispose() {
      off();
    },
  };
}

function button(label: string, onClick: () => void, pressed = false): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = label;
  b.setAttribute('aria-pressed', String(pressed));
  b.addEventListener('click', onClick);
  return b;
}

function group(title: string, buttons: HTMLButtonElement[]): HTMLElement {
  const box = document.createElement('div');
  box.className = 'grup';
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', title);
  const label = document.createElement('span');
  label.textContent = title;
  box.append(label, ...buttons);
  return box;
}

function main(): void {
  const stageEl = document.getElementById('panggung');
  const panel = document.getElementById('kontrol');
  const statsEl = document.getElementById('statistik');
  if (!stageEl || !panel || !statsEl) return;

  const state = readParams();
  const seek = Number(new URLSearchParams(location.search).get('t') ?? '0');
  const renderer = createDebugGameRenderer();
  renderer.mount(stageEl);
  renderer.setOptions(state.options);

  let chart = makeFakeChart(state.laneCount);
  let autoplay: Autoplay | null = null;

  function applyScene(): void {
    autoplay?.dispose();
    autoplay = null;
    renderer.setFrameProvider(null);
    const loadout = { characterId: 'nara', guitarId: 'komet' } as const;
    if (state.scene === 'menu') {
      renderer.setScene({ kind: 'menu', stage: state.stage, mood: 'menu' });
    } else if (state.scene === 'loadout') {
      renderer.setScene({ kind: 'loadout', stage: state.stage, loadout });
    } else {
      chart = makeFakeChart(state.laneCount);
      renderer.setScene({ kind: 'permainan', stage: state.stage, chart, loadout, noteSpeed: 2 });
      autoplay = startAutoplay(renderer, chart, state.missRate, Number.isFinite(seek) ? seek : 0);
      const current = autoplay;
      renderer.setFrameProvider((now) => {
        const frame = current.frame(now);
        // Ulang dari awal saat chart habis supaya halaman bisa dibiarkan berjalan lama.
        if (frame.songTime > chart.meta.durationSec) queueMicrotask(applyScene);
        return frame;
      });
    }
    render();
  }

  function setOptions(patch: Partial<RenderOptions>): void {
    state.options = { ...state.options, ...patch };
    renderer.setOptions(state.options);
    render();
  }

  function render(): void {
    if (!panel) return;
    const stages = (Object.keys(STAGE_NAMES) as StageId[]).map((id) =>
      button(STAGE_NAMES[id], () => ((state.stage = id), applyScene()), state.stage === id),
    );
    const qualities = (['otomatis', 'rendah', 'sedang', 'tinggi'] as const).map((q) =>
      button(q, () => setOptions({ quality: q }), state.options.quality === q),
    );
    const scenes = (['permainan', 'menu', 'loadout'] as const).map((k) =>
      button(k, () => ((state.scene = k), applyScene()), state.scene === k),
    );
    const lanes = ([4, 5] as const).map((n) =>
      button(`${n} lajur`, () => ((state.laneCount = n), applyScene()), state.laneCount === n),
    );
    const toggles = [
      button(
        'Kidal',
        () => setOptions({ leftHanded: !state.options.leftHanded }),
        state.options.leftHanded,
      ),
      button(
        'Simbol lajur',
        () => setOptions({ colorblindGlyphs: !state.options.colorblindGlyphs }),
        state.options.colorblindGlyphs,
      ),
      button(
        'Kurangi gerakan',
        () => setOptions({ reducedMotion: !state.options.reducedMotion }),
        state.options.reducedMotion,
      ),
      button(
        'Efek kilat',
        () => setOptions({ flashes: !state.options.flashes }),
        state.options.flashes,
      ),
    ];
    const caps = ([30, 60, 0] as const).map((cap) =>
      button(
        cap === 0 ? 'tanpa batas' : `${cap} FPS`,
        () => setOptions({ fpsCap: cap }),
        state.options.fpsCap === cap,
      ),
    );
    panel.replaceChildren(
      group('Scene', scenes),
      group('Panggung', stages),
      group('Kualitas', qualities),
      group('Lajur', lanes),
      group('Opsi', toggles),
      group('Batas', caps),
    );
  }

  function showStats(): void {
    if (!statsEl) return;
    const s = renderer.stats();
    const d = renderer.debugInfo();
    const gate = renderer.gateScreenY();
    statsEl.textContent = [
      `FPS ${s.fps}`,
      `draw call ${s.drawCalls}`,
      `kualitas ${s.quality as QualityLevel}`,
      `segitiga ${d.triangles}`,
      `frame ${d.frameMs.toFixed(1)} ms`,
      `kilatan/detik ${d.flashesLastSecond} (maks ${d.flashesMaxPerSecond})`,
      `gerbang y ${gate.toFixed(0)} px`,
    ].join('  .  ');
  }

  applyScene();
  window.setInterval(showStats, 250);
  Object.assign(window, {
    fbPreview: {
      renderer,
      stats: () => ({ ...renderer.stats(), ...renderer.debugInfo() }),
      bounds: () => renderer.laneScreenBounds(),
      gateY: () => renderer.gateScreenY(),
    },
  });
}

main();
