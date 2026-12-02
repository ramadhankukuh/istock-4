/** Saham IDX: 1 lot = 100 lembar. */
const SHARES_PER_LOT = 100;

/** Batas broker per user (dicek juga di service sebelum insert). */
export const MAX_BROKERS = 20;

type Holding = {
  lots: number;
  avgPrice: number;
};

/** Posisi lengkap: lot + harga rata-rata + akumulasi fee beli (rupiah). */
export type Position = Holding & { costFee: number };

/** Harga beli/jual yang masuk kalkulasi applyBuy/applySell. */
export type TradeInput = { lots: number; price: number; feeAmount: number };

type HoldingWithPrice = Holding & {
  /** null bila harga pasar tidak tersedia. */
  currentPrice: number | null;
  /** Fee beli terakumulasi; tanpa fee → 0 (identik perilaku lama). */
  costFee?: number;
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

/**
 * Nominal fee (rupiah, dibulatkan) dari nilai transaksi & persen fee.
 * feePercent 0 / tidak valid → 0.
 */
export function feeFromPercent(
  tradeValue: number,
  feePercent: number,
): number {
  if (!Number.isFinite(feePercent) || feePercent <= 0) return 0;
  return Math.round((tradeValue * feePercent) / 100);
}

/**
 * Beli pada posisi yang sama: lot digabung, rata-rata dihitung ulang,
 * fee beli terakumulasi (TIDAK masuk harga rata-rata).
 */
export function applyBuy(
  position: Position,
  buy: TradeInput,
): Position {
  const merged = mergeAverage(position.lots, position.avgPrice, buy.lots, buy.price);
  return {
    lots: merged.lots,
    avgPrice: merged.avgPrice,
    costFee: position.costFee + buy.feeAmount,
  };
}

export type SellResult = {
  remainingLots: number;
  avgPrice: number;
  remainingCostFee: number;
  allocatedBuyFee: number;
  realizedGross: number;
  realizedNet: number;
  closed: boolean;
};

/**
 * Jual (average cost): lot berkurang, harga rata-rata TIDAK berubah.
 * realizedNet = realizedGross − fee jual − porsi fee beli.
 * Melempar error bila lot jual melebihi sisa posisi.
 */
export function applySell(position: Position, sell: TradeInput): SellResult {
  if (sell.lots > position.lots) {
    throw new Error(`Lot melebihi sisa posisi (${position.lots} lot).`);
  }
  const allocatedBuyFee = (position.costFee * sell.lots) / position.lots;
  const realizedGross = (sell.price - position.avgPrice) * sell.lots * 100;
  const realizedNet = realizedGross - sell.feeAmount - allocatedBuyFee;
  const remainingLots = position.lots - sell.lots;
  return {
    remainingLots,
    avgPrice: position.avgPrice,
    remainingCostFee: position.costFee - allocatedBuyFee,
    allocatedBuyFee,
    realizedGross,
    realizedNet,
    closed: remainingLots === 0,
  };
}

/**
 * Gabungan beberapa posisi (lintas broker): lot dijumlah, rata-rata
 * tertimbang, fee dijumlah. Semua lot 0 → avg 0.
 */
export function aggregatePositions(positions: Position[]): Position {
  const lots = positions.reduce((sum, p) => sum + p.lots, 0);
  const costFee = positions.reduce((sum, p) => sum + p.costFee, 0);
  const avgPrice =
    lots === 0
      ? 0
      : positions.reduce((sum, p) => sum + p.lots * p.avgPrice, 0) / lots;
  return { lots, avgPrice, costFee };
}

/** Gabung dua posisi saat Edit memindahkan holding ke broker lain. */
export function mergeOnBrokerChange(a: Position, b: Position): Position {
  return aggregatePositions([a, b]);
}

/** Skala fee beli saat Edit mengubah jumlah lot. */
export function scaleCostFee(
  costFee: number,
  oldLots: number,
  newLots: number,
): number {
  if (oldLots <= 0) return 0;
  return (costFee * newLots) / oldLots;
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

/**
 * P&L bersih fee beli: nilai pasar − modal − costFee. Fee jual yang belum
 * terjadi tidak dipotong. null bila harga pasar tidak tersedia.
 */
export function pnlNet(
  cost: number,
  costFee: number,
  value: number | null,
): number | null {
  if (value === null) return null;
  return value - cost - costFee;
}

/**
 * P&L persen dari P&L bersih fee; penyebut = modal saja (tanpa costFee).
 * null bila harga pasar tidak tersedia / cost 0.
 */
export function pnlNetPercent(
  cost: number,
  costFee: number,
  value: number | null,
): number | null {
  if (value === null) return null;
  return pnlPercent(cost, value - costFee);
}

export type Summary = {
  totalValue: number;
  totalCost: number;
  totalCostFee: number;
  totalPnl: number;
  totalPnlPercent: number;
  /** true bila ada holding tanpa harga pasar (ringkasan parsial). */
  hasMissingPrice: boolean;
};

/**
 * Ringkasan total portfolio (P&L bersih fee beli). Holding tanpa harga pasar
 * dikecualikan dari nilai/P&L (bukan dihitung 0) dan ditandai `hasMissingPrice`.
 */
export function totalSummary(holdings: HoldingWithPrice[]): Summary {
  let totalValue = 0;
  let totalCost = 0;
  let totalCostFee = 0;
  let hasMissingPrice = false;

  for (const holding of holdings) {
    const cost = holdingCost(holding.lots, holding.avgPrice);
    totalCost += cost;
    totalCostFee += holding.costFee ?? 0;

    const value = holdingValue(holding.lots, holding.currentPrice);
    if (value === null) {
      hasMissingPrice = true;
      continue;
    }
    totalValue += value;
  }

  const totalPnl = totalValue - totalCost - totalCostFee;
  const totalPnlPercent = totalCost > 0 ? (totalPnl / totalCost) * 100 : 0;

  return { totalValue, totalCost, totalCostFee, totalPnl, totalPnlPercent, hasMissingPrice };
}
