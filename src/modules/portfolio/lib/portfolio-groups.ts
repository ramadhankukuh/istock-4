import { aggregatePositions } from "@/modules/portfolio/lib/portfolio-math";
import type { Position } from "@/modules/portfolio/lib/portfolio-math";
import type { PortfolioHolding } from "@/modules/portfolio/types";

/** localStorage key bersama untuk sembunyikan nominal (hero & preview card). */
export const HIDE_AMOUNTS_KEY = "portfolio:hideAmounts";

export type SymbolGroup = {
  symbol: string;
  holdings: PortfolioHolding[];
  /** Gabungan semua broker (lot, avg tertimbang, fee). */
  aggregate: Position;
  /** Nilai pasar gabungan; tanpa harga → 0 + hasMissingPrice. */
  value: number;
  hasMissingPrice: boolean;
};

/**
 * Kelompokkan posisi per saham (gabungan semua broker), urut nilai terbesar.
 * Tax note: dipakai tab Posisi & donut alokasi di halaman /portfolio.
 */
export function groupHoldingsBySymbol(items: PortfolioHolding[]): SymbolGroup[] {
  const bySymbol = new Map<string, PortfolioHolding[]>();
  for (const item of items) {
    const list = bySymbol.get(item.symbol) ?? [];
    list.push(item);
    bySymbol.set(item.symbol, list);
  }

  const groups = [...bySymbol.entries()].map(([symbol, holdings]) => {
    const aggregate = aggregatePositions(
      holdings.map((h) => ({ lots: h.lots, avgPrice: h.avgPrice, costFee: h.costFee })),
    );
    let value = 0;
    let hasMissingPrice = false;
    for (const holding of holdings) {
      if (holding.currentPrice === null) {
        hasMissingPrice = true;
        continue;
      }
      value += holding.lots * 100 * holding.currentPrice;
    }
    return { symbol, holdings, aggregate, value, hasMissingPrice };
  });

  return groups.sort((a, b) => b.value - a.value);
}
