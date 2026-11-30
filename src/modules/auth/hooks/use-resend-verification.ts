"use client";

import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { getSecurityErrorMessage } from "@/modules/auth/lib/auth-errors";

const RESEND_COOLDOWN_SECONDS = 60;

type FetchOptions = { headers: Record<string, string> } | undefined;

/** State tombol "Kirim ulang email verifikasi" beserta hitung mundurnya. */
export function useResendVerification() {
  const [email, setEmail] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timeoutId = window.setTimeout(
      () => setCooldown((value) => value - 1),
      1000,
    );
    return () => clearTimeout(timeoutId);
  }, [cooldown]);

  /** Dipanggil setelah server mengirim email verifikasi ke `target`. */
  const start = (target: string) => {
    setEmail(target);
    setCooldown(RESEND_COOLDOWN_SECONDS);
  };

  const clear = () => {
    setEmail(null);
    setCooldown(0);
  };

  /** Kirim ulang email. Mengembalikan pesan error, atau `null` bila sukses. */
  const resend = async (fetchOptions: FetchOptions): Promise<string | null> => {
    if (!email) return null;
    setIsSending(true);
    const { error } = await authClient.sendVerificationEmail({
      email,
      fetchOptions,
    });
    setIsSending(false);

    if (error) {
      return (
        getSecurityErrorMessage(error) ??
        "Gagal mengirim email. Coba lagi nanti."
      );
    }
    setCooldown(RESEND_COOLDOWN_SECONDS);
    return null;
  };

  return { email, cooldown, isSending, start, clear, resend };
}
