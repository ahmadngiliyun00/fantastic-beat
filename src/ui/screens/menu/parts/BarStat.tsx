import { TEKS_LOADOUT } from '../../../teks';

const PIP = 5;

export interface BarStatProps {
  label: string;
  /** 1 sampai 5. */
  nilai: number;
}

/** Bar stat gitar: lima pip heksagon, terisi sesuai nilai (docs/03 bagian 10). */
export function BarStat({ label, nilai }: BarStatProps) {
  const aman = Math.min(PIP, Math.max(0, Math.round(nilai)));
  return (
    <div class="bar-stat" role="img" aria-label={TEKS_LOADOUT.statAria(label, aman)}>
      <span class="bar-stat-label" aria-hidden="true">
        {label}
      </span>
      <span class="bar-stat-pip" aria-hidden="true">
        {Array.from({ length: PIP }, (_, i) => (
          <svg
            key={i}
            class={`pip ${i < aman ? 'pip-isi' : ''}`}
            width="22"
            height="24"
            viewBox="0 0 22 24"
          >
            <polygon points="11,1 21,6.5 21,17.5 11,23 1,17.5 1,6.5" />
          </svg>
        ))}
      </span>
    </div>
  );
}
