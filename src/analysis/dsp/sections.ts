import type { Section } from '../../core/types';

/** Bagian 1 di t = 0, lalu satu bagian baru tiap barsPerSection birama sejak downbeat pertama. */
export function sectionsFromDownbeats(
  downbeats: readonly number[],
  barsPerSection: number,
): Section[] {
  const sections: Section[] = [{ t: 0, label: 'Bagian 1' }];
  for (let i = barsPerSection; i < downbeats.length; i += barsPerSection) {
    sections.push({ t: downbeats[i] as number, label: `Bagian ${sections.length + 1}` });
  }
  return sections;
}
