import {
  formatCompactId,
  formatCompactRupiah,
  formatPercent,
} from "@/lib/utils/format";
import type { LiveMoverItem, MarketLivePayload } from "../types";

type BoardItem = {
  stockCode: string;
  stockName: string;
  value: number;
  valueLabel: string;
  valueClassName?: string;
};

function toBoardItems(
  rows: LiveMoverItem[],
  toValue: (row: LiveMoverItem) => number,
  toLabel: (row: LiveMoverItem) => string,
  valueClassName?: string,
): BoardItem[] {
  return rows.map((row) => ({
    stockCode: row.stockCode,
    stockName: row.stockName,
    value: toValue(row),
    valueLabel: toLabel(row),
    ...(valueClassName ? { valueClassName } : {}),
  }));
}

/**
 * Petakan movers TradingView ke bentuk item `StockSummaryBoard`;
 * kelas nilai hijau/merah sama seperti `generateLeaderboards`.
 */
export function mapLiveMoversToBoards(
  movers: Extract<MarketLivePayload, { live: true }>["movers"],
): {
  topValue: BoardItem[];
  topGainer: BoardItem[];
  topLoser: BoardItem[];
  topVolume: BoardItem[];
} {
  return {
    topValue: toBoardItems(
      movers.value,
      (row) => row.value ?? 0,
      (row) => formatCompactRupiah(row.value ?? 0),
    ),
    topGainer: toBoardItems(
      movers.gainers,
      (row) => row.changePct ?? 0,
      (row) => formatPercent(row.changePct ?? 0),
      "text-emerald-500",
    ),
    topLoser: toBoardItems(
      movers.losers,
      (row) => row.changePct ?? 0,
      (row) => formatPercent(row.changePct ?? 0),
      "text-red-500",
    ),
    topVolume: toBoardItems(
      movers.volume,
      (row) => row.volume ?? 0,
      (row) => formatCompactId(row.volume ?? 0),
    ),
  };
}
