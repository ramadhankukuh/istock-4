"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import {
  forgotPasswordSchema,
  type ForgotPasswordInput,
} from "@/modules/auth/lib/auth-schemas";
import AuthSplitLayout from "./auth-split-layout";

const inputClasses =
  "mt-1 h-11 w-full rounded-lg border border-(--border) bg-(--surface-strong) px-3.5 text-base text-foreground focus:outline-none focus:ring-2 focus:ring-(--ring) sm:text-sm";
const labelClasses = "block text-xs font-medium text-muted";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);

  // Pesan selalu sama agar tidak membocorkan keberadaan akun.
  const successMessage =
    "Bila email terdaftar, link reset password sudah dikirim. Cek inbox atau folder spam.";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const parsed = forgotPasswordSchema.safeParse({
      email,
    } satisfies ForgotPasswordInput);
    if (!parsed.success) return;

    setIsSubmitting(true);
    await authClient.requestPasswordReset({
      email: parsed.data.email,
      redirectTo: "/reset-password",
    });
    setIsSubmitting(false);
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
            <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm font-medium text-emerald-500">
              <MailCheck className="h-4 w-4 shrink-0" />
              {successMessage}
            </div>
            <Link
              href="/login"
              className="focus-ring inline-flex h-11 w-full items-center justify-center rounded-lg border border-(--border) bg-transparent px-4 text-sm font-medium text-foreground transition hover:bg-(--surface)"
            >
              Kembali ke halaman masuk
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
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
            <Button
              type="submit"
              className="w-full py-3"
              disabled={isSubmitting}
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
