import { NoToneMapping, SRGBColorSpace, Vector2, WebGLRenderer } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { AppError } from '../core/errors';
import type {
  FrameProvider,
  GameRenderer,
  RenderFrame,
  RenderOptions,
  SceneSpec,
} from '../core/services';
import type { LaneBounds, QualityLevel, SessionEvent } from '../core/types';
import type { ActiveScene, BeatPulse, BuildContext, FrameContext, VisualOptions } from './context';
import { createFlashLimiter } from './flash';
import { createFpsCounter, createFramePacer } from './pacing';
import {
  AUTO_START,
  QUALITY_PRESETS,
  createAutoQuality,
  createVsyncEstimator,
  effectivePixelRatio,
  frameCostMs,
} from './quality';
import { createActiveScene } from './scenes';

export const DEFAULT_RENDER_OPTIONS: RenderOptions = {
  quality: 'otomatis',
  reducedMotion: false,
  flashes: true,
  colorblindGlyphs: false,
  leftHanded: false,
  showFps: false,
  fpsCap: 60,
};

/** Tempo jam cadangan saat tidak ada FrameProvider, supaya panggung menu tetap berdenyut. */
const IDLE_BPM = 110;
const IDLE_BEATS_PER_BAR = 4;
/** dt dibatasi supaya animasi tidak melompat setelah tab tersembunyi atau jeda panjang. */
const MAX_DT = 0.1;

/** Informasi tambahan untuk halaman uji; bukan bagian kontrak GameRenderer. */
export interface RendererDebugInfo {
  frameMs: number;
  triangles: number;
  geometries: number;
  textures: number;
  flashesLastSecond: number;
  flashesMaxPerSecond: number;
  flashesTotal: number;
  pixelRatio: number;
}

export interface DebugGameRenderer extends GameRenderer {
  debugInfo(): RendererDebugInfo;
}

function toVisual(o: RenderOptions): VisualOptions {
  return {
    reducedMotion: o.reducedMotion,
    flashes: o.flashes,
    colorblindGlyphs: o.colorblindGlyphs,
    leftHanded: o.leftHanded,
  };
}

function idlePulse(nowMs: number, previous: { beat: number; bar: number }): BeatPulse {
  const beats = (nowMs / 1000) * (IDLE_BPM / 60);
  const beat = Math.floor(beats);
  const bar = Math.floor(beat / IDLE_BEATS_PER_BAR);
  const pulse: BeatPulse = {
    beatPhase: beats - beat,
    barPhase: (beats / IDLE_BEATS_PER_BAR) % 1,
    energy: 0.45 + 0.15 * Math.sin(nowMs / 4000),
    newBeat: beat !== previous.beat,
    newBar: bar !== previous.bar,
  };
  previous.beat = beat;
  previous.bar = bar;
  return pulse;
}

