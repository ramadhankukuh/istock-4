import { SITE_URL } from "@/lib/constants/site-info";
import { env } from "@/lib/env";

type AuthLinkPath = "verify-email" | "reset-password";

/**
 * Link halaman publik yang dikirim lewat email, mis.
 * `https://www.stockgo.web.id/verify-email/<token>` (tanpa `/api/auth`).
 * Origin mengikuti `BETTER_AUTH_URL` agar dev lokal tetap menunjuk localhost.
 */
export function buildAuthLink(path: AuthLinkPath, token: string): string {
  const origin = env.betterAuthUrl || SITE_URL;
  return new URL(`/${path}/${encodeURIComponent(token)}`, origin).toString();
}
