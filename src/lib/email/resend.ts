import { Resend } from "resend";
import { SITE_NAME } from "@/lib/constants/site-info";
import { env } from "@/lib/env";

/**
 * Client Resend untuk email verifikasi & reset password.
 * Tanpa API key, `resendClient` tetap dibuat (Resend melempar error saat
 * send) agar konfigurasi tidak crash saat build.
 */
export const resendClient = new Resend(env.resendApiKey);

export const EMAIL_FROM = env.emailFrom || `${SITE_NAME} <onboarding@resend.dev>`;
