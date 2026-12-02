export type PortfolioBroker = {
  id: string;
  name: string;
  buyFeePercent: number;
  sellFeePercent: number;
  /** Jumlah lot aktif di broker ini (dihitung server). */
  activeLots: number;
};

export type PortfolioHolding = {
  id: string;
  symbol: string;
  brokerId: string;
  brokerName: string;
  lots: number;
  avgPrice: number;
  /** Akumulasi fee beli posisi (rupiah). */
  costFee: number;
  /** null bila harga pasar terakhir tidak tersedia di cache stockSummary. */
  currentPrice: number | null;
};

export type PortfolioTransaction = {
  id: string;
  symbol: string;
  /** Snapshot nama broker saat transaksi (broker boleh sudah dihapus). */
  brokerName: string;
  side: "BUY" | "SELL";
  lots: number;
  price: number;
  feeAmount: number;
  /** Hanya SELL: harga rata-rata saat dijual. */
  realizedPnl: number | null;
  createdAt: string;
};

export type PortfolioResponse = {
  items: PortfolioHolding[];
  brokers: PortfolioBroker[];
  /** Total realized P/L bersih fee (jumlah realizedPnl transaksi SELL). */
  realizedTotal: number;
};

export type BuyHoldingPayload = {
  symbol: string;
  lots: number;
  avgPrice: number;
  brokerId?: string;
  newBrokerName?: string;
  /** Kosong/undefined → pakai fee default broker. */
  feePercent?: number;
};

export type SellHoldingPayload = {
  symbol: string;
  brokerId: string;
  lots: number;
  price: number;
  feePercent?: number;
};

export type SellHoldingResult = {
  realizedPnl: number;
  remainingLots: number;
  closed: boolean;
};

export type UpdateHoldingPayload = {
  id: string;
  lots: number;
  avgPrice: number;
  brokerId: string;
};

export type BrokerPayload = {
  name: string;
  buyFeePercent: number;
  sellFeePercent: number;
};
