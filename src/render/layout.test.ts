import { describe, expect, it } from 'vitest';
import {
  GATE_NDC_Y,
  PAST_DISTANCE,
  TRACK_LENGTH,
  boundsFromEdges,
  gameCameraPose,
  laneCenterX,
  laneEdgesX,
  ndcToPixels,
  noteZ,
  placeNote,
  trackScreenFraction,
  trackSpeed,
  visibleNoteRange,
  visibleSeconds,
} from './layout';

describe('waktu tampak dan posisi nada', () => {
  it('waktu tampak 2,4 dibagi kecepatan nada', () => {
    expect(visibleSeconds(1)).toBeCloseTo(2.4);
    expect(visibleSeconds(2)).toBeCloseTo(1.2);
    expect(visibleSeconds(4)).toBeCloseTo(0.6);
  });

  it('kecepatan di luar rentang 1 sampai 4 dibatasi', () => {
    expect(visibleSeconds(0)).toBeCloseTo(2.4);
    expect(visibleSeconds(9)).toBeCloseTo(0.6);
    expect(visibleSeconds(Number.NaN)).toBeCloseTo(1.2);
  });

  it('nada tepat di gerbang saat waktunya, di ujung jalur saat waktu tampak tersisa', () => {
    const speed = trackSpeed(2);
    expect(noteZ(10, 10, speed)).toBeCloseTo(0);
    expect(noteZ(10 + visibleSeconds(2), 10, speed)).toBeCloseTo(-TRACK_LENGTH);
    expect(noteZ(9.9, 10, speed)).toBeGreaterThan(0);
  });
});

describe('posisi lajur', () => {
  it('4 lajur simetris terhadap tengah', () => {
    expect(laneCenterX(0, 4, false)).toBeCloseTo(-1.5);
    expect(laneCenterX(3, 4, false)).toBeCloseTo(1.5);
  });

  it('mode kidal mencerminkan posisi lajur', () => {
    for (const n of [4, 5] as const) {
      for (let lane = 0; lane < n; lane++) {
        expect(laneCenterX(lane, n, true)).toBeCloseTo(-laneCenterX(lane, n, false));
      }
    }
    expect(laneCenterX(2, 5, true)).toBeCloseTo(0);
  });

  it('tepi lajur berjumlah laneCount + 1 dan menjadi batas kiri ke kanan', () => {
    const edges = laneEdgesX(5);
    expect(edges).toHaveLength(6);
    expect(edges[0]).toBeCloseTo(-2.5);
    expect(edges[5]).toBeCloseTo(2.5);
    const bounds = boundsFromEdges([10, 20, 30]);
    expect(bounds).toEqual([
      { left: 10, right: 20 },
      { left: 20, right: 30 },
    ]);
  });

  it('NDC ke piksel', () => {
    expect(ndcToPixels(-1, 1, 400, 800)).toEqual({ x: 0, y: 0 });
    expect(ndcToPixels(0, GATE_NDC_Y, 400, 800).y).toBeCloseTo(580);
  });
});

describe('pose kamera', () => {
  it('lebar jalur di gerbang mengisi bagian layar yang ditargetkan', () => {
    for (const aspect of [390 / 844, 1280 / 720]) {
      for (const n of [4, 5] as const) {
        const pose = gameCameraPose(aspect, n);
        const [, cy, cz] = pose.position;
        const [, ty, tz] = pose.target;
        // Proyeksi titik tepi kanan gerbang dengan kamera perspektif sederhana.
        const fx = 0;
        const fy = ty - cy;
        const fz = tz - cz;
        const fl = Math.hypot(fx, fy, fz);
        const forward = [fx / fl, fy / fl, fz / fl] as const;
        const up = [0, -forward[2], forward[1]] as const;
        const point = [n / 2, -cy, -cz] as const;
        const depth = point[1] * forward[1] + point[2] * forward[2];
        const tanHalf = Math.tan((pose.fov / 2) * (Math.PI / 180));
        const ndcX = point[0] / (depth * tanHalf * aspect);
        const ndcY = (point[1] * up[1] + point[2] * up[2]) / (depth * tanHalf);
        expect(ndcX).toBeCloseTo(trackScreenFraction(aspect), 5);
        expect(ndcY).toBeCloseTo(GATE_NDC_Y, 5);
      }
    }
  });
});

