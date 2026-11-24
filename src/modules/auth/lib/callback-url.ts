/**
 * Validasi callbackUrl dari query string.
 * Hanya terima path relatif lokal (diawali "/" dan bukan "//") untuk
 * mencegah open redirect ke domain eksternal.
 */
export function sanitizeCallbackUrl(raw: string | null, fallback: string): string {
  if (!raw) return fallback;
  if (!raw.startsWith("/")) return fallback;
  if (raw.startsWith("//") || raw.startsWith("/\\")) return fallback;
  return raw;
}
