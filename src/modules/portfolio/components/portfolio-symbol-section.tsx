"use client";

import { useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/lib/auth-client";
import { usePortfolioSymbol } from "@/modules/portfolio/hooks/use-portfolio-symbol";
import { aggregatePositions } from "@/modules/portfolio/lib/portfolio-math";
import { PositionPreviewCard } from "@/modules/portfolio/components/position-preview-card";
import {
  HoldingFormModal,
} from "@/modules/portfolio/components/holding-form-modal";

type Props = {
  symbol: string;
  price: number | null;
};

/**
 * Container tombol "Add to Your Portfolio" + preview card posisi di /chart.
 * Hook data dipanggil SEKALI di sini lalu dioper ke tombol & kartu.
 */
export function PortfolioSymbolSection({ symbol, price }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const { data: session, isPending } = authClient.useSession();
  const isAuthenticated = !!session?.user && !isPending;

  const {
    holdings,
    brokers,
    isLoading,
    error,
    buy,
  } = usePortfolioSymbol(symbol, isAuthenticated);

  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const activeHoldings = holdings.filter((item) => item.lots > 0);
  const aggregate =
    activeHoldings.length > 0
      ? aggregatePositions(
          activeHoldings.map((item) => ({
            lots: item.lots,
            avgPrice: item.avgPrice,
            costFee: item.costFee,
          })),
        )
      : null;

  const handleOpen = () => {
    if (isPending) return;
    if (!session?.user) {
      const callbackUrl = searchParams.toString()
        ? `${pathname}?${searchParams.toString()}`
        : pathname;
      router.push(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
      return;
    }
    setOpen(true);
  };

  const handleSubmit = async (values: {
    lots: number;
    price: number;
    brokerId?: string;
    newBrokerName?: string;
    feePercent?: number;
  }) => {
    await buy({
      symbol,
      lots: values.lots,
      avgPrice: values.price,
      brokerId: values.brokerId,
      newBrokerName: values.newBrokerName,
      feePercent: values.feePercent,
    });
    setToast(
      `Ditambahkan: ${symbol} (${values.lots} lot @ ${values.price.toLocaleString("id-ID")})`,
    );
    window.setTimeout(() => setToast(null), 3000);
  };

  const brokerCount = activeHoldings.filter(
    (item, index, all) => all.findIndex((h) => h.brokerId === item.brokerId) === index,
  ).length;

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={handleOpen}
        className="w-full rounded-xl bg-emerald-500 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-600 active:scale-[0.99]"
      >
        Add to Your Portfolio
      </button>

      {isAuthenticated && isLoading ? (
        <Skeleton className="h-40 w-full rounded-2xl" />
      ) : isAuthenticated && error ? (
        <p className="text-xs text-muted">{error}</p>
      ) : isAuthenticated && aggregate && aggregate.lots > 0 ? (
        <PositionPreviewCard
          symbol={symbol}
          price={price}
          fallbackPrice={activeHoldings[0]?.currentPrice ?? null}
          aggregate={aggregate}
          brokerCount={brokerCount}
        />
      ) : null}

      {toast && (
        <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-sm font-medium text-emerald-500 shadow-(--shadow)">
          {toast}
        </div>
      )}

      {open && (
        <HoldingFormModal
          mode="buy"
          title="Add to Your Portfolio"
          symbol={symbol}
          brokers={brokers}
          holdings={activeHoldings}
          marketPrice={price}
          submitLabel="Simpan"
          onSubmit={handleSubmit}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}
