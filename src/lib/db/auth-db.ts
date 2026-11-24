import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { env } from "@/lib/env";
import * as schema from "@/lib/db/schema";

// Tanpa "server-only": CLI Better Auth memuat konfigurasi auth yang
// mengimpor file ini di luar runtime Next. Client tidak pernah mengimpor
// file ini (aturan layering AGENTS.md butir 4).

/**
 * Drizzle client untuk DB auth & portfolio (Turso terpisah dari DB candle).
 * Jangan memakai `getTursoClient()` — itu koneksi ke DB candle.
 */
export const authDb = drizzle(createClient({
  url: env.authTursoDatabaseUrl,
  authToken: env.authTursoAuthToken || undefined,
}), { schema });
