import type { ComponentChildren } from 'preact';
import { TEKS_PUSTAKA } from '../../../teks';

export interface BarisLaguProps {
  judul: string;
  meta: string;
  /** Keterangan kecil di bawah meta, contoh "Tidak bisa diputar". */
  keterangan?: string;
  /** Peringkat terbaik. null berarti belum dimainkan, undefined menyembunyikan kolomnya. */
  peringkat?: string | null;
  sampulUrl?: string | null;
  /** Baris yang tidak bisa dipilih tampil redup dan tidak bisa difokus. */
  tidakBisa?: boolean;
  onPilih: () => void;
  /** Aksi di kanan baris, contoh tombol hapus. */
  aksi?: ComponentChildren;
  /** Label kecil di kanan untuk status nyata, contoh "Siap" pada lagu Spotify yang sudah disiapkan. */
  tanda?: string;
  ariaLabel?: string;
}

/** Satu lagu per baris, setinggi minimal 64 px: pemain memindai judul dan peringkat (docs/03 bagian 5). */
export function BarisLagu(props: BarisLaguProps) {
  const { judul, meta, keterangan, peringkat, sampulUrl, tidakBisa, onPilih, aksi, tanda } = props;
  return (
    <li class={`baris-lagu ${tidakBisa ? 'baris-lagu-redup' : ''}`}>
      <div class="baris-lagu-isi">
        <button
          type="button"
          class="baris-lagu-tombol"
          aria-disabled={tidakBisa ? 'true' : undefined}
          tabIndex={tidakBisa ? -1 : undefined}
          aria-label={props.ariaLabel}
          onClick={tidakBisa ? undefined : onPilih}
        >
          {sampulUrl !== undefined ? (
            sampulUrl ? (
              <img
                class="baris-sampul"
                src={sampulUrl}
                alt=""
                width={48}
                height={48}
                loading="lazy"
              />
            ) : (
              <span class="baris-sampul baris-tanpa-sampul" aria-hidden="true" />
            )
          ) : null}
          <span class="baris-teks">
            <span class="baris-judul">{judul}</span>
            <span class="baris-meta">{meta}</span>
            {keterangan ? <span class="baris-keterangan">{keterangan}</span> : null}
          </span>
          {tanda ? <span class="baris-tanda">{tanda}</span> : null}
          {peringkat !== undefined ? (
            <span class="baris-peringkat angka">
              {peringkat === null ? (
                <>
                  <span aria-hidden="true">--</span>
                  <span class="sr-saja">{TEKS_PUSTAKA.belumDimainkan}</span>
                </>
              ) : (
                <>
                  <span aria-hidden="true">{peringkat}</span>
                  <span class="sr-saja">{TEKS_PUSTAKA.peringkatAria(peringkat)}</span>
                </>
              )}
            </span>
          ) : null}
        </button>
        {aksi ? <div class="baris-aksi">{aksi}</div> : null}
      </div>
    </li>
  );
}
