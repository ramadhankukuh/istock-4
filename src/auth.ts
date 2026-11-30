import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { captcha } from "better-auth/plugins";
import { CAPTCHA_ENDPOINTS } from "@/lib/constants/captcha";
import { authDb } from "@/lib/db/auth-db";
import * as schema from "@/lib/db/schema";
import { env } from "@/lib/env";
import { sendResetPasswordEmail, sendVerificationEmail } from "@/lib/email/auth-emails";
import { buildAuthLink } from "@/lib/email/auth-links";

// Di production Turnstile selalu aktif: bila secret kosong, endpoint yang
// dilindungi gagal (bukan lolos tanpa verifikasi). Di dev boleh dikosongkan.
const isCaptchaEnabled = env.isProduction || env.turnstileSecretKey !== "";

// Tanpa "server-only": CLI Better Auth memuat file ini di luar runtime Next.
export const auth = betterAuth({
  baseURL: env.betterAuthUrl,
  secret: env.betterAuthSecret,
  database: drizzleAdapter(authDb, { provider: "sqlite", schema }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    requireEmailVerification: true,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, token }) => {
      const url = buildAuthLink("reset-password", token);
      await sendResetPasswordEmail({ to: user.email, name: user.name, url });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    // User yang belum verifikasi mencoba login → kirim ulang link verifikasi.
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, token }) => {
      const url = buildAuthLink("verify-email", token);
      await sendVerificationEmail({ to: user.email, name: user.name, url });
    },
  },
  socialProviders: {
    google: {
      clientId: env.googleClientId,
      clientSecret: env.googleClientSecret,
    },
  },
  account: {
    accountLinking: {
      enabled: true,
      // Email sama (daftar email lalu login Google) otomatis tertaut jadi satu user.
      trustedProviders: ["google"],
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 60,
    storage: "database",
  },
  plugins: [
    ...(isCaptchaEnabled
      ? [
          captcha({
            provider: "cloudflare-turnstile",
            secretKey: env.turnstileSecretKey,
            endpoints: CAPTCHA_ENDPOINTS,
          }),
        ]
      : []),
    // Harus plugin terakhir agar cookie sesi tertulis di response Next.
    nextCookies(),
  ],
});

type Auth = typeof auth;

/** Tipe sesi Better Auth (user + session) untuk helper server. */
export type Session = Awaited<ReturnType<Auth["api"]["getSession"]>>;
