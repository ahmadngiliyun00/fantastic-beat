export interface FMeasure {
  precision: number;
  recall: number;
  f: number;
}

/**
 * F-measure onset seperti mir_eval onset.f_measure (jendela bawaan 50 ms). Setiap rujukan
 * dan estimasi dipasangkan paling banyak sekali. Pada garis waktu dengan jendela tetap,
 * pemasangan rakus dari kiri ke kanan sudah memberi pasangan terbanyak.
 */
export function onsetFMeasure(
  reference: readonly number[],
  estimated: readonly number[],
  window = 0.05,
): FMeasure {
  if (reference.length === 0 || estimated.length === 0) return { precision: 0, recall: 0, f: 0 };
  const ref = [...reference].sort((a, b) => a - b);
  const est = [...estimated].sort((a, b) => a - b);
  // Toleransi kecil agar selisih tepat 50 ms tidak gagal karena pembulatan floating point.
  const limit = window + 1e-9;
  let i = 0;
  let j = 0;
  let matched = 0;
  while (i < ref.length && j < est.length) {
    const r = ref[i] as number;
    const e = est[j] as number;
    if (Math.abs(r - e) <= limit) {
      matched++;
      i++;
      j++;
    } else if (e < r) {
      j++;
    } else {
      i++;
    }
  }
  const precision = matched / est.length;
  const recall = matched / ref.length;
  const f = matched === 0 ? 0 : (2 * precision * recall) / (precision + recall);
  return { precision, recall, f };
}
