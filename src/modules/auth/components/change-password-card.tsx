"use client";

import { FormEvent, useState } from "react";
import { Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { authClient } from "@/lib/auth-client";

const inputClasses =
  "mt-1 w-full rounded-lg border border-(--border) bg-(--surface-strong) p-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-(--ring)";
const labelClasses = "block text-xs font-medium text-muted";

type Props = {
  /** true bila akun punya login email+password; false = Google-only. */
  hasCredential: boolean;
  /** Email user — dipakai untuk mengirim link "buat password". */
  email: string;
};

export function ChangePasswordCard({ hasCredential, email }: Props) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleChangePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setMessage(null);

    if (newPassword.length < 8) {
      setError("Password baru minimal 8 karakter");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Konfirmasi password tidak sama");
      return;
    }

    setIsSubmitting(true);
    const { error: changeError } = await authClient.changePassword({
      currentPassword,
      newPassword,
      revokeOtherSessions: true,
    });
    setIsSubmitting(false);

    if (changeError) {
      setError("Password saat ini salah atau gagal mengubah password.");
      return;
    }
    setMessage("Password berhasil diubah.");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  };

  const handleCreatePassword = async () => {
    setError(null);
    setMessage(null);
    setIsSubmitting(true);
    // Alur reset password dipakai untuk membuat password pertama akun Google-only.
    await authClient.requestPasswordReset({
      email,
      redirectTo: "/reset-password",
    });
    setIsSubmitting(false);
    setMessage(
      "Link pembuatan password dikirim ke email kamu. Cek inbox atau folder spam.",
    );
  };

  return (
    <Card className="border-(--border) bg-(--surface)">
      <CardHeader>
        <CardTitle>Keamanan</CardTitle>
        <CardDescription>
          {hasCredential
            ? "Ganti password akun kamu."
            : "Akun kamu belum punya password — buat agar bisa masuk dengan email."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {message && (
          <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm font-medium text-emerald-500">
            {message}
          </div>
        )}
        {error && (
          <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-medium text-red-500">
            {error}
          </div>
        )}

        {hasCredential ? (
          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label htmlFor="current-password" className={labelClasses}>
                Password Saat Ini
              </label>
              <div className="relative">
                <input
                  id="current-password"
                  type={showCurrent ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className={inputClasses}
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((prev) => !prev)}
                  className="absolute inset-y-0 right-2 my-auto flex h-7 w-7 items-center justify-center rounded-full text-muted transition hover:text-foreground"
                  aria-label={showCurrent ? "Sembunyikan password" : "Tampilkan password"}
                >
                  {showCurrent ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
            <div>
              <label htmlFor="new-password" className={labelClasses}>
                Password Baru
              </label>
              <input
                id="new-password"
                type="password"
                required
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className={inputClasses}
                placeholder="Minimal 8 karakter"
              />
            </div>
            <div>
              <label htmlFor="confirm-new-password" className={labelClasses}>
                Konfirmasi Password Baru
              </label>
              <input
                id="confirm-new-password"
                type="password"
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={inputClasses}
                placeholder="Ulangi password baru"
              />
            </div>
            <Button type="submit" className="w-full py-3" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <ShieldCheck className="h-4 w-4" />
              Simpan password baru
            </Button>
          </form>
        ) : (
          <Button
            variant="outline"
            onClick={handleCreatePassword}
            disabled={isSubmitting}
            className="w-full py-3"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Buat password
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
