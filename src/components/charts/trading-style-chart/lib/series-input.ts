import type { CandlePoint, ChartRange, ChartStyle, IntradayPoint } from "@/types/chart";
import type { UTCTimestamp } from "lightweight-charts";
import { getVisibleCandles } from "./visible-candles";
import { toTimestamp } from "./time-format";

type SeriesPoint =
  | { time: UTCTimestamp; open: number; high: number; low: number; close: number }
  | { time: UTCTimestamp; value: number }
  | { time: string; open: number; high: number; low: number; close: number }
  | { time: string; value: number };

type HourlyPoint = {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
};

export type SeriesInput = {
  activeRange: ChartRange;
  activeStyle: ChartStyle;
  intradayPoints: IntradayPoint[];
  hourlyPoints: HourlyPoint[];
  useIntraday: boolean;
  useHourly: boolean;
  effectiveStyle: ChartStyle;
  seriesData: SeriesPoint[];
};

/**
 * Siapkan data berdasarkan range & style aktif. Blok persiapan data murni —
 * persis seperti yang sebelumnya inline di dalam useEffect.
 */
export function buildSeriesInput({
  candles,
  range,
  style,
  intraday,
  intradayDate,
  hourly,
}: {
  candles: CandlePoint[];
  range?: ChartRange;
  style?: ChartStyle;
  intraday?: IntradayPoint[];
  intradayDate?: string | null;
  hourly?: HourlyPoint[];
}): SeriesInput {
  const activeRange = range ?? "1Y";
  const activeStyle = style ?? "candle";
  const intradayPoints = activeRange === "1D" ? (intraday ?? []) : [];
  const hourlyPoints = activeRange === "1W" ? (hourly ?? []) : [];
  const useIntraday = intradayPoints.length > 0;
  const useHourly = hourlyPoints.length > 0;
  // Range 1D kini punya OHLC (candle 15 menit). Fallback ke line hanya kalau
  // titik intraday lama tanpa OHLC (mis. cache Redis sebelum deploy) supaya
  // chart tidak pernah gagal render.
  const intradayHasOHLC = intradayPoints.some(
    (p) =>
      p.open != null && p.high != null && p.low != null && p.close != null,
  );
  const effectiveStyle =
    activeRange === "1D" && !intradayHasOHLC ? "line" : activeStyle;

  // Fallback 1D tanpa intraday (mis. fetch gagal): tampilkan ~30 candle
  // harian terakhir supaya chart tidak kosong.
  const dailyForChart =
    activeRange === "1D" && !useIntraday
      ? candles.filter(
          (c) =>
            new Date(c.time) >= new Date(Date.now() - 30 * 86_400_000),
        )
      : getVisibleCandles(candles, activeRange);

  const seriesData = useHourly
    ? hourlyPoints.map((p) => {
        const time = toTimestamp(p.time) as UTCTimestamp;
        return effectiveStyle === "candle"
          ? {
              time,
              open: p.open,
              high: p.high,
              low: p.low,
              close: p.close,
            }
          : { time, value: p.close };
      })
    : useIntraday
      ? intradayPoints.map((p) => {
          // WIB wall-clock dikonversi ke timestamp UTC supaya label "HH:mm"
          // selalu tampil benar (lihat localization.timeFormatter di bawah).
          const time = toTimestamp(
            p.time,
            intradayDate ?? undefined,
          ) as UTCTimestamp;
          // Hanya bentuk OHLC saat gaya candle — kalau line, tetap kirim
          // `value` (AreaSeries menolak data berbentuk candle tanpa `value`).
          if (
            effectiveStyle === "candle" &&
            p.open != null &&
            p.high != null &&
            p.low != null &&
            p.close != null
          ) {
            return {
              time,
              open: p.open,
              high: p.high,
              low: p.low,
              close: p.close,
            };
          }
          return { time, value: p.close ?? p.price };
        })
      : effectiveStyle === "candle"
        ? dailyForChart.map((item) => ({
            time: item.time,
            open: item.open,
            high: item.high,
            low: item.low,
            close: item.close,
          }))
        : dailyForChart.map((item) => ({
            time: item.time,
            value: item.close,
          }));

  return {
    activeRange,
    activeStyle,
    intradayPoints,
    hourlyPoints,
    useIntraday,
    useHourly,
    effectiveStyle,
    seriesData,
  };
}
