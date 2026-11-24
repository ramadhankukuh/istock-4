"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LogOut } from "lucide-react";
import {
  LockKeyhole,
  Shield,
  ShieldCheck,
  FileText,
  ExternalLink,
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
import { authClient } from "@/lib/auth-client";
import { useTheme } from "@/components/providers/theme-provider";
import { ThemeToggleButton } from "@/components/ui/theme-toggle-button";
import GoogleIcon from "@/components/icons/google-icon";
import { LinkedAccountsCard } from "@/modules/auth/components/linked-accounts-card";
import { ChangePasswordCard } from "@/modules/auth/components/change-password-card";
import { features, securityPoints } from "@/modules/auth/data";

function getInitials(name: string | null | undefined): string {
  if (!name) return "?";
  return name
    .split(" ")
    .map((part) => part.charAt(0).toUpperCase())
    .slice(0, 2)
    .join("");
}

export default function SettingsPage() {
  const { data: session, isPending } = authClient.useSession();
  const { theme } = useTheme();
  const router = useRouter();

  const isAuthenticated = !!session?.user;
  const user = session?.user;
  const initials = getInitials(user?.name);

  // Daftar metode login user — dipakai untuk memilih mode kartu keamanan.
  const [accountProviderIds, setAccountProviderIds] = useState<string[] | null>(
    null,
  );

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    authClient
      .listAccounts()
      .then((result) => {
        if (cancelled) return;
        const { data } = result;
        setAccountProviderIds(
          data ? data.map((account) => account.providerId) : [],
        );
      })
      .catch(() => {
        if (!cancelled) setAccountProviderIds([]);
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const hasCredentialAccount =
    accountProviderIds?.includes("credential") ?? false;

  const handleSignOut = async () => {
    await authClient.signOut();
    router.push("/");
  };

  if (isPending) {
    return (
      <section className="space-y-6 pt-4">
        <div className="flex flex-col items-center gap-3">
          <div className="h-20 w-20 animate-pulse rounded-full bg-(--surface-strong)" />
          <div className="h-5 w-40 animate-pulse rounded bg-(--surface-strong)" />
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      {/* Profil */}
      {isAuthenticated ? (
        <div className="flex flex-col items-center gap-2 pt-4">
          {user?.image ? (
            // eslint-disable-next-line @next/next/no-img-element -- avatar eksternal (Google), ukuran kecil & sudah terkualifikasi
            <img
              src={user.image}
              alt={user?.name ?? "Profile"}
              className="h-20 w-20 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-(--accent) text-xl font-bold text-white">
              {initials}
            </div>
          )}
          <h1 className="mt-1 text-xl font-semibold">{user?.name ?? "User"}</h1>
          <p className="text-sm text-muted">{user?.email}</p>
        </div>
      ) : (
        <div className="space-y-6 pt-4">
          <Card className="border-(--border) bg-(--surface)">
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <CardTitle>Login dengan Google</CardTitle>
                  <CardDescription>
                    Gunakan akun Google-mu untuk masuk — cepat, aman, tanpa
                    perlu daftar akun baru.
                  </CardDescription>
                </div>
                <LockKeyhole className="h-5 w-5 shrink-0 text-(--accent)" />
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <Button
                className="w-full gap-3 py-2.5"
                onClick={() =>
                  authClient.signIn.social({
                    provider: "google",
                    callbackURL: "/settings",
                  })
                }
              >
                <GoogleIcon className="h-5 w-5 shrink-0" />
                <span>Login dengan Google</span>
              </Button>
              <p className="text-center text-xs text-muted">
                Belum punya akun?{" "}
                <Link
                  href="/login"
                  className="font-medium underline underline-offset-2 hover:text-foreground"
                >
                  Masuk / daftar dengan email
                </Link>
              </p>
              <div className="border-t border-(--border) pt-4">
                <p className="text-center text-xs text-muted">
                  Dengan login, kamu menyetujui data dasar (nama &amp; email)
                  digunakan untuk mengelola akun iStock-mu.
                </p>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-3">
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
                      <p className="font-medium text-foreground">
                        {point.title}
                      </p>
                      <p className="mt-1 text-muted">{point.desc}</p>
                    </div>
                  </div>
                </div>
              );
            })}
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
      )}

      {isAuthenticated && user && (
        <>
          <LinkedAccountsCard />
          <ChangePasswordCard
            email={user.email}
            hasCredential={hasCredentialAccount}
          />
        </>
      )}

      {/* Tampilan */}
      <Card className="border-(--border) bg-(--surface)">
        <CardHeader>
          <CardTitle>Tampilan</CardTitle>
          <CardDescription>Atur tema tampilan aplikasi.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between rounded-2xl border border-(--border) bg-(--surface-strong) p-4">
            <div>
              <p className="text-sm font-semibold">Tema</p>
              <p className="text-xs text-muted">
                {theme === "dark" ? "Mode gelap" : "Mode terang"}
              </p>
            </div>
            <ThemeToggleButton className="focus-ring inline-flex h-10 w-10 items-center justify-center rounded-full border border-(--border) bg-(--surface) transition hover:bg-(--surface-strong)" />
          </div>
        </CardContent>
      </Card>

      {/* Lainnya */}
      <Card className="border-(--border) bg-(--surface)">
        <CardHeader>
          <CardTitle>Lainnya</CardTitle>
          <CardDescription>Informasi platform dan legal.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Link
            href="/syarat-ketentuan"
            className="focus-ring flex items-center justify-between rounded-2xl border border-(--border) bg-(--surface-strong) p-4 text-sm transition hover:bg-(--surface)"
          >
            <div className="flex items-center gap-3">
              <FileText className="h-4 w-4 text-(--accent)" />
              <span className="font-medium">Syarat dan Ketentuan</span>
            </div>
            <ExternalLink className="h-4 w-4 text-muted" />
          </Link>
          <Link
            href="/kebijakan-privasi"
            className="focus-ring flex items-center justify-between rounded-2xl border border-(--border) bg-(--surface-strong) p-4 text-sm transition hover:bg-(--surface)"
          >
            <div className="flex items-center gap-3">
              <Shield className="h-4 w-4 text-(--accent)" />
              <span className="font-medium">Kebijakan Privasi</span>
            </div>
            <ExternalLink className="h-4 w-4 text-muted" />
          </Link>
        </CardContent>
      </Card>

      {isAuthenticated && (
        <div className="flex justify-center pb-8">
          <Button variant="outline" onClick={handleSignOut}>
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </div>
      )}
    </section>
  );
}

