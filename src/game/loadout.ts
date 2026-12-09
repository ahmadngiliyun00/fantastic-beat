import { AppError } from '../core/errors';
import type { LoadoutService } from '../core/services';
import type {
  ActiveSkillSpec,
  CharacterId,
  CharacterInfo,
  GuitarId,
  GuitarInfo,
  Loadout,
  SessionModifiers,
} from '../core/types';

// Sumber angka dan nama: docs/02-DESAIN-GAME.md bagian 9.
// Teks pemain di sini (asal, bio, deskripsi skill) memang bagian kontrak CharacterInfo dan
// GuitarInfo, jadi tinggal bersama datanya, bukan di src/ui/teks.ts.

const CHARACTERS: readonly CharacterInfo[] = [
  {
    id: 'nara',
    name: 'Nara',
    origin: 'astronaut gitaris, visor bercahaya',
    bio: 'Nara berlatih gitar di kabin sempit selama misi panjang. Nada panjang jadi kebiasaannya karena di orbit tidak ada yang terburu-buru.',
    passive: { name: 'Napas Panjang', desc: 'Poin nada hold ×1,25.' },
    active: {
      name: 'Gravitasi Nol',
      desc: 'Selama 8 detik, semua jendela waktu ×1,4.',
      kind: 'gravitasi-nol',
      durationSec: 8,
      magnitude: 1.4,
    },
    colors: { primary: '#EAF2FF', secondary: '#2EE6C5' },
  },
  {
    id: 'bimo',
    name: 'Bimo',
    origin: 'mekanik stasiun orbit, jaket berlapis pelat',
    bio: 'Bimo merawat mesin stasiun orbit dan memperbaiki amplifier dengan kunci yang sama. Ia tidak gampang goyah saat ritme kacau.',
    passive: { name: 'Semangat Baja', desc: 'Kehilangan Daya Panggung saat meleset ×0,75.' },
    active: {
      name: 'Perisai Kilat',
      desc: '6 Meleset berikutnya dalam 12 detik tidak memutus combo dan tidak mengurangi Daya Panggung.',
      kind: 'perisai-kilat',
      durationSec: 12,
      magnitude: 6,
    },
    colors: { primary: '#FF8A4C', secondary: '#5A6A91' },
  },
  {
    id: 'zuzu',
    name: 'Zuzu',
    origin: 'alien ramah dari Planet Xylo, tiga mata, dua antena',
    bio: 'Zuzu menangkap ketukan lewat dua antenanya dan membaca jalur dengan tiga mata. Di Planet Xylo, musik adalah cara menyapa.',
    passive: { name: 'Ritme Alien', desc: 'Pengali naik tiap 8 nada, bukan 10.' },
    active: {
      name: 'Gema Ganda',
      desc: 'Selama 10 detik, poin ×2.',
      kind: 'gema-ganda',
      durationSec: 10,
      magnitude: 2,
    },
    colors: { primary: '#C77DFF', secondary: '#7CF2B0' },
  },
  {
    id: 'volta',
    name: 'Volta',
    origin: 'robot drumer bertenaga petir',
    bio: 'Volta dulu robot drumer di kapal kargo. Kumparan di bahunya menyimpan muatan dari setiap ketukan yang tepat.',
    passive: { name: 'Pengisi Daya', desc: 'Energi Fantastis terisi ×1,2.' },
    active: {
      name: 'Pemulihan',
      desc: 'Daya Panggung +40 seketika, lalu selama 10 detik penambahan Daya Panggung ×2.',
      kind: 'pemulihan',
      durationSec: 10,
      magnitude: 40,
    },
    colors: { primary: '#9AA8C7', secondary: '#FFC53D' },
  },
];

