import type { CandlePoint } from "@/types/chart";
import type { ChartRange } from "@/types/chart";

/**
 * Filter candle harian berdasarkan rentang aktif. `1D` return [] — range 1D
 * pakai data intraday (15 menit), bukan candle harian.
 */
export function getVisibleCandles(
  candles: CandlePoint[],
  range: ChartRange,
): CandlePoint[] {
  if (range === "1D") return [];
  const days: Partial<Record<ChartRange, number | null>> = {
    "1W": 7,
    "1M": 30,
    "3M": 90,
    YTD: null,
    "1Y": 365,
    "3Y": 365 * 3,
    "5Y": 365 * 5,
  };
  const rangeDays = days[range];
  const cutoff =
    range === "YTD"
      ? new Date(new Date().getFullYear(), 0, 1)
      : new Date(Date.now() - (rangeDays ?? 365) * 86_400_000);
  return candles.filter((c) => new Date(c.time) >= cutoff);
}
