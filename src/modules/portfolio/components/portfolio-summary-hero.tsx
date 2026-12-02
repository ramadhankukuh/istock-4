"use client";

import { Eye, EyeOff } from "lucide-react";
import { formatPercent, formatRupiah } from "@/lib/utils/format";
import type { Summary } from "@/modules/portfolio/lib/portfolio-math";
import { useHideAmounts } from "@/modules/portfolio/hooks/use-hide-amounts";

type Props = {
  summary: Summary;
  realizedTotal: number;
};

function formatSignedRp(value: number): string {
  const abs = formatRupiah(Math.abs(value)).slice(3);
  return `${value >= 0 ? "+" : "-"}Rp ${abs}`;
}

/**
 * Hero ringkasan /portfolio: Total Nilai besar, Total Modal, P/L belum
 * terealisasi (bersih fee beli), P/L terealisasi, dan total fee.
 * Tombol mata menyembunyikan nominal (persist localStorage).
 */
export function PortfolioSummaryHero({ summary, realizedTotal }: Props) {
  const { hidden, toggleHidden } = useHideAmounts();

  const mask = (text: string) => (hidden ? "••••••" : text);
  const unrealizedLoss = summary.totalPnl < 0;

  return (
    <div className="rounded-2xl border border-(--border) bg-(--surface) p-5 shadow-(--shadow-soft) sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted">Total Nilai</p>
          <p className="mt-1 truncate text-3xl font-bold text-foreground">
            {mask(formatRupiah(summary.totalValue))}
          </p>
        </div>
        <button
          type="button"
          onClick={toggleHidden}
          className="focus-ring inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-(--border) bg-(--surface-strong) text-muted transition hover:text-foreground"
          aria-label={hidden ? "Tampilkan angka" : "Sembunyikan angka"}
        >
          {hidden ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4">
        <div>
          <p className="text-[10px] uppercase tracking-wide text-muted">Total Modal</p>
          <p className="mt-0.5 text-sm font-semibold text-foreground">
            {mask(formatRupiah(summary.totalCost))}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wide text-muted">
            P/L Belum Terealisasi
          </p>
          <p
            className={`mt-0.5 text-sm font-semibold ${
              unrealizedLoss ? "text-red-500" : "text-emerald-500"
            }`}
          >
            {mask(
              `${formatSignedRp(summary.totalPnl)} (${formatPercent(summary.totalPnlPercent)})`,
            )}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wide text-muted">
            P/L Terealisasi
          </p>
          <p
            className={`mt-0.5 text-sm font-semibold ${
              realizedTotal < 0 ? "text-red-500" : "text-emerald-500"
            }`}
          >
            {mask(formatSignedRp(realizedTotal))}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wide text-muted">Total Fee Beli</p>
          <p className="mt-0.5 text-sm font-semibold text-foreground">
            {mask(formatRupiah(summary.totalCostFee))}
          </p>
        </div>
      </div>

      {summary.hasMissingPrice && (
        <p className="mt-3 text-xs text-muted">
          Sebagian aset belum punya harga pasar terakhir (bursa belum buka /
          data belum tersedia) — nilainya belum dihitung di Total Nilai.
        </p>
      )}
    </div>
  );
}
