"use client";

import { useState } from "react";
import { formatRupiah } from "@/lib/utils/format";
import type { PortfolioTransaction } from "@/modules/portfolio/types";

type Props = {
  items: PortfolioTransaction[];
  symbols: string[];
  isLoading: boolean;
  error: string | null;
};

const DAY_OPTIONS = {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
} as const;

/** Tab Riwayat: transaksi terbaru dulu, filter saham opsional. */
export function TransactionsTab({ items, symbols, isLoading, error }: Props) {
  const [filter, setFilter] = useState("");

  const visible = filter
    ? items.filter((item) => item.symbol === filter)
    : items;

  if (isLoading) {
    return (
      <div className="space-y-3">
        <div className="h-12 w-full animate-pulse rounded-xl bg-(--surface-strong)" />
        <div className="h-12 w-full animate-pulse rounded-xl bg-(--surface-strong)" />
        <div className="h-12 w-full animate-pulse rounded-xl bg-(--surface-strong)" />
      </div>
    );
  }

  if (error) {
    return <p className="py-6 text-center text-sm text-red-500">{error}</p>;
  }

  if (items.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted">
        Belum ada transaksi. Mulai dari tombol Buy di tab Posisi.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {symbols.length > 1 && (
        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          className="w-full rounded-lg border border-(--border) bg-(--surface-strong) p-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-(--ring)"
          aria-label="Filter saham"
        >
          <option value="">Semua saham</option>
          {symbols.map((symbol) => (
            <option key={symbol} value={symbol}>
              {symbol}
            </option>
          ))}
        </select>
      )}

      {visible.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">
          Tidak ada transaksi untuk saham ini.
        </p>
      ) : (
        <ul className="space-y-2">
          {visible.map((item) => (
            <li
              key={item.id}
              className="rounded-xl border border-(--border) bg-(--surface) p-3"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      item.side === "BUY"
                        ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
                        : "border border-red-500/30 bg-red-500/10 text-red-500"
                    }`}
                  >
                    {item.side}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {item.symbol}
                    </p>
                    <p className="truncate text-[10px] text-muted">
                      {item.brokerName} ·{" "}
                      {new Date(item.createdAt).toLocaleDateString(
                        "id-ID",
                        DAY_OPTIONS,
                      )}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-xs font-semibold text-foreground">
                    {item.lots} lot @ {item.price.toLocaleString("id-ID")}
                  </p>
                  <p className="text-[10px] text-muted">
                    Fee {formatRupiah(item.feeAmount)}
                  </p>
                  {item.side === "SELL" && item.realizedPnl !== null && (
                    <p
                      className={`text-[10px] font-semibold ${
                        item.realizedPnl < 0 ? "text-red-500" : "text-emerald-500"
                      }`}
                    >
                      {item.realizedPnl >= 0 ? "+" : "-"}Rp{" "}
                      {Math.abs(Math.round(item.realizedPnl)).toLocaleString("id-ID")}
                    </p>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
