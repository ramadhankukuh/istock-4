import { defineConfig } from "drizzle-kit";

// File tooling di luar src/ — membaca process.env langsung (di luar runtime Next).
export default defineConfig({
  schema: "./src/lib/db/schema/index.ts",
  out: "./drizzle",
  dialect: "turso",
  dbCredentials: {
    url: process.env.AUTH_TURSO_DATABASE_URL!,
    authToken: process.env.AUTH_TURSO_AUTH_TOKEN,
  },
});
