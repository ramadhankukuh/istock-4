"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, ReactNode, Suspense, useEffect, useState } from "react";
import { BarChart3, Eye, EyeOff, Loader2, MailCheck } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import GoogleIcon from "@/components/icons/google-icon";
import { authClient } from "@/lib/auth-client";
import {
  signInSchema,
  signUpSchema,
  type SignInInput,
} from "@/modules/auth/lib/auth-schemas";
import { sanitizeCallbackUrl } from "@/modules/auth/lib/callback-url";
import AuthSplitLayout from "./auth-split-layout";

const RESEND_COOLDOWN_SECONDS = 60;

type Tab = "signin" | "signup";

function getErrorMessage(error: unknown): string | null {
  if (!error || typeof error !== "object") return null;
  const status = (error as { status?: number }).status;
  const code = (error as { code?: string }).code;
  if (code === "EMAIL_NOT_VERIFIED" || status === 403) {
    return "Email belum diverifikasi — kami kirim ulang link verifikasi.";
  }
  return "Email atau password salah.";
}

const inputClasses =
  "mt-1 h-11 w-full rounded-lg border border-(--border) bg-(--surface-strong) px-3.5 text-base text-foreground focus:outline-none focus:ring-2 focus:ring-(--ring) sm:text-sm";
const labelClasses = "block text-xs font-medium text-muted";

function PasswordInput({
  id,
  label,
  value,
  onChange,
  placeholder,
  rightSlot,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rightSlot?: ReactNode;
}) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <div className="flex items-center justify-between">
        <label htmlFor={id} className={labelClasses}>
          {label}
        </label>
        {rightSlot}
      </div>
      <div className="relative">
        <input
          id={id}
          type={show ? "text" : "password"}
          required
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={inputClasses}
        />
        <button
          type="button"
          onClick={() => setShow((prev) => !prev)}
          className="absolute inset-y-0 right-2 my-auto flex h-7 w-7 items-center justify-center rounded-full text-muted transition hover:text-foreground"
          aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}

