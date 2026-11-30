"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { useAuthRedirect } from "@/modules/auth/hooks/use-auth-redirect";
import { useResendVerification } from "@/modules/auth/hooks/use-resend-verification";
import { useTurnstile } from "@/modules/auth/hooks/use-turnstile";
import { getSecurityErrorMessage } from "@/modules/auth/lib/auth-errors";
import type { SignUpInput } from "@/modules/auth/lib/auth-schemas";
import { withCallbackUrl } from "@/modules/auth/lib/callback-query";
import AuthAlert from "./auth-alert";
import AuthSplitLayout from "./auth-split-layout";
import GoogleAuthSection from "./google-auth-section";
import ResendVerification from "./resend-verification";
import SignupForm from "./signup-form";

function SignupPageContent() {
  const { callbackUrl, rawCallbackUrl, isBlocked } = useAuthRedirect();
  const captcha = useTurnstile();
  const verification = useResendVerification();

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isBlocked) return null;

  const handleSignUp = async (data: SignUpInput) => {
    setError(null);
    setNotice(null);
    setIsSubmitting(true);
    verification.clear();
    const { error: signUpError } = await authClient.signUp.email({
      name: data.name,
      email: data.email,
      password: data.password,
      fetchOptions: captcha.fetchOptions,
    });
    setIsSubmitting(false);
    captcha.reset();

    if (signUpError) {
      setError(
        getSecurityErrorMessage(signUpError) ??
          (signUpError.status === 422
            ? "Email sudah terdaftar. Coba masuk atau gunakan email lain."
            : "Pendaftaran gagal. Coba lagi nanti."),
      );
      return;
    }

    verification.start(data.email);
    setNotice(
      "Pendaftaran berhasil. Cek email kamu untuk link verifikasi sebelum masuk.",
    );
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
          <h1 className="text-3xl font-bold tracking-tight">Buat akun baru</h1>
          <p className="text-sm text-muted">
            Verifikasi email wajib sebelum masuk
          </p>
        </div>

        {notice && <AuthAlert variant="info">{notice}</AuthAlert>}
        {error && <AuthAlert variant="error">{error}</AuthAlert>}

        <SignupForm
          isSubmitting={isSubmitting}
          isCaptchaReady={captcha.isReady}
          captchaKey={captcha.widgetKey}
          onCaptchaToken={captcha.setToken}
          onValidSubmit={handleSignUp}
          onInvalid={(message) => {
            setNotice(null);
            setError(message);
          }}
        />

        {verification.email && (
          <ResendVerification
            cooldown={verification.cooldown}
            isSending={verification.isSending}
            isCaptchaReady={captcha.isReady}
            onResend={handleResend}
          />
        )}

        <GoogleAuthSection
          label="Daftar dengan Google"
          callbackUrl={callbackUrl}
          disabled={isSubmitting}
        />

        <p className="text-center text-sm text-muted">
          Sudah punya akun?{" "}
          <Link
            href={withCallbackUrl("/login", rawCallbackUrl, callbackUrl)}
            className="font-semibold text-foreground underline underline-offset-2"
          >
            Masuk
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={null}>
      <SignupPageContent />
    </Suspense>
  );
}
