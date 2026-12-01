import type {
  BaselineSeriesPartialOptions,
  AutoscaleInfo,
} from "lightweight-charts";

/**
 * Opsi chart line: hijau di atas harga acuan, merah di bawahnya, dengan area
 * samar di antara garis harga dan garis acuan.
 */
export function buildBaselineOptions(
  basePrice: number | null,
): BaselineSeriesPartialOptions {
  return {
    baseValue: { type: "price", price: basePrice ?? 0 },
    topLineColor: "#22c55e",
    topFillColor1: "rgba(34, 197, 94, 0.28)",
    topFillColor2: "rgba(34, 197, 94, 0.02)",
    bottomLineColor: "#ef4444",
    bottomFillColor1: "rgba(239, 68, 68, 0.02)",
    bottomFillColor2: "rgba(239, 68, 68, 0.28)",
    lineWidth: 3,
    priceLineVisible: false,
    lastValueVisible: true,
    // Price line tidak ikut auto-scale: perluas rentang supaya garis acuan
    // tetap terlihat walau semua harga berada di satu sisi (gap up/down).
    autoscaleInfoProvider: (original: () => AutoscaleInfo | null) => {
      const info = original();
      if (!info?.priceRange || basePrice === null) return info;
      return {
        ...info,
        priceRange: {
          minValue: Math.min(info.priceRange.minValue, basePrice),
          maxValue: Math.max(info.priceRange.maxValue, basePrice),
        },
      };
    },
  };
}
