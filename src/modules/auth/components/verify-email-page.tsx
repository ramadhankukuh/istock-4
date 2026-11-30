"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { outlineLinkClasses } from "@/modules/auth/lib/form-classes";
import AuthAlert from "./auth-alert";
import AuthSplitLayout from "./auth-split-layout";

/** Memverifikasi token dari link email, lalu mengalihkan ke halaman masuk. */
export default function VerifyEmailPage({ token }: { token: string }) {
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    authClient
      .verifyEmail({ query: { token } })
      .then(({ error }) => {
        if (cancelled) return;
        if (error) {
          setHasFailed(true);
          return;
        }
        // Muat penuh agar cookie sesi baru terbaca; bila sudah login,
        // halaman masuk langsung mengalihkan ke /explore.
        window.location.replace("/login?verified=1");
      })
      .catch(() => {
        if (!cancelled) setHasFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <AuthSplitLayout>
      <div className="space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Verifikasi email</h1>
          <p className="text-sm text-muted">
            {hasFailed
              ? "Masuk dengan email & password kamu untuk mendapat link baru."
              : "Tunggu sebentar, email kamu sedang diverifikasi."}
          </p>
        </div>

        {hasFailed ? (
          <div className="space-y-4">
            <AuthAlert variant="error">
              Link verifikasi tidak valid atau sudah kedaluwarsa.
            </AuthAlert>
            <Link href="/login" className={outlineLinkClasses}>
              Ke halaman masuk
            </Link>
          </div>
        ) : (
          <div role="status" className="flex justify-center py-4">
            <Loader2 className="h-6 w-6 animate-spin text-(--accent)" />
            <span className="sr-only">Memverifikasi…</span>
          </div>
        )}
      </div>
    </AuthSplitLayout>
  );
}
