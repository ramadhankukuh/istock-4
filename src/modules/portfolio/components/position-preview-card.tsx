"use client";

import Link from "next/link";
import { ChevronRight, Eye, EyeOff } from "lucide-react";
import { useHideAmounts } from "@/modules/portfolio/hooks/use-hide-amounts";

type Aggregate = {
  lots: number;
  avgPrice: number;
  costFee: number;
};

type Props = {
  symbol: string;
  /** Harga dari quote chart; fallback ke currentPrice server. */
  price: number | null;
  fallbackPrice: number | null;
  aggregate: Aggregate;
  brokerCount: number;
};

function formatRp(value: number): string {
  return `Rp ${Math.round(value).toLocaleString("id-ID")}`;
}

function signedRp(value: number): string {
  const abs = Math.abs(Math.round(value)).toLocaleString("id-ID");
  return `${value >= 0 ? "+" : "-"}Rp ${abs}`;
}

function signedPercent(value: number): string {
  return `${value >= 0 ? "+" : "-"}${Math.abs(value).toFixed(2).replace(".", ",")}%`;
}

/**
 * Preview card posisi gabungan semua broker di halaman /chart.
 * Strip aksen merah/hijau, angka besar Market Value, 3 sel: Avg Price,
 * Bal Lot, P/L (bersih fee beli).
 */
export function PositionPreviewCard({
  symbol,
  price,
  fallbackPrice,
  aggregate,
  brokerCount,
}: Props) {
  const { hidden, toggleHidden } = useHideAmounts();

  const effectivePrice = price !== null && price > 0 ? price : fallbackPrice;
  const marketValue =
    effectivePrice === null ? null : aggregate.lots * 100 * effectivePrice;
  const cost = aggregate.lots * 100 * aggregate.avgPrice;
  const pnl = marketValue === null ? null : marketValue - cost - aggregate.costFee;
  const pnlPercent = pnl !== null && cost > 0 ? (pnl / cost) * 100 : null;
  const isLoss = pnl !== null && pnl < 0;

  const mask = (text: string) => (hidden ? "••••••" : text);
  const avgLabel = aggregate.avgPrice.toLocaleString("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-(--border) bg-(--surface) shadow-(--shadow-soft)">
      <div
        className={`absolute inset-y-0 left-0 w-1.5 ${isLoss ? "bg-red-500" : "bg-emerald-500"}`}
        aria-hidden
      />

      <div className="flex items-start justify-between gap-3 p-4 pl-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="truncate text-xs font-medium text-muted">
              Investasi Saya di{" "}
              <span className="font-bold text-foreground">{symbol}</span>
            </p>
            <button
              type="button"
              onClick={toggleHidden}
              className="shrink-0 text-muted transition hover:text-foreground"
              aria-label={hidden ? "Tampilkan angka" : "Sembunyikan angka"}
            >
              {hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          </div>

          <div className="mt-1 flex flex-wrap items-baseline gap-2">
            <p className="text-xl font-bold text-foreground">
              {marketValue === null ? "-" : mask(formatRp(marketValue))}
            </p>
            {pnlPercent !== null && (
              <span
                className={`text-xs font-semibold ${isLoss ? "text-red-500" : "text-emerald-500"}`}
              >
                {signedPercent(pnlPercent)}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[10px] text-muted">
            Market Value{brokerCount > 1 ? ` · ${brokerCount} broker` : ""}
          </p>
        </div>

        <Link
          href="/portfolio"
          className="focus-ring mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-(--border) bg-(--surface-strong) text-muted transition hover:text-foreground"
          aria-label={`Buka portfolio ${symbol}`}
        >
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid grid-cols-3 divide-x divide-(--border) border-t border-(--border)">
        <div className="p-3 pl-5">
          <p className="text-[10px] uppercase tracking-wide text-muted">Avg Price</p>
          <p className="mt-0.5 truncate text-sm font-semibold text-foreground">
            {mask(avgLabel)}
          </p>
        </div>
        <div className="p-3">
          <p className="text-[10px] uppercase tracking-wide text-muted">Bal Lot</p>
          <p className="mt-0.5 truncate text-sm font-semibold text-foreground">
            {mask(String(aggregate.lots))}
          </p>
        </div>
        <div className="p-3">
          <p className="text-[10px] uppercase tracking-wide text-muted">P/L</p>
          <p
            className={`mt-0.5 truncate text-sm font-semibold ${
              pnl === null ? "text-muted" : isLoss ? "text-red-500" : "text-emerald-500"
            }`}
          >
            {pnl === null ? "-" : mask(signedRp(pnl))}
          </p>
        </div>
      </div>
    </div>
  );
}
