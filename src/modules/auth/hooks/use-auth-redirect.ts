"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { sanitizeCallbackUrl } from "@/modules/auth/lib/callback-url";

/**
 * Untuk halaman masuk & daftar: baca `callbackUrl` dan alihkan user yang sudah
 * login. `isBlocked` = jangan render form (sesi dimuat / akan dialihkan).
 */
export function useAuthRedirect() {
  const { data: session, isPending } = authClient.useSession();
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawCallbackUrl = searchParams.get("callbackUrl");
  const callbackUrl = sanitizeCallbackUrl(rawCallbackUrl, "/explore");
  const isAuthenticated = !!session?.user;

  // Better Auth menyalakan `isPending` lagi tiap memuat ulang sesi tamu (mis.
  // saat tab difokuskan). Hanya muatan pertama yang boleh menyembunyikan form,
  // supaya isiannya tidak hilang.
  const [hasLoaded, setHasLoaded] = useState(false);
  if (!isPending && !hasLoaded) setHasLoaded(true);

  useEffect(() => {
    if (isPending || !isAuthenticated) return;
    router.replace(callbackUrl);
  }, [isPending, isAuthenticated, callbackUrl, router]);

  return {
    callbackUrl,
    rawCallbackUrl,
    searchParams,
    isBlocked: !hasLoaded || isAuthenticated,
  };
}
