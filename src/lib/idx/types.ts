/** Candle harian IDX yang dinormalisasi untuk penyimpanan Turso. */
export type IdxCandle = {
  ticker: string;
  date: string;
  open: number | null;
  high: number | null;
  low: number | null;
  close: number | null;
  volume: number | null;
  value: number | null;
  foreignNet: number | null;
};
