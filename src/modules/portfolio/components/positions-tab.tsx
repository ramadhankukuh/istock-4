"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { StockLogo } from "@/components/ui/stock-logo";
import { formatRupiah } from "@/lib/utils/format";
import {
  holdingCost,
  holdingValue,
  pnlNet,
  pnlNetPercent,
} from "@/modules/portfolio/lib/portfolio-math";
import type { SymbolGroup } from "@/modules/portfolio/lib/portfolio-groups";
import type { PortfolioHolding } from "@/modules/portfolio/types";

type Props = {
  groups: SymbolGroup[];
  onBuySymbol: (symbol: string) => void;
  onBuyBroker: (holding: PortfolioHolding) => void;
  onSell: (holding: PortfolioHolding) => void;
  onEdit: (holding: PortfolioHolding) => void;
  onDelete: (holding: PortfolioHolding) => void;
};

function formatSignedRp(value: number): string {
  const abs = formatRupiah(Math.abs(value)).slice(3);
  return `${value >= 0 ? "+" : "-"}Rp ${abs}`;
}

function pnlClasses(value: number | null): string {
  if (value === null) return "text-muted";
  return value < 0 ? "text-red-500" : "text-emerald-500";
}

function BrokerRow({
  holding,
  onBuyBroker,
  onSell,
  onEdit,
  onDelete,
}: {
  holding: PortfolioHolding;
  onBuyBroker: (holding: PortfolioHolding) => void;
  onSell: (holding: PortfolioHolding) => void;
  onEdit: (holding: PortfolioHolding) => void;
  onDelete: (holding: PortfolioHolding) => void;
}) {
  const cost = holdingCost(holding.lots, holding.avgPrice);
  const value = holdingValue(holding.lots, holding.currentPrice);
  const rowPnl = pnlNet(cost, holding.costFee, value);
  const rowPnlPercent = pnlNetPercent(cost, holding.costFee, value);

  return (
    <div className="rounded-xl bg-(--surface-strong) p-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-foreground">
            {holding.brokerName}
          </p>
          <p className="truncate text-[10px] text-muted">
            {holding.lots} lot @ {holding.avgPrice.toLocaleString("id-ID")}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-xs font-semibold text-foreground">
            {value === null ? "-" : formatRupiah(value)}
          </p>
          <p className={`text-[10px] font-medium ${pnlClasses(rowPnl)}`}>
            {rowPnl === null
              ? "-"
              : `${formatSignedRp(rowPnl)} (${rowPnlPercent === null ? "-" : formatPercentSigned(rowPnlPercent)})`}
          </p>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-3">
        <button
          type="button"
          onClick={() => onBuyBroker(holding)}
          className="text-[10px] font-medium text-muted underline underline-offset-2 transition hover:text-foreground"
        >
          Buy
        </button>
        <button
          type="button"
          onClick={() => onSell(holding)}
          className="text-[10px] font-medium text-muted underline underline-offset-2 transition hover:text-foreground"
        >
          Sell
        </button>
        <button
          type="button"
          onClick={() => onEdit(holding)}
          className="text-[10px] font-medium text-muted underline underline-offset-2 transition hover:text-foreground"
        >
          Edit
        </button>
        <button
          type="button"
          onClick={() => onDelete(holding)}
          className="text-[10px] font-medium text-red-500 underline underline-offset-2 transition hover:opacity-80"
        >
          Hapus
        </button>
      </div>
    </div>
  );
}

/** Tab Posisi: kartu per saham (gabungan broker), expand → baris per broker. */
export function PositionsTab({
  groups,
  onBuySymbol,
  onBuyBroker,
  onSell,
  onEdit,
  onDelete,
}: Props) {
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <div className="space-y-3">
      {groups.map((group) => {
        const value = group.value > 0 ? group.value : null;
        const cost = holdingCost(group.aggregate.lots, group.aggregate.avgPrice);
        const groupPnl = value === null ? null : pnlNet(cost, group.aggregate.costFee, value);
        const groupPnlPercent =
          value === null ? null : pnlNetPercent(cost, group.aggregate.costFee, value);
        const isOpen = expanded === group.symbol;

        return (
          <div
            key={group.symbol}
            className="rounded-2xl border border-(--border) bg-(--surface) p-4 shadow-(--shadow-soft)"
          >
            <div className="flex items-center gap-3">
              <StockLogo symbol={group.symbol} size={36} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-foreground">
                  {group.symbol}
                </p>
                <p className="truncate text-[10px] text-muted">
                  {group.aggregate.lots} lot @{" "}
                  {group.aggregate.avgPrice.toLocaleString("id-ID", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-sm font-semibold text-foreground">
                  {value === null ? "-" : formatRupiah(value)}
                </p>
                <p className={`text-[10px] font-medium ${pnlClasses(groupPnl)}`}>
                  {groupPnl === null
                    ? "-"
                    : `${formatSignedRp(groupPnl)} (${groupPnlPercent === null ? "-" : formatPercentSigned(groupPnlPercent)})`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExpanded(isOpen ? null : group.symbol)}
                className="focus-ring inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-(--border) bg-(--surface-strong) text-muted transition hover:text-foreground"
                aria-expanded={isOpen}
                aria-label={isOpen ? `Tutup detail ${group.symbol}` : `Detail ${group.symbol}`}
              >
                {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>
            </div>

            {isOpen && (
              <div className="mt-3 space-y-2">
                {group.holdings.map((holding) => (
                  <BrokerRow
                    key={holding.id}
                    holding={holding}
                    onBuyBroker={onBuyBroker}
                    onSell={onSell}
                    onEdit={onEdit}
                    onDelete={onDelete}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => onBuySymbol(group.symbol)}
                  className="w-full rounded-xl border border-(--border) bg-transparent py-2 text-xs font-semibold text-foreground transition hover:bg-(--surface-strong)"
                >
                  Buy {group.symbol}
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function formatPercentSigned(value: number): string {
  return `${value >= 0 ? "+" : "-"}${Math.abs(value).toFixed(2).replace(".", ",")}%`;
}
