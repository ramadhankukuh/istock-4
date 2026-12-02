"use client";

import { Lock } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { useSessionGate } from "@/hooks/use-session-gate";
import { PromptState } from "@/components/ui/prompt-state";
import { Skeleton } from "@/components/ui/skeleton";
import SectionHeading from "@/components/ui/section-heading";
import { SwingScreenerPage } from "@/modules/explore/swing-screener/components/swing-screener-page";

/**
 * Swing Trade Screener di halaman /explore, dengan gating login sendiri:
 * belum login → prompt login; sudah login → tabel + modal setup penuh.
 * Data endpoint juga dijaga server (401 tanpa sesi).
 */
export function SwingTradePreview() {
  const { data: session } = authClient.useSession();
  const gate = useSessionGate();
  const isAuthenticated = !!session?.user;

  if (gate === "loading") {
    return (
      <div className="space-y-4">
        <SectionHeading title="Swing Trade" showInfo={false} />
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-4 w-72" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="space-y-6">
        <SectionHeading title="Swing Trade" showInfo={false} />
        <PromptState
          icon={Lock}
          title="Ruang swing trader"
          description="Screening harian saham IDX: sinyal MA/RSI/MACD + setup BOW/TP1/TP2/SL dari support/resistance. Login dengan Google untuk mengakses."
          actionHref="/login?callbackUrl=/explore"
          actionLabel="Login untuk akses"
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <SwingScreenerPage />
    </div>
  );
}
