import { LineStyle } from "lightweight-charts";
import type { IPriceLine, ISeriesApi } from "lightweight-charts";
import type { ChartRange, TradeSetupOverlay } from "@/types/chart";

/**
 * Garis harga BOW/TP1/TP2/SL via native createPriceLine (garis solid
 * membentang penuh + label harga otomatis di axis kanan, tanpa teks title),
 * lalu garis acuan putus-putus: harga acuan chart line (semua range), atau
 * previous close untuk candle range 1D.
 * Urutan push persis: BOW → TP1 → TP2 (bila ada) → SL → garis acuan.
 */
export function addPriceLines({
  series,
  tradeSetup,
  isCandle,
  dark,
  activeRange,
  previousClose,
  basePrice,
}: {
  series: ISeriesApi<"Candlestick" | "Baseline">;
  tradeSetup?: TradeSetupOverlay | null;
  isCandle: boolean;
  dark: boolean;
  activeRange: ChartRange;
  previousClose?: number | null;
  basePrice?: number | null;
}): IPriceLine[] {
  const priceLines: IPriceLine[] = [];

  if (tradeSetup && isCandle) {
    const { buyOnWeakness, tp1, tp2, sl } = tradeSetup;

    priceLines.push(
      series.createPriceLine({
        price: buyOnWeakness,
        color: dark ? "#e5e7eb" : "#111827",
        lineWidth: 1,
        lineStyle: LineStyle.Solid,
        axisLabelVisible: true,
      }),
    );
    priceLines.push(
      series.createPriceLine({
        price: tp1,
        color: "#14b8a6",
        lineWidth: 1,
        lineStyle: tp2 != null ? LineStyle.Dashed : LineStyle.Solid,
        axisLabelVisible: true,
      }),
    );
    if (tp2 != null) {
      priceLines.push(
        series.createPriceLine({
          price: tp2,
          color: "#0d9488",
          lineWidth: 1,
          lineStyle: LineStyle.Solid,
          axisLabelVisible: true,
        }),
      );
    }
    priceLines.push(
      series.createPriceLine({
        price: sl,
        color: "#ef4444",
        lineWidth: 1,
        lineStyle: LineStyle.Solid,
        axisLabelVisible: true,
      }),
    );
  }

  // ── Garis acuan putus-putus ──
  const referencePrice =
    basePrice ?? (activeRange === "1D" ? previousClose : null);
  if (referencePrice != null) {
    priceLines.push(
      series.createPriceLine({
        price: referencePrice,
        color: "#94a3b8",
        lineWidth: 1,
        lineStyle: LineStyle.Dashed,
        axisLabelVisible: true,
      }),
    );
  }

  return priceLines;
}
