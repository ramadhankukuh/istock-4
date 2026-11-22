import "server-only";

import { createClient, type Client } from "@libsql/client";
import { env } from "@/lib/env";

let clientPromise: Promise<Client> | null = null;

export function getTursoClient(): Promise<Client> {
  if (!clientPromise) {
    clientPromise = Promise.resolve().then(() => {
      if (!env.tursoDatabaseUrl) {
        throw new Error("TURSO_DATABASE_URL belum dikonfigurasi");
      }
      return createClient({
        url: env.tursoDatabaseUrl,
        authToken: env.tursoAuthToken || undefined,
      });
    });
  }
  return clientPromise;
}
