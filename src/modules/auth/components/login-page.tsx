"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useEffect, useState } from "react";
import {
  BarChart3,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  MailCheck,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import GoogleIcon from "@/components/icons/google-icon";
import { authClient } from "@/lib/auth-client";
import { features, securityPoints } from "@/modules/auth/data";
import {
  signInSchema,
  signUpSchema,
  type SignInInput,
  type SignUpInput,
} from "@/modules/auth/lib/auth-schemas";
import { sanitizeCallbackUrl } from "@/modules/auth/lib/callback-url";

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
  "mt-1 w-full rounded-lg border border-(--border) bg-(--surface-strong) p-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-(--ring)";
const labelClasses = "block text-xs font-medium text-muted";

function PasswordInput({
  id,
  label,
  value,
  onChange,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={id} className={labelClasses}>
        {label}
      </label>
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
    } satisfies SignUpInput);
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
    <section className="flex items-start justify-center min-h-[calc(100vh-12rem)] py-12 sm:py-16 lg:py-24">
      <div className="w-full max-w-md space-y-6 px-4 sm:max-w-lg md:max-w-xl md:space-y-8">
        <div className="space-y-3 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-3xl border border-(--border) bg-(--surface-strong) shadow-(--shadow-soft)">
            <BarChart3 className="h-7 w-7 text-(--accent)" />
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">Masuk ke iStock</h1>
          <p className="mx-auto max-w-lg text-sm text-muted">
            Login untuk mengakses fitur eksklusif seperti Swing Trade dan
            portfolio pribadi.
          </p>
        </div>

        {isVerifiedBanner && !isAuthenticated && (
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

        <div className="grid gap-6 md:gap-8 md:grid-cols-[1.3fr_1fr]">
          <Card className="border-(--border) bg-(--surface)">
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <CardTitle>
                    {tab === "signin" ? "Masuk" : "Daftar"}
                  </CardTitle>
                  <CardDescription>
                    {tab === "signin"
                      ? "Masuk dengan email & password atau akun Google."
                      : "Buat akun baru — verifikasi email wajib sebelum masuk."}
                  </CardDescription>
                </div>
                <LockKeyhole className="h-5 w-5 shrink-0 text-(--accent)" />
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Tab Masuk/Daftar */}
              <div className="grid grid-cols-2 gap-1 rounded-full border border-(--border) bg-(--surface-strong) p-1">
                {(
                  [
                    { key: "signin", label: "Masuk" },
                    { key: "signup", label: "Daftar" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setTab(item.key);
                      setError(null);
                      setNotice(null);
                    }}
                    className={
                      tab === item.key
                        ? "rounded-full bg-foreground px-3 py-1.5 text-xs font-semibold text-background transition"
                        : "rounded-full px-3 py-1.5 text-xs font-medium text-muted transition hover:text-foreground"
                    }
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <Button
                className="w-full gap-3 py-3"
                onClick={handleGoogleSignIn}
                disabled={isSubmitting}
              >
                <GoogleIcon className="h-5 w-5 shrink-0" />
                <span>Lanjutkan dengan Google</span>
              </Button>

              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-(--border)" />
                <span className="text-[11px] text-muted">atau masuk dengan email</span>
                <div className="h-px flex-1 bg-(--border)" />
              </div>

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
                  />
                  <div className="text-right">
                    <Link
                      href={`/forgot-password${rawCallbackUrl ? `?callbackUrl=${encodeURIComponent(callbackUrl)}` : ""}`}
                      className="text-xs font-medium text-muted underline underline-offset-2 hover:text-foreground"
                    >
                      Lupa password?
                    </Link>
                  </div>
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
                  <Button
                    type="submit"
                    className="w-full py-3"
                    disabled={isSubmitting}
                  >
                    {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    Daftar
                  </Button>
                  <p className="text-center text-xs text-muted">
                    Setelah daftar, cek email untuk link verifikasi.
                  </p>
                </form>
              )}

              <div className="border-t border-(--border) pt-4">
                <p className="text-center text-xs text-muted">
                  Dengan masuk, kamu menyetujui data dasar (nama &amp; email)
                  digunakan untuk mengelola akun iStock-mu.
                </p>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-3 md:space-y-4">
            {securityPoints.map((point) => {
              const Icon = point.icon;
              return (
                <div
                  key={point.title}
                  className="rounded-2xl border border-(--border) bg-(--surface-strong) p-4 text-sm"
                >
                  <div className="flex items-start gap-3">
                    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-(--accent)" />
                    <div>
                      <p className="font-medium text-foreground">{point.title}</p>
                      <p className="mt-1 text-muted">{point.desc}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {features.map((item) => (
            <div
              key={item}
              className="flex items-center gap-3 rounded-2xl border border-(--border) bg-(--surface-strong) p-4 text-sm"
            >
              <ShieldCheck className="h-4 w-4 shrink-0 text-(--accent)" />
              {item}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginPageContent />
    </Suspense>
  );
}

