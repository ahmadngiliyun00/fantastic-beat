/** SHA-1 heksadesimal dari isi berkas, dipakai sebagai id lagu lokal. Web Crypto ada di browser dan Node 24. */
export async function sha1Hex(data: ArrayBuffer | Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-1', data as BufferSource);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}
