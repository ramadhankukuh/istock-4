"use client";

import { signIn, useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BarChart3,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Suspense, useEffect } from "react";
import GoogleIcon from "@/components/icons/google-icon";
import { features, securityPoints } from "@/modules/auth/data";

function LoginPageContent() {
  const { status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") ?? "/explore";

  useEffect(() => {
    if (status === "authenticated") {
      router.replace(callbackUrl);
    }

  }, [status, callbackUrl, router]);

  if (status === "authenticated") {
    return null;
  }

  return (
    <section className="flex items-start justify-center min-h-[calc(100vh-12rem)] py-12 sm:py-16 lg:py-24">
      <div className="w-full max-w-md sm:max-w-lg md:max-w-xl space-y-8 px-4">
        <div className="text-center space-y-3">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-3xl border border-(--border) bg-(--surface-strong) shadow-(--shadow-soft)">
            <BarChart3 className="h-7 w-7 text-(--accent)" />
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">
            Masuk ke iStock
          </h1>
          <p className="text-sm text-muted max-w-lg mx-auto">
            Login untuk mengakses fitur eksklusif seperti Swing Trade, watchlist
            pribadi, dan preset tersimpan.
          </p>
        </div>

        <div className="grid gap-6 md:gap-8 md:grid-cols-[1.3fr_1fr]">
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
  className="w-full gap-3 py-3" 
  onClick={() => signIn("google", { callbackUrl })}
>
  <GoogleIcon className="h-5 w-5 shrink-0" />
</Button>

              <div className="border-t border-(--border) pt-4">
                <p className="text-xs text-muted text-center">
                  Dengan login, kamu menyetujui data dasar (nama &amp; email)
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
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {features.map((item) => (
            <div
              key={item}
              className="rounded-2xl border border-(--border) bg-(--surface-strong) p-4 text-sm flex items-center gap-3"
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
