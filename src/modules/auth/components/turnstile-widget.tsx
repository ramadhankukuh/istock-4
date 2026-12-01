"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "@/components/providers/theme-provider";
import { publicEnv } from "@/lib/env.client";
import { loadTurnstile } from "@/modules/auth/lib/turnstile-script";

// Lebar minimum widget "flexible"; di bawah ini pakai "compact".
const FLEXIBLE_MIN_WIDTH = 300;

/**
 * Widget Cloudflare Turnstile. `onTokenChange("")` berarti token belum ada
 * atau sudah kedaluwarsa. `onTokenChange` harus stabil (setter state).
 */
export default function TurnstileWidget({
  onTokenChange,
}: {
  onTokenChange: (token: string) => void;
}) {
  const { theme } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const [hasError, setHasError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const siteKey = publicEnv.turnstileSiteKey;

  useEffect(() => {
    const container = containerRef.current;
    if (!siteKey || !container) return;

    let cancelled = false;
    let widgetId: string | undefined;

    const handleError = () => {
      onTokenChange("");
      setHasError(true);
    };

    loadTurnstile()
      .then((turnstile) => {
        if (cancelled) return;
        widgetId = turnstile.render(container, {
          sitekey: siteKey,
          theme,
          size:
            container.clientWidth < FLEXIBLE_MIN_WIDTH ? "compact" : "flexible",
          language: "id",
          callback: (token) => {
            setHasError(false);
            onTokenChange(token);
          },
          "expired-callback": () => onTokenChange(""),
          "timeout-callback": () => onTokenChange(""),
          "error-callback": handleError,
        });
      })
      .catch(() => {
        if (!cancelled) handleError();
      });

    return () => {
      cancelled = true;
      if (widgetId) window.turnstile?.remove(widgetId);
      onTokenChange("");
    };
  }, [siteKey, theme, attempt, onTokenChange]);

  if (!siteKey) return null;

  return (
    <div className="space-y-2">
      {/* color-scheme normal: tanpa ini iframe pihak ketiga bisa diberi latar
          putih solid oleh browser saat halaman memakai color-scheme dark. */}
      <div
        ref={containerRef}
        className="min-h-[65px] w-full [color-scheme:normal]"
      />
      {hasError && (
        <p className="text-xs text-red-500">
          Verifikasi keamanan gagal dimuat. Periksa koneksi atau pemblokir iklan,
          lalu{" "}
          <button
            type="button"
            onClick={() => {
              setHasError(false);
              setAttempt((value) => value + 1);
            }}
            className="font-semibold underline underline-offset-2"
          >
            coba lagi
          </button>
          .
        </p>
      )}
    </div>
  );
}
