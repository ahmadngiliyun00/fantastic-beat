import type { JSX } from 'preact';

// Ikon buatan sendiri: kanvas 24 x 24, garis 2 px, sambungan miter, ujung square, warna currentColor
// (DESIGN.md, Ikon antarmuka). Sudut 45 derajat mengikuti motif kristal, tanpa lengkung kecuali
// simbol lajur bulat.

export type NamaIkon =
  | 'jeda'
  | 'lanjut'
  | 'ulang'
  | 'simpan'
  | 'muat'
  | 'pengaturan'
  | 'kembali'
  | 'tambah'
  | 'hapus'
  | 'berkasMusik'
  | 'perangkat'
  | 'centang'
  | 'silang'
  | 'tahapBerjalan'
  | 'tahapBelum'
  | 'peringatan'
  | 'segitiga'
  | 'bulat'
  | 'belah-ketupat'
  | 'kotak'
  | 'plus';

const BENTUK: Record<NamaIkon, JSX.Element> = {
  jeda: <path d="M8 5v14M16 5v14" />,
  lanjut: <polygon points="7,4 19,12 7,20" />,
  ulang: <path d="M7 15V7h10v10h-7M13 14l-3 3 3 3" />,
  simpan: <path d="M4 4h12l4 4v12H4zM8 4v5h7V4M8 20v-6h8v6" />,
  muat: <path d="M4 9v11h16V9M12 15V3M8 7l4-4 4 4" />,
  pengaturan: <path d="M12 2l8 5v10l-8 5-8-5V7zM12 9l3 1.5v3L12 15l-3-1.5v-3z" />,
  kembali: <polyline points="15,4 7,12 15,20" />,
  tambah: <path d="M12 5v14M5 12h14" />,
  hapus: <path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5" />,
  berkasMusik: <path d="M5 3h9l5 5v13H5zM14 3v5h5M10 18v-6l5-1v5" />,
  perangkat: <path d="M6 3h8v18H6zM17 8l2-1M17 12h3M17 16l2 1" />,
  centang: <polyline points="5,12 10,17 19,7" />,
  silang: <path d="M6 6l12 12M18 6L6 18" />,
  tahapBerjalan: <polygon points="8,5 18,12 8,19" />,
  tahapBelum: <polygon points="5,5 19,5 19,19 5,19" />,
  peringatan: <path d="M12 3l10 17H2zM12 10v5M12 17.5v.5" />,
  segitiga: <polygon points="12,4 20,19 4,19" />,
  bulat: <circle cx="12" cy="12" r="8" />,
  'belah-ketupat': <polygon points="12,3 20,12 12,21 4,12" />,
  kotak: <polygon points="5,5 19,5 19,19 5,19" />,
  plus: <path d="M12 4v16M4 12h16" />,
};

export interface IkonProps {
  nama: NamaIkon;
  ukuran?: number;
}

/** Ikon dekoratif. Nama aksesibel diberikan oleh tombol atau teks di sekitarnya. */
export function Ikon({ nama, ukuran = 24 }: IkonProps) {
  return (
    <svg
      class="ikon"
      width={ukuran}
      height={ukuran}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linejoin="miter"
      stroke-linecap="square"
      aria-hidden="true"
      focusable="false"
    >
      {BENTUK[nama]}
    </svg>
  );
}

let logoCounter = 0;

export interface LogoKristalProps {
  ukuran?: number;
  /** Nama aksesibel. Kosong berarti logo dekoratif. */
  judul?: string;
}

/** Logo kristal nada dengan retakan kilat, sama dengan resources/crystal.svg. */
export function LogoKristal({ ukuran = 120, judul }: LogoKristalProps) {
  logoCounter += 1;
  const klip = `kristal-klip-${logoCounter}`;
  return (
    <svg
      class="logo-kristal"
      width={ukuran}
      height={ukuran}
      viewBox="0 0 1000 1000"
      role={judul ? 'img' : undefined}
      aria-label={judul}
      aria-hidden={judul ? undefined : 'true'}
    >
      <defs>
        <clipPath id={klip}>
          <polygon points="500,20 915.7,260 915.7,740 500,980 84.3,740 84.3,260" />
        </clipPath>
      </defs>
      <polygon points="500,20 915.7,260 915.7,740 500,980 84.3,740 84.3,260" fill="#23AD94" />
      <polygon points="500,20 84.3,260 84.3,740 500,980 330,740 330,260" fill="#4DA8FF" />
      <polygon points="500,20 670,260 670,740 500,980 330,740 330,260" fill="#2EE6C5" />
      <polygon points="500,20 915.7,260 915.7,740 500,980 670,740 670,260" fill="#23AD94" />
      <g clip-path={`url(#${klip})`} fill="none" stroke-linejoin="miter" stroke-miterlimit="10">
        <polyline points="530,-20 420,530 590,470 480,1020" stroke="#FFC53D" stroke-width="112" />
        <polyline points="530,-20 420,530 590,470 480,1020" stroke="#EAF2FF" stroke-width="70" />
      </g>
    </svg>
  );
}
