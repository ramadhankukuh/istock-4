export type AssetTrend = "up" | "down" | "flat";

export type ExploreCategory = {
  key: string;
  label: string;
  items: Array<{
    symbol: string;
    logo?: string;
    name: string;
    market: string;
    priceHint: string;
    change: string;
    trend: AssetTrend;
    chart: number[];
    isMarketOpen?: boolean;
  }>;
};
