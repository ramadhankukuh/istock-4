export const REDIS_TTL = {
  ihsg: 30,
  news: 300,
  macro: 900,
  chartIntraday: 60,
  chartHourly: 60,
  stockSearch: 300,
  stockInfo: 60,
  swingScreener: 3 * 24 * 60 * 60,
  idxLatestTradingSummary: 2 * 24 * 60 * 60,
  marketLive: 30,
} as const;
