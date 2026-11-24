"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";
import { KeyRound, Loader2 } from "lucide-react";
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
  resetPasswordSchema,
  type ResetPasswordInput,
} from "@/modules/auth/lib/auth-schemas";

const inputClasses =
  "mt-1 w-full rounded-lg border border-(--border) bg-(--surface-strong) p-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-(--ring)";
const labelClasses = "block text-xs font-medium text-muted";

function ResetPasswordPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!token) {
      setError("Token reset tidak ditemukan. Minta link baru.");
      return;
    }

    const parsed = resetPasswordSchema.safeParse({
      password,
      confirmPassword,
    } satisfies ResetPasswordInput);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Data tidak valid");
      return;
    }

    setIsSubmitting(true);
    const { error: resetError } = await authClient.resetPassword({
      newPassword: parsed.data.password,
      token,
    });
    setIsSubmitting(false);

    if (resetError) {
      setError(
        "Link reset tidak valid atau sudah kedaluwarsa. Minta link baru.",
      );
      return;
    }

    router.replace("/login?verified=1");
  };

  return (
    <section className="flex items-start justify-center min-h-[calc(100vh-12rem)] py-12 sm:py-16 lg:py-24">
      <div className="w-full max-w-md space-y-6 px-4">
        <div className="space-y-3 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-3xl border border-(--border) bg-(--surface-strong) shadow-(--shadow-soft)">
            <KeyRound className="h-7 w-7 text-(--accent)" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Password baru
          </h1>
          <p className="text-sm text-muted">
            Buat password baru untuk akun iStock kamu.
          </p>
        </div>

        <Card className="border-(--border) bg-(--surface)">
          <CardHeader>
            <CardTitle>Atur password</CardTitle>
            <CardDescription>Minimal 8 karakter.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {!token ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-medium text-red-500">
                  Link reset tidak valid atau sudah kedaluwarsa.
                </div>
                <Link
                  href="/forgot-password"
                  className="focus-ring inline-flex w-full items-center justify-center gap-2 rounded-full border border-(--border) bg-transparent px-4 py-2 text-sm font-medium text-(--foreground) transition hover:bg-(--surface)"
                >
                  Minta link baru
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-medium text-red-500">
                    {error}
                    <Link
                      href="/forgot-password"
                      className="mt-2 block text-xs font-semibold underline underline-offset-2"
                    >
                      Minta link baru
                    </Link>
                  </div>
                )}
                <div>
                  <label htmlFor="reset-password" className={labelClasses}>
                    Password Baru
                  </label>
                  <input
                    id="reset-password"
                    type="password"
                    required
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={inputClasses}
                    placeholder="Minimal 8 karakter"
                  />
                </div>
                <div>
                  <label htmlFor="reset-confirm-password" className={labelClasses}>
                    Konfirmasi Password
                  </label>
                  <input
                    id="reset-confirm-password"
                    type="password"
                    required
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={inputClasses}
                    placeholder="Ulangi password"
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full py-3"
                  disabled={isSubmitting}
                >
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Simpan password baru
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordPageContent />
    </Suspense>
  );
}
