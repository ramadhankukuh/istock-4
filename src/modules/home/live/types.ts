export type LiveMoverItem = {
  stockCode: string;
  stockName: string;
  changePct: number | null;
  value: number | null;
  volume: number | null;
};

export type MarketLivePayload =
  | { live: false; reason: "disabled" | "market-closed" | "tv-error" }
  | {
      live: true;
      source: "tradingview";
      fetchedAt: string; // ISO dari worker
      fetchedAtFormatted: string;
      movers: {
        gainers: LiveMoverItem[];
        losers: LiveMoverItem[];
        value: LiveMoverItem[];
        volume: LiveMoverItem[];
      };
      breadth: { total: number; advancing: number; declining: number; unchanged: number };
    };
