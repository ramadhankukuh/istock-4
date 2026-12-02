"use client";

import Link from "next/link";
import { FormEvent, Suspense, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { markAuthHint } from "@/hooks/use-session-gate";
import { useAuthRedirect } from "@/modules/auth/hooks/use-auth-redirect";
import { useResendVerification } from "@/modules/auth/hooks/use-resend-verification";
import { useTurnstile } from "@/modules/auth/hooks/use-turnstile";
import { getSecurityErrorMessage } from "@/modules/auth/lib/auth-errors";
import { signInSchema } from "@/modules/auth/lib/auth-schemas";
import { withCallbackUrl } from "@/modules/auth/lib/callback-query";
import { inputClasses, labelClasses } from "@/modules/auth/lib/form-classes";
import AuthAlert from "./auth-alert";
import AuthSplitLayout from "./auth-split-layout";
import GoogleAuthSection from "./google-auth-section";
import PasswordInput from "./password-input";
import ResendVerification from "./resend-verification";
import TurnstileWidget from "./turnstile-widget";

function getSuccessMessage(params: { get: (key: string) => string | null }) {
  if (params.get("verified") === "1") {
    return "Email terverifikasi. Silakan masuk dengan email & password kamu.";
  }
  if (params.get("reset") === "1") {
    return "Password berhasil diubah. Silakan masuk dengan password baru.";
  }
  return null;
}

function LoginPageContent() {
  const { callbackUrl, rawCallbackUrl, searchParams, isBlocked } =
    useAuthRedirect();
  const captcha = useTurnstile();
  const verification = useResendVerification();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isBlocked) return null;

  const successMessage = getSuccessMessage(searchParams);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!captcha.isReady) return;
    setError(null);
    setNotice(null);

    const parsed = signInSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Data tidak valid");
      return;
    }

    setIsSubmitting(true);
    verification.clear();
    // Hint sebelum request: bila berhasil, gating client tidak menampilkan prompt login sesaat.
    markAuthHint();
    const { error: signInError } = await authClient.signIn.email({
      email: parsed.data.email,
      password: parsed.data.password,
      callbackURL: callbackUrl,
      fetchOptions: captcha.fetchOptions,
    });
    setIsSubmitting(false);
    captcha.reset();

    if (!signInError) return;

    const securityMessage = getSecurityErrorMessage(signInError);
    if (securityMessage) {
      setError(securityMessage);
    } else if (signInError.code === "EMAIL_NOT_VERIFIED") {
      setError("Email belum diverifikasi — kami kirim ulang link verifikasi.");
      verification.start(parsed.data.email);
    } else {
      setError("Email atau password salah.");
    }
  };

  const handleResend = async () => {
    setError(null);
    setNotice(null);
    const message = await verification.resend(captcha.fetchOptions);
    captcha.reset();
    if (message) {
      setError(message);
      return;
    }
    setNotice(
      "Link verifikasi dikirim ulang. Cek inbox atau folder spam email kamu.",
    );
  };

  return (
    <AuthSplitLayout>
      <div className="space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Masuk ke StockGo</h1>
          <p className="text-sm text-muted">
            Masuk untuk mengakses Swing Trade dan portfolio pribadi
          </p>
        </div>

        {successMessage && (
          <AuthAlert variant="success">{successMessage}</AuthAlert>
        )}
        {notice && <AuthAlert variant="info">{notice}</AuthAlert>}
        {error && <AuthAlert variant="error">{error}</AuthAlert>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="signin-email" className={labelClasses}>
              Email
            </label>
            <input
              id="signin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClasses}
              placeholder="nama@email.com"
            />
          </div>
          <PasswordInput
            id="signin-password"
            label="Password"
            autoComplete="current-password"
            value={password}
            onChange={setPassword}
            placeholder="Password kamu"
            rightSlot={
              <Link
                href={withCallbackUrl(
                  "/forgot-password",
                  rawCallbackUrl,
                  callbackUrl,
                )}
                className="text-xs font-medium text-muted underline underline-offset-2 hover:text-foreground"
              >
                Lupa password?
              </Link>
            }
          />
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
            Masuk
          </Button>
        </form>

        {verification.email && (
          <ResendVerification
            cooldown={verification.cooldown}
            isSending={verification.isSending}
            isCaptchaReady={captcha.isReady}
            onResend={handleResend}
          />
        )}

        <GoogleAuthSection
          label="Masuk dengan Google"
          callbackUrl={callbackUrl}
          disabled={isSubmitting}
        />

        <p className="text-center text-sm text-muted">
          Belum punya akun?{" "}
          <Link
            href={withCallbackUrl("/signup", rawCallbackUrl, callbackUrl)}
            className="font-semibold text-foreground underline underline-offset-2"
          >
            Daftar
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginPageContent />
    </Suspense>
  );
}
