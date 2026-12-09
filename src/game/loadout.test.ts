import { describe, expect, it } from 'vitest';
import { isAppError } from '../core/errors';
import type { CharacterId, GuitarId, Loadout, SessionModifiers } from '../core/types';
import { createLoadoutService } from './loadout';

const CHARACTER_IDS: CharacterId[] = ['nara', 'bimo', 'zuzu', 'volta'];
const GUITAR_IDS: GuitarId[] = ['komet', 'petir', 'aurora', 'kuasar'];

// Angka harapan disalin dari tabel 02-DESAIN-GAME.md bagian 7.1, 9.1, dan 9.3,
// bukan dihitung ulang dengan rumus yang sama dengan implementasi.
const GUITAR_EXPECTED: Record<
  GuitarId,
  { windowBonusMs: number; scoreMultiplier: number; energy: number; energyVolta: number }
> = {
  komet: { windowBonusMs: 6, scoreMultiplier: 1.03, energy: 1.15, energyVolta: 1.38 },
  petir: { windowBonusMs: 4, scoreMultiplier: 1.05, energy: 1.1, energyVolta: 1.32 },
  aurora: { windowBonusMs: 10, scoreMultiplier: 1.02, energy: 1.1, energyVolta: 1.32 },
  kuasar: { windowBonusMs: 4, scoreMultiplier: 1.02, energy: 1.25, energyVolta: 1.5 },
};

const CHARACTER_EXPECTED: Record<
  CharacterId,
  Pick<
    SessionModifiers,
    'multiplierStep' | 'holdScoreMultiplier' | 'missLifeDrainMultiplier' | 'skill'
  >
> = {
  nara: {
    multiplierStep: 10,
    holdScoreMultiplier: 1.25,
    missLifeDrainMultiplier: 1,
    skill: { kind: 'gravitasi-nol', durationSec: 8, magnitude: 1.4 },
  },
  bimo: {
    multiplierStep: 10,
    holdScoreMultiplier: 1,
    missLifeDrainMultiplier: 0.75,
    skill: { kind: 'perisai-kilat', durationSec: 12, magnitude: 6 },
  },
  zuzu: {
    multiplierStep: 8,
    holdScoreMultiplier: 1,
    missLifeDrainMultiplier: 1,
    skill: { kind: 'gema-ganda', durationSec: 10, magnitude: 2 },
  },
  volta: {
    multiplierStep: 10,
    holdScoreMultiplier: 1,
    missLifeDrainMultiplier: 1,
    skill: { kind: 'pemulihan', durationSec: 10, magnitude: 40 },
  },
};

const COMBINATIONS: Array<[CharacterId, GuitarId]> = CHARACTER_IDS.flatMap((c) =>
  GUITAR_IDS.map((g): [CharacterId, GuitarId] => [c, g]),
);

