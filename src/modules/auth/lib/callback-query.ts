/** Teruskan `callbackUrl` (sudah disanitasi) saat pindah antar halaman auth. */
export function withCallbackUrl(
  path: string,
  rawCallbackUrl: string | null,
  safeCallbackUrl: string,
): string {
  if (!rawCallbackUrl) return path;
  return `${path}?callbackUrl=${encodeURIComponent(safeCallbackUrl)}`;
}
