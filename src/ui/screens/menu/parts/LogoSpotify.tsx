import { useState } from 'preact/hooks';
import { TEKS_SPOTIFY_TAB } from '../../../teks';

/**
 * Logo Spotify putih penuh, minimal 70 px (docs/05 bagian 2.20). Berkasnya milik Spotify dan
 * diletakkan pemilik di public/brand/spotify; bila belum ada, teks nama Spotify tampil sebagai gantinya.
 */
export function LogoSpotify({ kelas }: { kelas?: string }) {
  const [rusak, setRusak] = useState(false);
  if (rusak)
    return <span class={`logo-spotify-teks ${kelas ?? ''}`}>{TEKS_SPOTIFY_TAB.logoAlt}</span>;
  return (
    <img
      class={`logo-spotify ${kelas ?? ''}`}
      src={`${import.meta.env.BASE_URL}brand/spotify/Spotify_Full_Logo_RGB_White.png`}
      alt={TEKS_SPOTIFY_TAB.logoAlt}
      width={70}
      height={21}
      onError={() => setRusak(true)}
    />
  );
}
