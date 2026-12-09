// Kontrak bersama Fantastic Beat. Harus sama dengan docs/04-ARSITEKTUR.md Lampiran A.
import type { Group } from 'three';

/** Model 3D karakter. Dibuat oleh src/render/characters.ts (T09), dipakai renderer (T08). */
export interface CharacterModel {
  readonly group: Group;
  /** Memasang model gitar ke tangan karakter. */
  setGuitar(guitar: Group): void;
  /** dt detik; beatPhase 0 sampai 1; intensity 0 sampai 1 (energi musik dan combo). */
  update(dt: number, beatPhase: number, intensity: number): void;
  react(kind: 'kena' | 'meleset' | 'skill' | 'tonggak' | 'gagal'): void;
  dispose(): void;
}

//   src/render/characters.ts  createCharacterModel(id: CharacterId, quality: QualityLevel): CharacterModel
//   src/render/guitars.ts     createGuitarModel(id: GuitarId, quality: QualityLevel): Group
