"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { Loader2, MailQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { authClient } from "@/lib/auth-client";
import {
  forgotPasswordSchema,
  type ForgotPasswordInput,
} from "@/modules/auth/lib/auth-schemas";

const inputClasses =
  "mt-1 w-full rounded-lg border border-(--border) bg-(--surface-strong) p-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-(--ring)";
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
    <section className="flex items-start justify-center min-h-[calc(100vh-12rem)] py-12 sm:py-16 lg:py-24">
      <div className="w-full max-w-md space-y-6 px-4">
        <div className="space-y-3 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-3xl border border-(--border) bg-(--surface-strong) shadow-(--shadow-soft)">
            <MailQuestion className="h-7 w-7 text-(--accent)" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Lupa password?
          </h1>
          <p className="text-sm text-muted">
            Masukkan email kamu dan kami kirim link untuk mengatur ulang
            password.
          </p>
        </div>

        <Card className="border-(--border) bg-(--surface)">
          <CardHeader>
            <CardTitle>Atur ulang password</CardTitle>
            <CardDescription>
              Link reset berlaku 1 jam sejak dikirim.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {isSent ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm font-medium text-emerald-500">
                  {successMessage}
                </div>
                <Link
                  href="/login"
                  className="focus-ring inline-flex w-full items-center justify-center gap-2 rounded-full border border-(--border) bg-transparent px-4 py-2 text-sm font-medium text-(--foreground) transition hover:bg-(--surface)"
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
                <p className="text-center text-xs text-muted">
                  Ingat password kamu?{" "}
                  <Link
                    href="/login"
                    className="font-medium underline underline-offset-2 hover:text-foreground"
                  >
                    Masuk di sini
                  </Link>
                </p>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
