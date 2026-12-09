import { Color, Matrix4, Vector3 } from 'three';
import type { InstancedMesh, Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { LANE_STYLES } from '../core/palette';
import { laneCenterX } from './layout';
import { QUALITY_PRESETS } from './quality';
import { VISUAL_DEFAULT, chartOf, ctxOf, frameAt } from './testkit';
import { createTrack } from './track';

function instancedOf(track: ReturnType<typeof createTrack>, name: string): InstancedMesh {
  const mesh = track.group.getObjectByName(name);
  if (!mesh) throw new Error(`mesh ${name} tidak ada`);
  return mesh as InstancedMesh;
}

function positionOf(mesh: InstancedMesh, index: number): Vector3 {
  const m = new Matrix4();
  mesh.getMatrixAt(index, m);
  return new Vector3().setFromMatrixPosition(m);
}

const preset = QUALITY_PRESETS.sedang;

describe('jalur nada', () => {
  it('kristal nada mengikuti lajur dan waktu, satu instans per nada terlihat', () => {
    const chart = chartOf(4, [
      { t: 1, lane: 0, dur: 0 },
      { t: 1.5, lane: 3, dur: 0 },
      { t: 9, lane: 1, dur: 0 },
    ]);
    const track = createTrack(chart, 2, preset, VISUAL_DEFAULT);
    track.update(ctxOf(frameAt(1, 4)));
    const crystals = instancedOf(track, 'kristal');
    expect(crystals.count).toBe(2);
    expect(positionOf(crystals, 0).x).toBeCloseTo(laneCenterX(0, 4, false));
    expect(positionOf(crystals, 0).z).toBeCloseTo(0);
    expect(positionOf(crystals, 1).z).toBeLessThan(0);
    track.dispose();
  });

  it('mode kidal mencerminkan posisi lajur tanpa mengubah warna lajur', () => {
    const chart = chartOf(5, [{ t: 1, lane: 0, dur: 0 }]);
    const track = createTrack(chart, 2, preset, { ...VISUAL_DEFAULT, leftHanded: true });
    track.update(ctxOf(frameAt(1, 5)));
    const crystals = instancedOf(track, 'kristal');
    expect(positionOf(crystals, 0).x).toBeCloseTo(2);
    const color = new Color();
    crystals.getColorAt(0, color);
    const toska = new Color((LANE_STYLES[5][0] as { color: string }).color);
    expect(color.r).toBeCloseTo(toska.r);
    expect(color.g).toBeCloseTo(toska.g);
    const gateGlyph = track.group.getObjectByName('simbol-gerbang-0') as Mesh;
    expect(gateGlyph.position.x).toBeCloseTo(2);
    track.dispose();
  });

  it('simbol lajur menambah simbol di muka kristal hanya saat opsinya aktif', () => {
    const chart = chartOf(4, [
      { t: 1, lane: 0, dur: 0 },
      { t: 1.2, lane: 3, dur: 0 },
    ]);
    const polos = createTrack(chart, 2, preset, VISUAL_DEFAULT);
    polos.update(ctxOf(frameAt(1, 4)));
    expect(instancedOf(polos, 'simbol-segitiga').count).toBe(0);
    polos.setVisual({ ...VISUAL_DEFAULT, colorblindGlyphs: true });
    polos.update(ctxOf(frameAt(1, 4)));
    expect(instancedOf(polos, 'simbol-segitiga').count).toBe(1);
    expect(instancedOf(polos, 'simbol-plus').count).toBe(1);
    expect(polos.group.getObjectByName('simbol-belah-ketupat')).toBeUndefined();
    polos.dispose();
  });

  it('nada meleset tampil lebih redup dari nada biasa', () => {
    const chart = chartOf(4, [
      { t: 1, lane: 2, dur: 0 },
      { t: 1.05, lane: 2, dur: 0 },
    ]);
    const track = createTrack(chart, 2, preset, VISUAL_DEFAULT);
    track.update(ctxOf(frameAt(1.02, 4, ['meleset', 'menunggu'])));
    const crystals = instancedOf(track, 'kristal');
    expect(crystals.count).toBe(2);
    const redup = new Color();
    const biasa = new Color();
    crystals.getColorAt(0, redup);
    crystals.getColorAt(1, biasa);
    expect(redup.getHSL({ h: 0, s: 0, l: 0 }).l).toBeLessThan(biasa.getHSL({ h: 0, s: 0, l: 0 }).l);
    track.dispose();
  });

  it('badan hold memendek saat ditahan', () => {
    const chart = chartOf(4, [{ t: 1, lane: 1, dur: 1 }]);
    const track = createTrack(chart, 2, preset, VISUAL_DEFAULT);
    const holds = instancedOf(track, 'badan-hold');
    const lengthAt = (t: number): number => {
      track.update(ctxOf(frameAt(t, 4, ['ditahan'])));
      const m = new Matrix4();
      holds.getMatrixAt(0, m);
      return new Vector3().setFromMatrixScale(m).z;
    };
    const awal = lengthAt(1.1);
    const akhir = lengthAt(1.7);
    expect(holds.count).toBe(1);
    expect(akhir).toBeLessThan(awal);
    track.dispose();
  });

  it('garis birama tampil, ketukan pertama birama lebih tebal', () => {
    const track = createTrack(chartOf(4, []), 2, preset, VISUAL_DEFAULT);
    track.update(ctxOf(frameAt(0, 4)));
    const lines = instancedOf(track, 'garis-ketukan');
    expect(lines.count).toBeGreaterThan(1);
    const thickness = (i: number): number => {
      const m = new Matrix4();
      lines.getMatrixAt(i, m);
      return new Vector3().setFromMatrixScale(m).z;
    };
    expect(thickness(0)).toBeGreaterThan(thickness(1));
    track.dispose();
  });

  it('kena memicu serpih, kurangi gerakan menggantinya dengan satu kristal memudar', () => {
    const chart = chartOf(4, [{ t: 1, lane: 0, dur: 0 }]);
    const judgement = { kind: 'sempurna', noteId: 0, lane: 0, deltaMs: 0, t: 1 } as const;
    const normal = createTrack(chart, 2, preset, VISUAL_DEFAULT);
    normal.judgement(judgement);
    normal.update(ctxOf(frameAt(1, 4)));
    expect(instancedOf(normal, 'serpih').count).toBe(6);
    const tenang = createTrack(chart, 2, preset, { ...VISUAL_DEFAULT, reducedMotion: true });
    tenang.judgement(judgement);
    tenang.update(ctxOf(frameAt(1, 4)));
    expect(instancedOf(tenang, 'serpih').count).toBe(1);
    normal.update(ctxOf(frameAt(1.3, 4), {}, () => true, 0.25));
    expect(instancedOf(normal, 'serpih').count).toBe(0);
    normal.dispose();
    tenang.dispose();
  });

  it('retakan kilat pengali hanya muncul saat kurangi gerakan mati', () => {
    const chart = chartOf(4, []);
    const normal = createTrack(chart, 2, preset, VISUAL_DEFAULT);
    normal.multiplierUp();
    expect(normal.group.getObjectByName('retakan')?.visible).toBe(true);
    const tenang = createTrack(chart, 2, preset, { ...VISUAL_DEFAULT, reducedMotion: true });
    tenang.multiplierUp();
    expect(tenang.group.getObjectByName('retakan')?.visible).toBe(false);
    normal.dispose();
    tenang.dispose();
  });

  it('gerbang menyala saat ditekan lalu padam dalam 80 ms', () => {
    const track = createTrack(chartOf(4, []), 2, preset, VISUAL_DEFAULT);
    track.setLanePressed(2, true);
    track.update(ctxOf(null, {}, () => true, 0.01));
    expect(instancedOf(track, 'cahaya-gerbang').visible).toBe(true);
    track.update(ctxOf(null, {}, () => true, 0.08));
    expect(instancedOf(track, 'cahaya-gerbang').visible).toBe(false);
    track.dispose();
  });
});
