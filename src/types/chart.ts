export type CandlePoint = {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

export type ChartRange =
  | "1D"
  | "1W"
  | "1M"
  | "3M"
  | "YTD"
  | "1Y"
  | "3Y"
  | "5Y";
export type ChartStyle = "line" | "candle";
export type IntradayPoint = {
  time: string;
  price: number;
  open?: number;
  high?: number;
  low?: number;
  close?: number;
};
export type HourlyPoint = {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
};
export type TradeSetupOverlay = {
  buyOnWeakness: number;
  tp1: number;
  tp2: number | null;
  sl: number;
};
