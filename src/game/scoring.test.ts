import { describe, expect, it } from 'vitest';
import {
  START_LIFE,
  accuracyOf,
  energyGainFor,
  gradeFor,
  holdTickCount,
  holdTickPoints,
  isComboMilestone,
  lifeGainFor,
  missLifeLoss,
  multiplierFor,
  multiplierProgressFor,
  notePoints,
} from './scoring';

describe('multiplierFor', () => {
  it('naik tiap 10 nada sampai x4', () => {
    expect(multiplierFor(0, 10)).toBe(1);
    expect(multiplierFor(9, 10)).toBe(1);
    expect(multiplierFor(10, 10)).toBe(2);
    expect(multiplierFor(20, 10)).toBe(3);
    expect(multiplierFor(30, 10)).toBe(4);
    expect(multiplierFor(500, 10)).toBe(4);
  });

  it('naik tiap 8 nada untuk langkah 8', () => {
    expect(multiplierFor(7, 8)).toBe(1);
    expect(multiplierFor(8, 8)).toBe(2);
    expect(multiplierFor(16, 8)).toBe(3);
    expect(multiplierFor(24, 8)).toBe(4);
  });

  it('memperlakukan langkah tidak sah sebagai 1', () => {
    expect(multiplierFor(2, 0)).toBe(3);
  });
});

describe('multiplierProgressFor', () => {
  it('bergerak 0 sampai 1 menuju tingkat berikutnya dan 1 saat maksimum', () => {
    expect(multiplierProgressFor(0, 10)).toBe(0);
    expect(multiplierProgressFor(5, 10)).toBe(0.5);
    expect(multiplierProgressFor(10, 10)).toBe(0);
    expect(multiplierProgressFor(12, 8)).toBe(0.5);
    expect(multiplierProgressFor(30, 10)).toBe(1);
    expect(multiplierProgressFor(99, 10)).toBe(1);
  });
});

describe('notePoints dan holdTickPoints', () => {
  it('mengikuti rumus poin dan dibulatkan', () => {
    expect(notePoints('sempurna', 1, 1, 1)).toBe(100);
    expect(notePoints('bagus', 1, 1, 1)).toBe(70);
    expect(notePoints('oke', 1, 1, 1)).toBe(40);
    expect(notePoints('meleset', 4, 1, 1)).toBe(0);
    expect(notePoints('sempurna', 4, 1.05, 1)).toBe(420);
    expect(notePoints('sempurna', 4, 1.05, 2)).toBe(840);
    expect(notePoints('oke', 3, 1.03, 1)).toBe(124);
  });

  it('tick hold memakai 10 poin dan pengali hold', () => {
    expect(holdTickPoints(1, 1, 1, 1)).toBe(10);
    expect(holdTickPoints(2, 1.02, 1.25, 1)).toBe(26);
    expect(holdTickPoints(4, 1, 1, 2)).toBe(80);
  });

  it('menghitung jumlah tick hold tanpa galat pecahan', () => {
    expect(holdTickCount(0)).toBe(0);
    expect(holdTickCount(0.3)).toBe(3);
    expect(holdTickCount(1)).toBe(10);
    expect(holdTickCount(0.25)).toBe(2);
  });
});

describe('energi dan Daya Panggung', () => {
  it('memberi energi per penilaian, bonus tiap 25 combo, lalu dikali pengali', () => {
    expect(energyGainFor('sempurna', 1, 1)).toBe(2);
    expect(energyGainFor('bagus', 1, 1)).toBe(1);
    expect(energyGainFor('oke', 1, 1)).toBe(0.5);
    expect(energyGainFor('meleset', 0, 1)).toBe(0);
    expect(energyGainFor('sempurna', 25, 1)).toBe(7);
    expect(energyGainFor('oke', 50, 2)).toBe(11);
  });

  it('memberi Daya Panggung per penilaian dan mengurangi saat meleset', () => {
    expect(START_LIFE).toBe(60);
    expect(lifeGainFor('sempurna')).toBe(2);
    expect(lifeGainFor('bagus')).toBe(1.5);
    expect(lifeGainFor('oke')).toBe(0.5);
    expect(lifeGainFor('meleset')).toBe(0);
    expect(missLifeLoss('mudah', 1)).toBe(4);
    expect(missLifeLoss('sedang', 1)).toBe(6);
    expect(missLifeLoss('sulit', 1)).toBe(8);
    expect(missLifeLoss('ahli', 1)).toBe(10);
    expect(missLifeLoss('ahli', 0.75)).toBe(7.5);
  });
});

describe('isComboMilestone', () => {
  it('menandai 10, 25, 50, 100, lalu tiap 100', () => {
    const hits = [];
    for (let c = 1; c <= 400; c++) if (isComboMilestone(c)) hits.push(c);
    expect(hits).toEqual([10, 25, 50, 100, 200, 300, 400]);
  });
});

describe('accuracyOf dan gradeFor', () => {
  it('memakai bobot 1, 0,7, 0,4, 0', () => {
    expect(accuracyOf({ sempurna: 0, bagus: 0, oke: 0, meleset: 0 })).toBe(1);
    expect(accuracyOf({ sempurna: 90, bagus: 8, oke: 0, meleset: 2 })).toBeCloseTo(0.956);
    expect(accuracyOf({ sempurna: 1, bagus: 1, oke: 1, meleset: 1 })).toBeCloseTo(0.525);
  });

  it('menentukan peringkat di setiap ambang', () => {
    expect(gradeFor(1, false)).toBe('S');
    expect(gradeFor(0.95, false)).toBe('S');
    expect(gradeFor(0.9499, false)).toBe('A');
    expect(gradeFor(0.9, false)).toBe('A');
    expect(gradeFor(0.8999, false)).toBe('B');
    expect(gradeFor(0.8, false)).toBe('B');
    expect(gradeFor(0.7999, false)).toBe('C');
    expect(gradeFor(0.7, false)).toBe('C');
    expect(gradeFor(0.6999, false)).toBe('D');
    expect(gradeFor(0, false)).toBe('D');
    expect(gradeFor(1, true)).toBe('gagal');
  });
});
