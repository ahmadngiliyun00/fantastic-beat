import { useEffect, useRef } from 'preact/hooks';
import type { Metronome } from '../../../../core/services';
import { LANE_STYLES } from '../../../../core/palette';
import { Ikon } from '../../../components';
import { TEKS_KALIBRASI } from '../../../teks';
import { PERIODE_KALIBRASI_MS, posisiKristal } from './kalibrasiLogika';

// Waktu tempuh kristal dari atas jalur ke gerbang. Tiga ketukan terlihat sekaligus.
const WAKTU_TEMPUH_MS = 1800;
const KRISTAL = 5;
// Gerbang di 82% tinggi jalur; sisanya ruang kristal yang sudah lewat.
const POSISI_GERBANG = 0.82;
const NYALA_MS = 90;
const SEGARKAN_JANGKAR_MS = 250;

export interface JalurPratinjauProps {
  metronome: Metronome;
  /** Offset visual dalam ms; dibaca tiap frame sehingga kristal bergeser saat slider digeser. */
  offsetMs: number;
}

/**
 * Jalur satu lajur dengan satu kristal per ketukan metronom. Posisi ditulis langsung ke elemen tiap
 * frame, tanpa render ulang Preact. Kristal tiba di gerbang pada waktu klik dikurangi offset visual.
 */
export function JalurPratinjau({ metronome, offsetMs }: JalurPratinjauProps) {
  const lajur = useRef<HTMLDivElement>(null);
  const gerbang = useRef<HTMLDivElement>(null);
  const kristal = useRef<Array<HTMLDivElement | null>>([]);
  const offset = useRef(offsetMs);
  offset.current = offsetMs;
  const gaya = LANE_STYLES[4][0];

  useEffect(() => {
    let bingkai = 0;
    let jangkar: number | null = null;
    let terakhirJangkar = -Infinity;

    const gambar = (): void => {
      const sekarang = performance.now();
      const kotak = lajur.current;
      if (kotak) {
        if (sekarang - terakhirJangkar > SEGARKAN_JANGKAR_MS) {
          const klik = metronome.clickTimesPerfMs();
          jangkar = klik.length > 0 ? (klik[klik.length - 1] as number) : null;
          terakhirJangkar = sekarang;
        }
        const tinggi = kotak.clientHeight;
        const off = offset.current;
        let tepat = false;
        if (jangkar !== null) {
          const awal = Math.ceil((sekarang - 200 + off - jangkar) / PERIODE_KALIBRASI_MS);
          for (let j = 0; j < KRISTAL; j++) {
            const el = kristal.current[j];
            if (!el) continue;
            const pos = posisiKristal(
              sekarang,
              jangkar,
              PERIODE_KALIBRASI_MS,
              off,
              WAKTU_TEMPUH_MS,
              awal + j,
            );
            if (pos < 0 || pos > 1.15) {
              el.style.visibility = 'hidden';
              continue;
            }
            el.style.visibility = 'visible';
            el.style.transform = `translateY(${pos * tinggi * POSISI_GERBANG}px)`;
            if (Math.abs((pos - 1) * WAKTU_TEMPUH_MS) < NYALA_MS) tepat = true;
          }
        }
        gerbang.current?.classList.toggle('pg-gerbang-nyala', tepat);
      }
      bingkai = requestAnimationFrame(gambar);
    };
    bingkai = requestAnimationFrame(gambar);
    return () => cancelAnimationFrame(bingkai);
  }, [metronome]);

  return (
    <div class="pg-jalur" role="img" aria-label={TEKS_KALIBRASI.jalurAria}>
      <div class="pg-jalur-lajur" ref={lajur} style={{ '--warna-lajur': gaya.color }}>
        {Array.from({ length: KRISTAL }, (_, i) => (
          <div
            key={i}
            class="pg-kristal pg-kristal-jalur"
            style={{ visibility: 'hidden' }}
            ref={(el) => {
              kristal.current[i] = el;
            }}
          >
            <Ikon nama={gaya.glyph} ukuran={20} />
          </div>
        ))}
        <div class="pg-gerbang" ref={gerbang} style={{ top: `${POSISI_GERBANG * 100}%` }} />
      </div>
    </div>
  );
}