function LoginPageContent() {
  const { data: session, isPending } = authClient.useSession();
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawCallbackUrl = searchParams.get("callbackUrl");
  const callbackUrl = sanitizeCallbackUrl(rawCallbackUrl, "/explore");
  const isVerifiedBanner = searchParams.get("verified") === "1";

  const [tab, setTab] = useState<Tab>("signin");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState<string | null>(
    null,
  );

  // Form fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const isAuthenticated = !!session?.user;

  // Banner verifikasi dari URL (?verified=1) → pesan sekali saat mount.
  const [verifiedNoticeShown, setVerifiedNoticeShown] = useState(false);
  if (isVerifiedBanner && !isAuthenticated && !verifiedNoticeShown) {
    setVerifiedNoticeShown(true);
    setNotice("Email terverifikasi, silakan masuk.");
  }

  useEffect(() => {
    if (isPending) return;
    if (!isAuthenticated) return;
    router.replace(callbackUrl);
  }, [isPending, isAuthenticated, callbackUrl, router]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timeoutId = window.setTimeout(
      () => setResendCooldown((value) => value - 1),
      1000,
    );
    return () => clearTimeout(timeoutId);
  }, [resendCooldown]);

  if (isPending || isAuthenticated) {
    return null;
  }

  const handleModeChange = (nextTab: Tab) => {
    setTab(nextTab);
    setError(null);
    setNotice(null);
  };

  const handleGoogleSignIn = () => {
    authClient.signIn.social({ provider: "google", callbackURL: callbackUrl });
  };

  const handleSignIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const parsed = signInSchema.safeParse({ email, password } satisfies SignInInput);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Data tidak valid");
      return;
    }

    setIsSubmitting(true);
    const { error: signInError } = await authClient.signIn.email({
      email: parsed.data.email,
      password: parsed.data.password,
      callbackURL: callbackUrl,
    });
    setIsSubmitting(false);

    if (signInError) {
      const message = getErrorMessage(signInError);
      setError(message);
      if (message?.includes("verifikasi")) {
        setPendingVerifyEmail(parsed.data.email);
        setResendCooldown(RESEND_COOLDOWN_SECONDS);
      }
    }
  };

  const handleSignUp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const parsed = signUpSchema.safeParse({
      name,
      email,
      password,
      confirmPassword,
      acceptedTerms,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Data tidak valid");
      return;
    }

    setIsSubmitting(true);
    const { error: signUpError } = await authClient.signUp.email({
      name: parsed.data.name,
      email: parsed.data.email,
      password: parsed.data.password,
      callbackURL: "/login?verified=1",
    });
    setIsSubmitting(false);

    if (signUpError) {
      setError(
        signUpError.status === 422
          ? "Email sudah terdaftar. Coba masuk atau gunakan email lain."
          : "Pendaftaran gagal. Coba lagi nanti.",
      );
      return;
    }

    setPendingVerifyEmail(parsed.data.email);
    setResendCooldown(RESEND_COOLDOWN_SECONDS);
    setNotice(
      "Pendaftaran berhasil. Cek email kamu untuk link verifikasi sebelum masuk.",
    );
  };

  const handleResendVerification = async () => {
    if (!pendingVerifyEmail || resendCooldown > 0) return;
    setNotice(null);
    await authClient.sendVerificationEmail({
      email: pendingVerifyEmail,
      callbackURL: "/login?verified=1",
    });
    setNotice(
      "Link verifikasi dikirim ulang. Cek inbox atau folder spam email kamu.",
    );
    setResendCooldown(RESEND_COOLDOWN_SECONDS);
  };

  return (
    <AuthSplitLayout>
      <div className="space-y-6">
        <div className="lg:hidden">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-(--border) bg-(--surface-strong) shadow-(--shadow-soft)">
            <BarChart3 className="h-6 w-6 text-(--accent)" />
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">
            {tab === "signin" ? "Masuk ke iStock" : "Buat akun baru"}
          </h1>
          <p className="text-sm text-muted">
            {tab === "signin"
              ? "Masuk untuk mengakses Swing Trade dan portfolio pribadi"
              : "Verifikasi email wajib sebelum masuk"}
          </p>
        </div>

        {isVerifiedBanner && (
          <div className="flex items-center gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm font-medium text-emerald-500">
            <MailCheck className="h-4 w-4 shrink-0" />
            Email terverifikasi. Silakan masuk dengan email &amp; password kamu.
          </div>
        )}

        {notice && (
          <div className="rounded-2xl border border-(--border) bg-(--surface-strong) p-4 text-sm text-foreground">
            {notice}
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-medium text-red-500">
            {error}
            {pendingVerifyEmail && resendCooldown <= 0 && (
              <button
                type="button"
                onClick={handleResendVerification}
                className="mt-2 block text-xs font-semibold underline underline-offset-2"
              >
                Kirim ulang email verifikasi
              </button>
            )}
            {pendingVerifyEmail && resendCooldown > 0 && (
              <span className="mt-2 block text-xs text-muted">
                Kirim ulang tersedia dalam {resendCooldown} detik
              </span>
            )}
          </div>
        )}

        {tab === "signin" ? (
          <form onSubmit={handleSignIn} className="space-y-4">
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
              value={password}
              onChange={setPassword}
              placeholder="Password kamu"
              rightSlot={
                <Link
                  href={`/forgot-password${rawCallbackUrl ? `?callbackUrl=${encodeURIComponent(callbackUrl)}` : ""}`}
                  className="text-xs font-medium text-muted underline underline-offset-2 hover:text-foreground"
                >
                  Lupa password?
                </Link>
              }
            />
            <Button
              type="submit"
              className="w-full py-3"
              disabled={isSubmitting}
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Masuk
            </Button>
          </form>
        ) : (
          <form onSubmit={handleSignUp} className="space-y-4">
            <div>
              <label htmlFor="signup-name" className={labelClasses}>
                Nama Lengkap
              </label>
              <input
                id="signup-name"
                type="text"
                required
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputClasses}
                placeholder="Nama kamu"
              />
            </div>
            <div>
              <label htmlFor="signup-email" className={labelClasses}>
                Email
              </label>
              <input
                id="signup-email"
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
              id="signup-password"
              label="Password"
              value={password}
              onChange={setPassword}
              placeholder="Minimal 8 karakter"
            />
            <PasswordInput
              id="signup-confirm-password"
              label="Konfirmasi Password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              placeholder="Ulangi password"
            />
            <div className="flex items-start gap-2.5">
              <input
                id="signup-terms"
                type="checkbox"
                required
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-(--border) accent-(--accent)"
              />
              <label htmlFor="signup-terms" className="text-xs text-muted">
                Saya menyetujui{" "}
                <Link
                  href="/syarat-ketentuan"
                  className="font-medium underline underline-offset-2 hover:text-foreground"
                >
                  Ketentuan Layanan
                </Link>{" "}
                dan{" "}
                <Link
                  href="/kebijakan-privasi"
                  className="font-medium underline underline-offset-2 hover:text-foreground"
                >
                  Kebijakan Privasi
                </Link>
                .
              </label>
            </div>
            <Button
              type="submit"
              className="w-full py-3"
              disabled={isSubmitting}
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Buat akun
            </Button>
          </form>
        )}

        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-(--border)" />
          <span className="text-[11px] text-muted">atau</span>
          <div className="h-px flex-1 bg-(--border)" />
        </div>

        <Button
          variant="outline"
          className="w-full py-3"
          onClick={handleGoogleSignIn}
          disabled={isSubmitting}
        >
          <GoogleIcon className="h-5 w-5 shrink-0" />
          <span>{tab === "signin" ? "Masuk dengan Google" : "Daftar dengan Google"}</span>
        </Button>

        <p className="text-center text-sm text-muted">
          {tab === "signin" ? "Belum punya akun? " : "Sudah punya akun? "}
          <button
            type="button"
            onClick={() => handleModeChange(tab === "signin" ? "signup" : "signin")}
            className="font-semibold text-foreground underline underline-offset-2"
          >
            {tab === "signin" ? "Daftar" : "Masuk"}
          </button>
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
