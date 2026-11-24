import { Resend } from "resend";
import { env } from "@/lib/env";

/**
 * Client Resend untuk email verifikasi & reset password.
 * Tanpa API key, `resendClient` tetap dibuat (Resend melempar error saat
 * send) agar konfigurasi tidak crash saat build.
 */
export const resendClient = new Resend(env.resendApiKey);

export const EMAIL_FROM = env.emailFrom || "iStock <onboarding@resend.dev>";