describe('createLoadoutService: data karakter', () => {
  const service = createLoadoutService();

  it('memuat empat karakter dengan urutan dan nama dari dokumen desain', () => {
    const list = service.characters();
    expect(list.map((c) => c.id)).toEqual(CHARACTER_IDS);
    expect(list.map((c) => c.name)).toEqual(['Nara', 'Bimo', 'Zuzu', 'Volta']);
  });

  it('memberi nama skill pasif dan aktif sesuai tabel 9.1', () => {
    const byId = Object.fromEntries(service.characters().map((c) => [c.id, c]));
    expect(byId.nara?.passive.name).toBe('Napas Panjang');
    expect(byId.nara?.active.name).toBe('Gravitasi Nol');
    expect(byId.bimo?.passive.name).toBe('Semangat Baja');
    expect(byId.bimo?.active.name).toBe('Perisai Kilat');
    expect(byId.zuzu?.passive.name).toBe('Ritme Alien');
    expect(byId.zuzu?.active.name).toBe('Gema Ganda');
    expect(byId.volta?.passive.name).toBe('Pengisi Daya');
    expect(byId.volta?.active.name).toBe('Pemulihan');
  });

  it('spesifikasi skill aktif di data karakter sama dengan tabel ActiveSkillSpec', () => {
    for (const c of service.characters()) {
      const { kind, durationSec, magnitude } = c.active;
      expect({ kind, durationSec, magnitude }).toEqual(CHARACTER_EXPECTED[c.id].skill);
    }
  });

  it('setiap teks karakter terisi dan warna berupa hex enam digit', () => {
    for (const c of service.characters()) {
      for (const text of [c.origin, c.bio, c.passive.desc, c.active.desc]) {
        expect(text.trim().length).toBeGreaterThan(0);
        expect(text).not.toMatch(/\u2014|\u0026/);
      }
      expect(c.colors.primary).toMatch(/^#[0-9A-F]{6}$/);
      expect(c.colors.secondary).toMatch(/^#[0-9A-F]{6}$/);
    }
  });
});

describe('createLoadoutService: data gitar', () => {
  const service = createLoadoutService();

  it('memuat empat gitar dengan stat persis dari tabel 9.2', () => {
    const stats = Object.fromEntries(service.guitars().map((g) => [g.id, g.stats]));
    expect(service.guitars().map((g) => g.id)).toEqual(GUITAR_IDS);
    expect(stats).toEqual({
      komet: { daya: 3, presisi: 3, arus: 3 },
      petir: { daya: 5, presisi: 2, arus: 2 },
      aurora: { daya: 2, presisi: 5, arus: 2 },
      kuasar: { daya: 2, presisi: 2, arus: 5 },
    });
  });

  it('total stat tiap gitar 9 dan setiap stat di rentang 1 sampai 5', () => {
    for (const g of service.guitars()) {
      const { daya, presisi, arus } = g.stats;
      expect(daya + presisi + arus).toBe(9);
      for (const v of [daya, presisi, arus]) {
        expect(Number.isInteger(v)).toBe(true);
        expect(v).toBeGreaterThanOrEqual(1);
        expect(v).toBeLessThanOrEqual(5);
      }
    }
  });

  it('setiap gitar punya nama, deskripsi, dan warna yang valid', () => {
    for (const g of service.guitars()) {
      expect(g.name.length).toBeGreaterThan(0);
      expect(g.desc.trim().length).toBeGreaterThan(0);
      expect(g.desc).not.toMatch(/\u2014|\u0026/);
      expect(g.colors.body).toMatch(/^#[0-9A-F]{6}$/);
      expect(g.colors.accent).toMatch(/^#[0-9A-F]{6}$/);
    }
    expect(service.guitars().map((g) => g.name)).toEqual(['Komet', 'Petir', 'Aurora', 'Kuasar']);
  });
});

describe('createLoadoutService: modifiers untuk 16 kombinasi', () => {
  const service = createLoadoutService();

  it.each(COMBINATIONS)('%s dengan %s sesuai tabel 9.3', (characterId, guitarId) => {
    const m = service.modifiers({ characterId, guitarId });
    const g = GUITAR_EXPECTED[guitarId];
    const c = CHARACTER_EXPECTED[characterId];

    expect(m.windowBonusMs).toBe(g.windowBonusMs);
    expect(m.scoreMultiplier).toBeCloseTo(g.scoreMultiplier, 10);
    expect(m.energyGainMultiplier).toBeCloseTo(
      characterId === 'volta' ? g.energyVolta : g.energy,
      10,
    );
    expect(m.multiplierStep).toBe(c.multiplierStep);
    expect(m.holdScoreMultiplier).toBe(c.holdScoreMultiplier);
    expect(m.missLifeDrainMultiplier).toBe(c.missLifeDrainMultiplier);
    expect(m.skill).toEqual(c.skill);
  });

  it('nilai pecahan tidak membawa sisa galat floating point', () => {
    const m = service.modifiers({ characterId: 'volta', guitarId: 'komet' });
    expect(m.energyGainMultiplier).toBe(1.38);
    expect(service.modifiers({ characterId: 'nara', guitarId: 'komet' }).energyGainMultiplier).toBe(
      1.15,
    );
    expect(service.modifiers({ characterId: 'nara', guitarId: 'komet' }).scoreMultiplier).toBe(
      1.03,
    );
  });
});

describe('createLoadoutService: keamanan data', () => {
  it('mengubah hasil kembalian tidak mengubah data layanan', () => {
    const service = createLoadoutService();
    const characters = service.characters();
    const first = characters[0];
    if (!first) throw new Error('data karakter kosong');
    first.name = 'Ubah';
    first.active.magnitude = 99;
    const guitar = service.guitars()[0];
    if (!guitar) throw new Error('data gitar kosong');
    guitar.stats.daya = 5;

    const skill = service.modifiers({ characterId: 'nara', guitarId: 'komet' }).skill;
    skill.magnitude = 7;

    expect(service.characters()[0]?.name).toBe('Nara');
    expect(service.characters()[0]?.active.magnitude).toBe(1.4);
    expect(service.guitars()[0]?.stats.daya).toBe(3);
    expect(service.modifiers({ characterId: 'nara', guitarId: 'komet' }).skill.magnitude).toBe(1.4);
    expect(service.modifiers({ characterId: 'nara', guitarId: 'komet' }).scoreMultiplier).toBe(
      1.03,
    );
  });

  it('menolak loadout dengan id yang tidak dikenal memakai AppError berpesan Indonesia', () => {
    const service = createLoadoutService();
    // Loadout rusak bisa datang dari simpanan lama, jadi tipe sengaja dilonggarkan di sini.
    const badCharacter = { characterId: 'rocky', guitarId: 'komet' } as unknown as Loadout;
    const badGuitar = { characterId: 'nara', guitarId: 'bintang' } as unknown as Loadout;

    for (const bad of [badCharacter, badGuitar]) {
      let caught: unknown = null;
      try {
        service.modifiers(bad);
      } catch (error) {
        caught = error;
      }
      expect(isAppError(caught)).toBe(true);
      if (isAppError(caught)) {
        expect(caught.code).toBe('tidak-dikenal');
        expect(caught.message).toMatch(/Karakter dan Gitar/);
      }
    }
  });
});
