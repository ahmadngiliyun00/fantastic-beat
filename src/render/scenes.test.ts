import { describe, expect, it } from 'vitest';
import { GATE_NDC_Y, ndcToPixels } from './layout';
import { QUALITY_PRESETS } from './quality';
import { createLoadoutScene, createMenuScene, createPlayScene, partnerOf } from './scenes';
import { VISUAL_DEFAULT, chartOf, ctxOf, frameAt } from './testkit';

const build = {
  quality: 'sedang' as const,
  preset: QUALITY_PRESETS.sedang,
  visual: VISUAL_DEFAULT,
};
const loadout = { characterId: 'nara', guitarId: 'komet' } as const;

function playScene(laneCount: 4 | 5, visual = VISUAL_DEFAULT) {
  return createPlayScene(
    {
      kind: 'permainan',
      stage: 'orbit-neon',
      chart: chartOf(laneCount, [{ t: 1, lane: 0, dur: 0 }]),
      loadout,
      noteSpeed: 2,
    },
    { ...build, visual },
  );
}

describe('scene permainan', () => {
  it('batas lajur di garis gerbang urut kiri ke kanan dan bersambung', () => {
    for (const [w, h] of [
      [390, 844],
      [1280, 720],
    ] as const) {
      for (const n of [4, 5] as const) {
        const scene = playScene(n);
        scene.resize(w, h);
        const bounds = scene.laneScreenBounds();
        expect(bounds).toHaveLength(n);
        bounds.forEach((b, i) => {
          expect(b.right).toBeGreaterThan(b.left);
          if (i > 0) expect(b.left).toBeCloseTo((bounds[i - 1] as { right: number }).right);
        });
        expect((bounds[0] as { left: number }).left).toBeGreaterThan(0);
        expect((bounds[n - 1] as { right: number }).right).toBeLessThan(w);
        expect(scene.gateScreenY()).toBeCloseTo(ndcToPixels(0, GATE_NDC_Y, w, h).y, 0);
        scene.dispose();
      }
    }
  });

  it('denyut kamera di awal birama, mati saat kurangi gerakan aktif', () => {
    const normal = playScene(4);
    normal.resize(1280, 720);
    const before = normal.camera.position.clone();
    normal.update(ctxOf(frameAt(1, 4), { newBar: true }));
    expect(normal.camera.position.distanceTo(before)).toBeGreaterThan(0);
    normal.update(ctxOf(frameAt(1.2, 4), {}, () => true, 0.2));
    expect(normal.camera.position.distanceTo(before)).toBeCloseTo(0);

    const tenang = playScene(4, { ...VISUAL_DEFAULT, reducedMotion: true });
    tenang.resize(1280, 720);
    const diam = tenang.camera.position.clone();
    tenang.update(ctxOf(frameAt(1, 4), { newBar: true }));
    expect(tenang.camera.position.distanceTo(diam)).toBe(0);
    normal.dispose();
    tenang.dispose();
  });

  it('kilatan skill meminta izin pembatas kilatan', () => {
    const scene = playScene(4);
    scene.resize(1280, 720);
    let asked = 0;
    scene.onSessionEvent({ type: 'skill-start', kind: 'gema-ganda', until: 5 }, 0);
    scene.update(ctxOf(frameAt(1, 4), {}, () => (asked++, false)));
    scene.update(ctxOf(frameAt(1.1, 4), {}, () => (asked++, false)));
    expect(asked).toBe(1);
    scene.dispose();
  });
});

describe('scene menu dan loadout', () => {
  it('dibangun dan diperbarui tanpa jalur, batas lajur kosong', () => {
    const menu = createMenuScene({ kind: 'menu', stage: 'planet-xylo', mood: 'judul' }, build);
    const pratinjau = createLoadoutScene(
      { kind: 'loadout', stage: 'badai-listrik', loadout },
      build,
    );
    for (const s of [menu, pratinjau]) {
      s.resize(390, 844);
      s.update(ctxOf(null, { newBeat: true }));
      expect(s.laneScreenBounds()).toEqual([]);
      s.dispose();
    }
  });

  it('rekan band selalu berbeda dari karakter pemain', () => {
    for (const c of ['nara', 'bimo', 'zuzu', 'volta'] as const) {
      expect(partnerOf(c, 'komet')[0]).not.toBe(c);
    }
  });
});
