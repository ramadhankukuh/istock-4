/**
 * Endpoint Better Auth (tanpa basePath `/api/auth`) yang wajib lolos Cloudflare
 * Turnstile. Form di client harus mengirim header `CAPTCHA_HEADER`.
 */
export const CAPTCHA_ENDPOINTS = [
  "/sign-in/email",
  "/sign-up/email",
  "/request-password-reset",
  "/send-verification-email",
];

export const CAPTCHA_HEADER = "x-captcha-response";

export const TURNSTILE_SCRIPT_URL =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
