/** Pergantian nada bass dihitung bila mulai dalam 1/8 ketukan dari ketukan. */
const BASS_CHANGE_TOLERANCE_BEATS = 1 / 8;

/**
 * Fase downbeat dengan skor tertinggi (06 bagian 4.7): kekuatan onset pita rendah di ketukan
 * ditambah 1 untuk setiap ketukan yang bertepatan dengan awal nada bass baru. Seri memilih fase
 * terkecil. lowStrength sejajar dengan beats.
 */
export function chooseDownbeatPhase(
  beats: readonly number[],
  lowStrength: readonly number[],
  bassChangeTimes: readonly number[],
  beatsPerBar: number,
): number {
  if (beats.length === 0) return 0;
  const scores = new Array<number>(beatsPerBar).fill(0);
  let changeIndex = 0;
  for (let i = 0; i < beats.length; i++) {
    const beat = beats[i] as number;
    const next = beats[i + 1];
    const prev = beats[i - 1];
    const period = next !== undefined ? next - beat : prev !== undefined ? beat - prev : 0.5;
    const tolerance = BASS_CHANGE_TOLERANCE_BEATS * period;
    while (
      changeIndex < bassChangeTimes.length &&
      (bassChangeTimes[changeIndex] as number) < beat - tolerance
    ) {
      changeIndex++;
    }
    const change = bassChangeTimes[changeIndex];
    const bass = change !== undefined && Math.abs(change - beat) <= tolerance ? 1 : 0;
    const phase = i % beatsPerBar;
    scores[phase] = (scores[phase] as number) + (lowStrength[i] ?? 0) + bass;
  }
  let best = 0;
  for (let p = 1; p < beatsPerBar; p++)
    if ((scores[p] as number) > (scores[best] as number)) best = p;
  return best;
}

export function downbeatsFromPhase(
  beats: readonly number[],
  phase: number,
  beatsPerBar: number,
): number[] {
  const out: number[] = [];
  for (let i = phase; i < beats.length; i += beatsPerBar) out.push(beats[i] as number);
  return out;
}