describe('rentang nada terlihat', () => {
  const times = [1, 2, 3, 4, 5, 6];

  it('memilih nada di jendela waktu', () => {
    expect(visibleNoteRange(times, 2.5, 4.5, 0)).toEqual([2, 4]);
  });

  it('memperluas ke belakang untuk hold panjang', () => {
    expect(visibleNoteRange(times, 2.5, 4.5, 1)).toEqual([1, 4]);
  });

  it('kosong bila jendela sebelum nada pertama', () => {
    const [a, b] = visibleNoteRange(times, -5, 0.5, 0);
    expect(b - a).toBe(0);
  });

  it('nada tepat di batas akhir ikut', () => {
    expect(visibleNoteRange(times, 0, 3, 0)).toEqual([0, 3]);
  });
});

describe('penempatan nada', () => {
  const speed = 10;

  it('nada tap menunggu berada di depan gerbang', () => {
    const p = placeNote({ t: 2, dur: 0 }, 'menunggu', 1, speed);
    expect(p.headZ).toBeCloseTo(-10);
    expect(p.body).toBeNull();
    expect(p.look).toBe('normal');
  });

  it('nada kena dan selesai tidak digambar', () => {
    expect(placeNote({ t: 2, dur: 0 }, 'kena', 2, speed).headZ).toBeNull();
    expect(placeNote({ t: 2, dur: 0 }, 'selesai', 2, speed).headZ).toBeNull();
    expect(placeNote({ t: 2, dur: 1 }, 'selesai', 3, speed)).toEqual({
      headZ: null,
      body: null,
      look: 'normal',
    });
  });

  it('sisa hold yang dilepas terlalu awal tampil redup sampai gerbang', () => {
    const p = placeNote({ t: 2, dur: 1 }, 'selesai', 2.5, speed);
    expect(p.headZ).toBeNull();
    expect(p.look).toBe('redup');
    expect(p.body).not.toBeNull();
    expect((p.body as [number, number])[0]).toBeCloseTo(-5);
    expect((p.body as [number, number])[1]).toBeCloseTo(0);
  });

  it('nada meleset redup dan tetap bergerak melewati gerbang', () => {
    const p = placeNote({ t: 2, dur: 0 }, 'meleset', 2.1, speed);
    expect(p.look).toBe('redup');
    expect(p.headZ).toBeCloseTo(1);
    expect(
      placeNote({ t: 2, dur: 0 }, 'meleset', 2 + (PAST_DISTANCE + 1) / speed, speed).headZ,
    ).toBeNull();
  });

  it('badan hold memendek saat ditahan', () => {
    const awal = placeNote({ t: 2, dur: 1 }, 'ditahan', 2.2, speed);
    const akhir = placeNote({ t: 2, dur: 1 }, 'ditahan', 2.7, speed);
    expect(awal.headZ).toBe(0);
    expect(awal.body).not.toBeNull();
    expect(akhir.body).not.toBeNull();
    const panjangAwal = (awal.body as [number, number])[1] - (awal.body as [number, number])[0];
    const panjangAkhir = (akhir.body as [number, number])[1] - (akhir.body as [number, number])[0];
    expect(panjangAwal).toBeCloseTo(8);
    expect(panjangAkhir).toBeCloseTo(3);
  });

  it('badan hold dipotong di ujung jalur', () => {
    const p = placeNote({ t: 2, dur: 10 }, 'menunggu', 1.5, speed);
    expect(p.body).not.toBeNull();
    expect((p.body as [number, number])[0]).toBeCloseTo(-TRACK_LENGTH);
  });
});
