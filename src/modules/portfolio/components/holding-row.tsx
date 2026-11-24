"use client";

import { Trash2 } from "lucide-react";

type Props = {
  symbol: string;
  lots: number;
  avgPrice: number;
  currentPrice: number | null;
  value: number | null;
  pnl: number | null;
  pnlPercent: number | null;
  onEdit: () => void;
  onDelete: () => void;
};

function formatRp(value: number): string {
  return `Rp ${value.toLocaleString("id-ID")}`;
}

/** Satu baris aset di daftar portfolio. DOM & class mengikuti baris dummy lama. */
export function HoldingRow({
  symbol,
  lots,
  avgPrice,
  currentPrice,
  value,
  pnl: holdingPnl,
  pnlPercent: holdingPnlPercent,
  onEdit,
  onDelete,
}: Props) {
  return (
    <div className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-blue-500" />
          <p className="truncate text-sm font-semibold">{symbol}</p>
          <span className="shrink-0 text-[10px] uppercase tracking-wider text-muted">
            Saham ID
          </span>
        </div>
        <p className="truncate text-xs text-muted">
          {lots} lot @ {avgPrice.toLocaleString("id-ID")}
        </p>
        <p className="mt-0.5 text-xs text-muted">
          Harga kini: {currentPrice === null ? "-" : formatRp(currentPrice)}
        </p>
      </div>
      <div className="text-right">
        <p className="text-sm font-semibold">
          {value === null ? "-" : formatRp(value)}
        </p>
        <p
          className={`text-xs font-medium ${
            holdingPnl === null
              ? "text-muted"
              : holdingPnl >= 0
                ? "text-emerald-500"
                : "text-red-500"
          }`}
        >
          {holdingPnl === null
            ? "-"
            : `${holdingPnl >= 0 ? "+" : ""}${formatRp(holdingPnl)} (${holdingPnlPercent !== null && holdingPnlPercent >= 0 ? "+" : ""}${holdingPnlPercent !== null ? holdingPnlPercent.toFixed(2) : "-"}%)`}
        </p>
        <div className="mt-1 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onEdit}
            className="text-xs font-medium text-muted underline underline-offset-2 transition hover:text-foreground"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="inline-flex items-center gap-1 text-xs font-medium text-red-500 underline underline-offset-2 transition hover:opacity-80"
            aria-label={`Hapus ${symbol}`}
          >
            <Trash2 className="h-3 w-3" />
            Hapus
          </button>
        </div>
      </div>
    </div>
  );
}