const GUITARS: readonly GuitarInfo[] = [
  {
    id: 'komet',
    name: 'Komet',
    desc: 'Seimbang di ketiga stat. Pilihan aman untuk lagu apa pun.',
    stats: { daya: 3, presisi: 3, arus: 3 },
    colors: { body: '#4DA8FF', accent: '#EAF2FF' },
  },
  {
    id: 'petir',
    name: 'Petir',
    desc: 'Condong ke skor. Bonus skor paling besar.',
    stats: { daya: 5, presisi: 2, arus: 2 },
    colors: { body: '#FFC53D', accent: '#24304F' },
  },
  {
    id: 'aurora',
    name: 'Aurora',
    desc: 'Condong ke ketepatan. Jendela waktu paling lebar.',
    stats: { daya: 2, presisi: 5, arus: 2 },
    colors: { body: '#1C8F86', accent: '#2EE6C5' },
  },
  {
    id: 'kuasar',
    name: 'Kuasar',
    desc: 'Condong ke energi. Energi Fantastis terisi paling cepat.',
    stats: { daya: 2, presisi: 2, arus: 5 },
    colors: { body: '#5B3FB8', accent: '#FFC53D' },
  },
];

const MS_PER_PRESISI = 2;
const SCORE_BONUS_PER_DAYA = 0.01;
const ENERGY_BONUS_PER_ARUS = 0.05;
const VOLTA_ENERGY_FACTOR = 1.2;
const ZUZU_MULTIPLIER_STEP = 8;
const DEFAULT_MULTIPLIER_STEP = 10;
const NARA_HOLD_MULTIPLIER = 1.25;
const BIMO_MISS_DRAIN_MULTIPLIER = 0.75;

// Perkalian desimal seperti 1,15 × 1,2 meninggalkan sisa 1e-16 yang ikut tersimpan di rekor
// dan snapshot. Empat angka desimal cukup karena semua nilai di tabel 9.3 paling banyak dua.
function roundRatio(value: number): number {
  return Math.round(value * 10000) / 10000;
}

function cloneCharacter(c: CharacterInfo): CharacterInfo {
  return {
    ...c,
    passive: { ...c.passive },
    active: { ...c.active },
    colors: { ...c.colors },
  };
}

function cloneGuitar(g: GuitarInfo): GuitarInfo {
  return { ...g, stats: { ...g.stats }, colors: { ...g.colors } };
}

function findCharacter(id: CharacterId): CharacterInfo {
  const found = CHARACTERS.find((c) => c.id === id);
  if (!found) {
    throw new AppError(
      'tidak-dikenal',
      'Karakter tersimpan tidak dikenal. Pilih ulang karakter di layar Karakter dan Gitar.',
    );
  }
  return found;
}

function findGuitar(id: GuitarId): GuitarInfo {
  const found = GUITARS.find((g) => g.id === id);
  if (!found) {
    throw new AppError(
      'tidak-dikenal',
      'Gitar tersimpan tidak dikenal. Pilih ulang gitar di layar Karakter dan Gitar.',
    );
  }
  return found;
}

function skillOf(c: CharacterInfo): ActiveSkillSpec {
  return { kind: c.active.kind, durationSec: c.active.durationSec, magnitude: c.active.magnitude };
}

export function createLoadoutService(): LoadoutService {
  return {
    characters() {
      return CHARACTERS.map(cloneCharacter);
    },
    guitars() {
      return GUITARS.map(cloneGuitar);
    },
    modifiers(loadout: Loadout): SessionModifiers {
      const character = findCharacter(loadout.characterId);
      const { daya, presisi, arus } = findGuitar(loadout.guitarId).stats;
      const characterEnergy = character.id === 'volta' ? VOLTA_ENERGY_FACTOR : 1;
      return {
        windowBonusMs: MS_PER_PRESISI * presisi,
        scoreMultiplier: roundRatio(1 + SCORE_BONUS_PER_DAYA * daya),
        energyGainMultiplier: roundRatio((1 + ENERGY_BONUS_PER_ARUS * arus) * characterEnergy),
        multiplierStep: character.id === 'zuzu' ? ZUZU_MULTIPLIER_STEP : DEFAULT_MULTIPLIER_STEP,
        holdScoreMultiplier: character.id === 'nara' ? NARA_HOLD_MULTIPLIER : 1,
        missLifeDrainMultiplier: character.id === 'bimo' ? BIMO_MISS_DRAIN_MULTIPLIER : 1,
        skill: skillOf(character),
      };
    },
  };
}
