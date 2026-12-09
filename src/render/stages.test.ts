import { InstancedMesh } from 'three';
import { describe, expect, it } from 'vitest';
import type { StageId } from '../core/types';
import type { VisualOptions } from './context';
import { createFlashLimiter } from './flash';
import { QUALITY_PRESETS } from './quality';
import { createStage } from './stages';
import { VISUAL_DEFAULT, ctxOf } from './testkit';

const STAGES: StageId[] = ['orbit-neon', 'planet-xylo', 'badai-listrik'];

/** Menjalankan panggung 10 detik pada 60 FPS dengan ketukan 150 BPM dan energi penuh. */
function runStorm(visual: VisualOptions): {
  requests: number;
  granted: number;
  maxPerSecond: number;
} {
  const stage = createStage('badai-listrik', QUALITY_PRESETS.sedang);
  const limiter = createFlashLimiter();
  let requests = 0;
  let granted = 0;
  const beatSec = 60 / 150;
  let lastBeat = -1;
  for (let frame = 0; frame < 600; frame++) {
    const t = frame / 60;
    const beat = Math.floor(t / beatSec);
    const newBeat = beat !== lastBeat;
    lastBeat = beat;
    stage.update(
      ctxOf(
        null,
        { beatPhase: (t / beatSec) % 1, energy: 1, newBeat, newBar: newBeat && beat % 4 === 0 },
        () => {
          requests++;
          const ok = visual.flashes && !visual.reducedMotion && limiter.tryFlash(t * 1000);
          if (ok) granted++;
          return ok;
        },
      ),
      visual,
    );
  }
  stage.dispose();
  return { requests, granted, maxPerSecond: limiter.maxPerSecond };
}

describe('panggung', () => {
  it('ketiga panggung bisa dibangun, diperbarui, dan dibebaskan', () => {
    for (const id of STAGES) {
      const stage = createStage(id, QUALITY_PRESETS.rendah);
      expect(stage.group.children.length).toBeGreaterThan(0);
      stage.update(ctxOf(null, { energy: 1, newBeat: true, newBar: true }), VISUAL_DEFAULT);
      stage.skyFlash(1);
      stage.dispose();
    }
  });

  it('jumlah kristal latar mengikuti tingkat kualitas', () => {
    const spireCount = (q: 'rendah' | 'tinggi'): number => {
      const stage = createStage('planet-xylo', QUALITY_PRESETS[q]);
      const spires = stage.group.children.find((c) => c instanceof InstancedMesh);
      stage.dispose();
      return spires instanceof InstancedMesh ? spires.count : 0;
    };
    expect(spireCount('rendah')).toBe(QUALITY_PRESETS.rendah.spires);
    expect(spireCount('rendah')).toBeLessThan(spireCount('tinggi'));
  });

  it('badai listrik dengan efek kilat menyambar mengikuti ketukan, paling banyak 3 per detik', () => {
    const hasil = runStorm(VISUAL_DEFAULT);
    expect(hasil.granted).toBeGreaterThan(5);
    expect(hasil.maxPerSecond).toBeLessThanOrEqual(3);
  });

  it('efek kilat mati: tidak ada permintaan kilatan area besar', () => {
    const hasil = runStorm({ ...VISUAL_DEFAULT, flashes: false });
    expect(hasil.requests).toBe(0);
    expect(hasil.granted).toBe(0);
  });

  it('kurangi gerakan: sambaran kilat mati sama sekali', () => {
    const hasil = runStorm({ ...VISUAL_DEFAULT, reducedMotion: true });
    expect(hasil.requests).toBe(0);
  });
});
