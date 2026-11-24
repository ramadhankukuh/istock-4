/** Saham IDX: 1 lot = 100 lembar. */
const SHARES_PER_LOT = 100;

type Holding = {
  lots: number;
  avgPrice: number;
};

type HoldingWithPrice = Holding & {
  /** null bila harga pasar tidak tersedia. */
  currentPrice: number | null;
};

/** Rata-rata harga gabungan setelah menambah lot pada simbol yang sama. */
export function mergeAverage(
  oldLots: number,
  oldAvgPrice: number,
  addedLots: number,
  addedAvgPrice: number,
): { lots: number; avgPrice: number } {
  const lots = oldLots + addedLots;
  const avgPrice =
    lots === 0
      ? 0
      : (oldLots * oldAvgPrice + addedLots * addedAvgPrice) / lots;
  return { lots, avgPrice };
}

/** Nilai pasar holding dalam rupiah; null bila harga saat ini tidak ada. */
export function holdingValue(
  lots: number,
  currentPrice: number | null,
): number | null {
  if (currentPrice === null) return null;
  return lots * SHARES_PER_LOT * currentPrice;
}

/** Modal beli holding dalam rupiah. */
export function holdingCost(lots: number, avgPrice: number): number {
  return lots * SHARES_PER_LOT * avgPrice;
}

/** P&L rupiah; null bila harga pasar tidak tersedia. */
export function pnl(cost: number, value: number | null): number | null {
  if (value === null) return null;
  return value - cost;
}

/** P&L persen; null bila harga pasar tidak tersedia / cost 0. */
export function pnlPercent(cost: number, value: number | null): number | null {
  if (value === null || cost === 0) return null;
  return ((value - cost) / cost) * 100;
}

type Summary = {
  totalValue: number;
  totalCost: number;
  totalPnl: number;
  totalPnlPercent: number;
  /** true bila ada holding tanpa harga pasar (ringkasan parsial). */
  hasMissingPrice: boolean;
};

/**
 * Ringkasan total portfolio. Holding tanpa harga pasar dikecualikan dari
 * nilai/P&L (bukan dihitung 0) dan ditandai `hasMissingPrice`.
 */
export function totalSummary(holdings: HoldingWithPrice[]): Summary {
  let totalValue = 0;
  let totalCost = 0;
  let hasMissingPrice = false;

  for (const holding of holdings) {
    const cost = holdingCost(holding.lots, holding.avgPrice);
    totalCost += cost;

    const value = holdingValue(holding.lots, holding.currentPrice);
    if (value === null) {
      hasMissingPrice = true;
      continue;
    }
    totalValue += value;
  }

  const totalPnl = totalValue - totalCost;
  const totalPnlPercent = totalCost > 0 ? (totalPnl / totalCost) * 100 : 0;

  return { totalValue, totalCost, totalPnl, totalPnlPercent, hasMissingPrice };
}
