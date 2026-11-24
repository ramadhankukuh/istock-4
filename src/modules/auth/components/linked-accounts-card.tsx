"use client";

import { useEffect, useState } from "react";
import { KeyRound, Link2, Loader2, Unlink } from "lucide-react";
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

type AccountItem = {
  id: string;
  providerId: string;
};
function useAccounts() {
  const [accounts, setAccounts] = useState<AccountItem[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    authClient
      .listAccounts()
      .then((result) => {
        if (cancelled) return;
        const { data, error } = result;
        if (error || !data) {
          setAccounts([]);
          return;
        }
        setAccounts(
          data.map((account) => ({
            id: account.id,
            providerId: account.providerId,
          })),
        );
      })
      .catch(() => {
        if (!cancelled) setAccounts([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return accounts;
}

export function LinkedAccountsCard() {
  const accounts = useAccounts();
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const hasCredential = accounts?.some((a) => a.providerId === "credential") ?? false;
  const hasGoogle = accounts?.some((a) => a.providerId === "google") ?? false;
  const isLoaded = accounts !== null;
  // Google hanya boleh diputus bila masih ada metode login lain (email+password).
  const canUnlinkGoogle = hasCredential;

  const handleLinkGoogle = async () => {
    setIsBusy(true);
    await authClient.linkSocial({
      provider: "google",
      callbackURL: "/settings",
    });
    setIsBusy(false);
  };

  const handleUnlinkGoogle = async () => {
    const confirmed = window.confirm(
      "Putuskan akun Google dari iStock? Kamu tetap bisa masuk dengan email & password.",
    );
    if (!confirmed) return;

    setIsBusy(true);
    const googleAccount = accounts?.find((a) => a.providerId === "google");
    if (!googleAccount) {
      setIsBusy(false);
      return;
    }
    const { error } = await authClient.unlinkAccount({
      accountId: googleAccount.id,
    });
    setIsBusy(false);

    if (error) {
      setMessage(
        "Gagal memutus akun Google. Minimal harus tersisa satu metode login.",
      );
      return;
    }
    setMessage("Akun Google diputus.");
    window.location.reload();
  };

  return (
    <Card className="border-(--border) bg-(--surface)">
      <CardHeader>
        <CardTitle>Akun tertaut</CardTitle>
        <CardDescription>
          Kelola metode masuk ke akun iStock kamu.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {!isLoaded ? (
          <div className="flex items-center gap-2 rounded-2xl border border-(--border) bg-(--surface-strong) p-4 text-sm text-muted">
            <Loader2 className="h-4 w-4 animate-spin" />
            Memuat metode login…
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-(--border) bg-(--surface-strong) p-4">
              <div className="flex items-center gap-3">
                <KeyRound className="h-4 w-4 text-(--accent)" />
                <div>
                  <p className="text-sm font-semibold">Email &amp; Password</p>
                  <p className="text-xs text-muted">
                    {hasCredential ? "Aktif" : "Belum diatur"}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-2xl border border-(--border) bg-(--surface-strong) p-4">
              <div className="flex items-center gap-3">
                <GoogleIcon className="h-4 w-4 shrink-0" />
                <div>
                  <p className="text-sm font-semibold">Google</p>
                  <p className="text-xs text-muted">
                    {hasGoogle ? "Terhubung" : "Belum terhubung"}
                  </p>
                </div>
              </div>
              {hasGoogle ? (
                <Button
                  variant="outline"
                  onClick={handleUnlinkGoogle}
                  disabled={isBusy || !canUnlinkGoogle}
                  className="shrink-0"
                >
                  {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                  <Unlink className="h-4 w-4" />
                  Putuskan
                </Button>
              ) : (
                <Button
                  variant="outline"
                  onClick={handleLinkGoogle}
                  disabled={isBusy}
                  className="shrink-0"
                >
                  {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                  <Link2 className="h-4 w-4" />
                  Hubungkan Google
                </Button>
              )}
            </div>

            {!canUnlinkGoogle && hasGoogle && (
              <p className="text-xs text-muted">
                Atur email &amp; password dulu (lewat «Buat password») sebelum
                memutus Google, agar tidak terkunci dari akun.
              </p>
            )}

            {message && (
              <p className="text-xs font-medium text-foreground">{message}</p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