export function createDebugGameRenderer(): DebugGameRenderer {
  let options: RenderOptions = { ...DEFAULT_RENDER_OPTIONS };
  let spec: SceneSpec | null = null;
  let provider: FrameProvider | null = null;
  let container: HTMLElement | null = null;
  let renderer: WebGLRenderer | null = null;
  let composer: EffectComposer | null = null;
  let bloom: UnrealBloomPass | null = null;
  let active: ActiveScene | null = null;
  let resizeObserver: ResizeObserver | null = null;
  let rafId = 0;
  let disposed = false;

  const pacer = createFramePacer(options.fpsCap);
  const fps = createFpsCounter();
  const vsync = createVsyncEstimator();
  const auto = createAutoQuality(AUTO_START);
  const limiter = createFlashLimiter();
  let lastRaf = Number.NaN;
  let lastRender = Number.NaN;
  let lastFrameMs = 0;
  let drawCalls = 0;
  let triangles = 0;
  const idleState = { beat: -1, bar: -1 };
  const frameState = { beat: -1, bar: -1 };
  let width = 1;
  let height = 1;

  function currentQuality(): QualityLevel {
    return options.quality === 'otomatis' ? auto.level : options.quality;
  }

  function buildContext(): BuildContext {
    const quality = currentQuality();
    return { quality, preset: QUALITY_PRESETS[quality], visual: toVisual(options) };
  }

  function rebuildScene(): void {
    active?.dispose();
    active = null;
    if (!spec || !renderer) return;
    active = createActiveScene(spec, buildContext());
    active.resize(width, height);
    const next = active;
    composer?.passes.forEach((pass) => {
      if (pass instanceof RenderPass) {
        pass.scene = next.scene;
        pass.camera = next.camera;
      }
    });
  }

  function setupBloom(): void {
    if (!renderer) return;
    const wantBloom = QUALITY_PRESETS[currentQuality()].bloom;
    if (!wantBloom) {
      composer?.dispose();
      bloom?.dispose();
      composer = null;
      bloom = null;
      return;
    }
    if (composer || !active) return;
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(active.scene, active.camera));
    // Ambang tinggi: hanya kristal dan gerbang yang menyala yang ikut bersinar (DESIGN.md, anggaran glow).
    bloom = new UnrealBloomPass(new Vector2(width / 2, height / 2), 0.55, 0.35, 0.72);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(width, height);
  }

  /**
   * rebuild false dipakai kualitas otomatis di tengah lagu: hanya pixel ratio dan bloom yang
   * berganti, karena membangun ulang panggung menimbulkan jeda yang terasa saat bermain.
   * Kepadatan panggung baru ikut berubah pada setScene berikutnya.
   */
  function applyQuality(rebuild: boolean): void {
    if (!renderer) return;
    renderer.setPixelRatio(effectivePixelRatio(window.devicePixelRatio, currentQuality()));
    renderer.setSize(width, height, false);
    composer?.dispose();
    bloom?.dispose();
    composer = null;
    bloom = null;
    if (rebuild) rebuildScene();
    setupBloom();
  }

  function handleResize(): void {
    if (!container || !renderer) return;
    width = Math.max(1, container.clientWidth);
    height = Math.max(1, container.clientHeight);
    renderer.setSize(width, height, false);
    composer?.setSize(width, height);
    active?.resize(width, height);
  }

  function framePulse(frame: RenderFrame): BeatPulse {
    // RenderFrame tidak membawa indeks ketukan, jadi ketukan baru dikenali dari fase yang berbalik turun.
    const previousBeat = frameState.beat;
    const previousBar = frameState.bar;
    frameState.beat = frame.beatPhase;
    frameState.bar = frame.barPhase;
    return {
      beatPhase: frame.beatPhase,
      barPhase: frame.barPhase,
      energy: Math.min(1, Math.max(0, frame.musicEnergy)),
      newBeat: previousBeat >= 0 && frame.beatPhase + 0.5 < previousBeat,
      newBar: previousBar >= 0 && frame.barPhase + 0.5 < previousBar,
    };
  }

  function renderOnce(nowMs: number, dt: number): void {
    if (!renderer || !active) return;
    let frame: RenderFrame | null = null;
    try {
      frame = provider ? provider(nowMs) : null;
    } catch (cause) {
      // Galat di GameController tidak boleh menghentikan loop render; frame ini digambar tanpa nada.
      console.error('FrameProvider gagal', cause);
      frame = null;
    }
    const ctx: FrameContext = {
      nowMs,
      dt,
      frame,
      pulse: frame ? framePulse(frame) : idlePulse(nowMs, idleState),
      requestFlash: () => options.flashes && !options.reducedMotion && limiter.tryFlash(nowMs),
    };
    active.update(ctx);

    renderer.info.reset();
    if (composer) composer.render(dt);
    else renderer.render(active.scene, active.camera);
    drawCalls = renderer.info.render.calls;
    triangles = renderer.info.render.triangles;
  }

  function loop(nowMs: number): void {
    if (disposed) return;
    rafId = requestAnimationFrame(loop);
    const rafDelta = Number.isNaN(lastRaf) ? 0 : nowMs - lastRaf;
    lastRaf = nowMs;
    vsync.sample(rafDelta);
    if (!pacer.shouldRender(nowMs)) return;

    const started = performance.now();
    const dt = Number.isNaN(lastRender) ? 0 : Math.min(MAX_DT, (nowMs - lastRender) / 1000);
    lastRender = nowMs;
    renderOnce(nowMs, dt);
    fps.tick(nowMs);
    lastFrameMs = performance.now() - started;

    if (options.quality === 'otomatis' && rafDelta > 0) {
      const changed = auto.sample(nowMs, frameCostMs(rafDelta, lastFrameMs, vsync.intervalMs));
      if (changed) applyQuality(false);
    }
  }

  return {
    mount(target) {
      if (disposed) return;
      if (renderer) {
        if (container === target) return;
        target.appendChild(renderer.domElement);
        container = target;
        resizeObserver?.disconnect();
        resizeObserver?.observe(target);
        handleResize();
        return;
      }
      container = target;
      try {
        renderer = new WebGLRenderer({
          antialias: currentQuality() !== 'rendah',
          powerPreference: 'high-performance',
        });
      } catch (cause) {
        throw new AppError(
          'tidak-dikenal',
          'Panggung 3D tidak bisa dibuka karena perangkat ini tidak mendukung WebGL.',
          { cause },
        );
      }
      renderer.outputColorSpace = SRGBColorSpace;
      renderer.toneMapping = NoToneMapping;
      // Dihitung manual karena composer bloom memanggil render beberapa kali dalam satu frame.
      renderer.info.autoReset = false;
      const canvas = renderer.domElement;
      canvas.style.display = 'block';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.touchAction = 'none';
      target.appendChild(canvas);
      width = Math.max(1, target.clientWidth);
      height = Math.max(1, target.clientHeight);
      applyQuality(true);
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => handleResize());
        resizeObserver.observe(target);
      }
      rafId = requestAnimationFrame(loop);
    },
    setOptions(next) {
      const previous = options;
      const before = currentQuality();
      options = { ...next };
      pacer.setCap(options.fpsCap);
      if (options.quality === 'otomatis' && previous.quality !== 'otomatis') {
        auto.reset(performance.now(), previous.quality);
      }
      if (currentQuality() !== before) applyQuality(true);
      else active?.setVisual(toVisual(options));
    },
    setScene(next) {
      spec = next;
      frameState.beat = -1;
      frameState.bar = -1;
      if (!renderer) return;
      rebuildScene();
      setupBloom();
    },
    setFrameProvider(p) {
      provider = p;
      frameState.beat = -1;
      frameState.bar = -1;
    },
    onSessionEvent(e: SessionEvent) {
      active?.onSessionEvent(e, performance.now());
    },
    setLanePressed(lane, pressed) {
      active?.setLanePressed(lane, pressed, performance.now());
    },
    laneScreenBounds(): LaneBounds[] {
      return active ? active.laneScreenBounds() : [];
    },
    gateScreenY() {
      return active ? active.gateScreenY() : 0;
    },
    resize() {
      handleResize();
    },
    stats() {
      return {
        fps: fps.fps(performance.now()),
        drawCalls,
        quality: currentQuality(),
      };
    },
    debugInfo() {
      const now = performance.now();
      return {
        frameMs: lastFrameMs,
        triangles,
        geometries: renderer?.info.memory.geometries ?? 0,
        textures: renderer?.info.memory.textures ?? 0,
        flashesLastSecond: limiter.countInLastSecond(now),
        flashesMaxPerSecond: limiter.maxPerSecond,
        flashesTotal: limiter.total,
        pixelRatio: renderer?.getPixelRatio() ?? 0,
      };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      resizeObserver = null;
      active?.dispose();
      active = null;
      composer?.dispose();
      bloom?.dispose();
      composer = null;
      bloom = null;
      provider = null;
      if (renderer) {
        renderer.dispose();
        // Melepas konteks WebGL segera; Safari iOS membatasi jumlah konteks yang hidup.
        renderer.forceContextLoss();
        renderer.domElement.remove();
        renderer = null;
      }
      container = null;
    },
  };
}

/** Renderer permainan sesuai kontrak Lampiran A. */
export function createGameRenderer(): GameRenderer {
  return createDebugGameRenderer();
}
