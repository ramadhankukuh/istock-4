"use client";

import { useEffect, useSyncExternalStore } from "react";
import { authClient } from "@/lib/auth-client";

const AUTH_HINT_KEY = "stockgo-auth-hint";

export type SessionGate = "loading" | "authenticated" | "guest";

/**
 * Set hint "user sedang/kemungkinan login" sebelum redirect ke alur login
 * (email/password atau Google), supaya gating client tidak menyempatkan
 * menampilkan prompt "Login untuk akses" pada user yang memang akan login.
 * Hint basi (login dibatalkan) terhapus otomatis saat get-session kembali.
 */
export function markAuthHint() {
  try {
    window.localStorage.setItem(AUTH_HINT_KEY, "1");
  } catch {
    // mode privat / storage tidak tersedia: hint hanya optimasi, aman diabaikan
  }
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getHintSnapshot(): string | null {
  try {
    return window.localStorage.getItem(AUTH_HINT_KEY);
  } catch {
    return null;
  }
}

// Snapshot server: hint belum diketahui → cabang loading (skeleton) saat SSR.
function getHintServerSnapshot(): string | null {
  return null;
}

/**
 * Status sesi untuk gating client (Portfolio & Swing Trade).
 * "loading" hanya bila hint menyebut user kemungkinan login; guest tanpa hint
 * langsung "guest" tanpa menunggu round-trip GET /api/auth/get-session.
 */
export function useSessionGate(): SessionGate {
  const hint = useSyncExternalStore(
    subscribe,
    getHintSnapshot,
    getHintServerSnapshot,
  );
  const { data: session, isPending } = authClient.useSession();

  // Perbarui hint setelah sesi selesai dimuat (bukan saat render).
  useEffect(() => {
    if (isPending) return;
    try {
      if (session?.user) {
        window.localStorage.setItem(AUTH_HINT_KEY, "1");
      } else {
        window.localStorage.removeItem(AUTH_HINT_KEY);
      }
    } catch {
      // abaikan: hint hanya optimasi
    }
  }, [isPending, session]);

  if (isPending) return hint === "1" ? "loading" : "guest";
  return session?.user ? "authenticated" : "guest";
}
