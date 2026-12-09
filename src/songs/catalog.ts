import { badaiListrik } from './badaiListrik';
import { hujanMeteor } from './hujanMeteor';
import { langkahPertama } from './langkahPertama';
import { orbitNeon } from './orbitNeon';
import { planetXylo } from './planetXylo';
import type { SongDefinition } from './types';

/** Urutan tampil di daftar lagu: tutorial dulu, lalu dari yang paling ramah. */
export const SONGS: readonly SongDefinition[] = [
  langkahPertama,
  orbitNeon,
  planetXylo,
  badaiListrik,
  hujanMeteor,
];
