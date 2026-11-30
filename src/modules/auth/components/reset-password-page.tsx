"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import {
  resetPasswordSchema,
  type ResetPasswordInput,
} from "@/modules/auth/lib/auth-schemas";
import {
  inputClasses,
  labelClasses,
  outlineLinkClasses,
} from "@/modules/auth/lib/form-classes";
import AuthSplitLayout from "./auth-split-layout";

/** `token` dari path `/reset-password/<token>`; `null` = link tidak lengkap. */
export default function ResetPasswordPage({ token }: { token: string | null }) {
  const router = useRouter();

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

    router.replace("/login?reset=1");
  };

  return (
    <AuthSplitLayout>
      <div className="space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Password baru</h1>
          <p className="text-sm text-muted">
            Buat password baru untuk akun StockGo kamu.
          </p>
        </div>

        {!token ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-medium text-red-500">
              Link reset tidak valid atau sudah kedaluwarsa.
            </div>
            <Link href="/forgot-password" className={outlineLinkClasses}>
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
      </div>
    </AuthSplitLayout>
  );
}
