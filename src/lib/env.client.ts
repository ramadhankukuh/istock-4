/**
 * Env yang boleh terbaca di browser. Next.js hanya menyisipkan nilai
 * `NEXT_PUBLIC_*` bila ditulis literal `process.env.NAMA`, jadi tidak bisa
 * lewat `lib/env.ts`.
 */
export const publicEnv = {
  turnstileSiteKey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "",
};
