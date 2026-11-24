export type PortfolioHolding = {
  id: string;
  symbol: string;
  lots: number;
  avgPrice: number;
  /** null bila harga pasar terakhir tidak tersedia di cache stockSummary. */
  currentPrice: number | null;
};

export type PortfolioResponse = {
  items: PortfolioHolding[];
};

export type AddHoldingPayload = {
  symbol: string;
  lots: number;
  avgPrice: number;
};

export type UpdateHoldingPayload = {
  id: string;
  lots: number;
  avgPrice: number;
};
