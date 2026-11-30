import { z } from "zod";

const envSchema = z.object({
  REDIS_URL: z.string().optional().default(""),
  UPSTASH_REDIS_REST_URL: z.string().optional().default(""),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional().default(""),
  TURSO_DATABASE_URL: z.string().optional().default(""),
  TURSO_AUTH_TOKEN: z.string().optional().default(""),
  GOOGLE_CLIENT_ID: z.string().optional().default(""),
  GOOGLE_CLIENT_SECRET: z.string().optional().default(""),
  BETTER_AUTH_SECRET: z.string().optional().default(""),
  BETTER_AUTH_URL: z.string().optional().default(""),
  AUTH_TURSO_DATABASE_URL: z.string().optional().default(""),
  AUTH_TURSO_AUTH_TOKEN: z.string().optional().default(""),
  RESEND_API_KEY: z.string().optional().default(""),
  EMAIL_FROM: z.string().optional().default(""),
  TURNSTILE_SECRET_KEY: z.string().optional().default(""),
  NODE_ENV: z.string().optional().default("development"),
  CRON_SECRET: z.string().optional().default(""),
});

const parsedEnv = envSchema.parse(process.env);

export const env = {
  redisUrl: parsedEnv.REDIS_URL,
  upstashRedisRestUrl: parsedEnv.UPSTASH_REDIS_REST_URL,
  upstashRedisRestToken: parsedEnv.UPSTASH_REDIS_REST_TOKEN,
  tursoDatabaseUrl: parsedEnv.TURSO_DATABASE_URL,
  tursoAuthToken: parsedEnv.TURSO_AUTH_TOKEN,
  googleClientId: parsedEnv.GOOGLE_CLIENT_ID,
  googleClientSecret: parsedEnv.GOOGLE_CLIENT_SECRET,
  betterAuthSecret: parsedEnv.BETTER_AUTH_SECRET,
  betterAuthUrl: parsedEnv.BETTER_AUTH_URL,
  authTursoDatabaseUrl: parsedEnv.AUTH_TURSO_DATABASE_URL,
  authTursoAuthToken: parsedEnv.AUTH_TURSO_AUTH_TOKEN,
  resendApiKey: parsedEnv.RESEND_API_KEY,
  emailFrom: parsedEnv.EMAIL_FROM,
  turnstileSecretKey: parsedEnv.TURNSTILE_SECRET_KEY,
  isProduction: parsedEnv.NODE_ENV === "production",
  cronSecret: parsedEnv.CRON_SECRET,
};
