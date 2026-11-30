"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { useTurnstile } from "@/modules/auth/hooks/use-turnstile";
import { getSecurityErrorMessage } from "@/modules/auth/lib/auth-errors";
import {
  forgotPasswordSchema,
  type ForgotPasswordInput,
} from "@/modules/auth/lib/auth-schemas";
import {
  inputClasses,
  labelClasses,
  outlineLinkClasses,
} from "@/modules/auth/lib/form-classes";
import AuthAlert from "./auth-alert";
import AuthSplitLayout from "./auth-split-layout";
import TurnstileWidget from "./turnstile-widget";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const captcha = useTurnstile();

  // Pesan selalu sama agar tidak membocorkan keberadaan akun.
  const successMessage =
    "Bila email terdaftar, link reset password sudah dikirim. Cek inbox atau folder spam.";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!captcha.isReady) return;
    setError(null);

    const parsed = forgotPasswordSchema.safeParse({
      email,
    } satisfies ForgotPasswordInput);
    if (!parsed.success) return;

    setIsSubmitting(true);
    const { error: requestError } = await authClient.requestPasswordReset({
      email: parsed.data.email,
      fetchOptions: captcha.fetchOptions,
    });
    setIsSubmitting(false);
    captcha.reset();

    // Error lain sengaja diabaikan agar tidak membocorkan keberadaan akun.
    const securityMessage = requestError
      ? getSecurityErrorMessage(requestError)
      : null;
    if (securityMessage) {
      setError(securityMessage);
      return;
    }
    setIsSent(true);
  };

  return (
    <AuthSplitLayout>
      <div className="space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Lupa password?</h1>
          <p className="text-sm text-muted">
            Masukkan email kamu dan kami kirim link untuk mengatur ulang
            password.
          </p>
        </div>

        {isSent ? (
          <div className="space-y-4">
            <AuthAlert variant="success">{successMessage}</AuthAlert>
            <Link href="/login" className={outlineLinkClasses}>
              Kembali ke halaman masuk
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <AuthAlert variant="error">{error}</AuthAlert>}
            <div>
              <label htmlFor="forgot-email" className={labelClasses}>
                Email
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClasses}
                placeholder="nama@email.com"
              />
            </div>
            <TurnstileWidget
              key={captcha.widgetKey}
              onTokenChange={captcha.setToken}
            />
            <Button
              type="submit"
              className="w-full py-3"
              disabled={isSubmitting || !captcha.isReady}
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Kirim link reset
            </Button>
            <p className="text-center text-sm text-muted">
              Ingat password kamu?{" "}
              <Link
                href="/login"
                className="font-semibold text-foreground underline underline-offset-2"
              >
                Masuk di sini
              </Link>
            </p>
          </form>
        )}
      </div>
    </AuthSplitLayout>
  );
}
