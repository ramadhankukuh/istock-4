import {
  ColorType,
} from "lightweight-charts";
import type { DeepPartial, TimeChartOptions } from "lightweight-charts";

/** Opsi createChart — nilai persis seperti sebelum ekstraksi (height 400). */
export function buildChartOptions(dark: boolean, width: number): DeepPartial<TimeChartOptions> {
  const backgroundColor = dark ? "#121212" : "#ffffff";

  return {
    layout: {
      attributionLogo: false,
      background: {
        type: ColorType.Solid,
        color: backgroundColor,
      },
      textColor: dark ? "#94A3B8" : "#475569",
      fontFamily: "Inter, sans-serif",
      fontSize: 12,
    },

    width,
    height: 400,

    rightPriceScale: {
      borderVisible: false,
      scaleMargins: {
        top: 0.1,
        bottom: 0.1,
      },
    },

    timeScale: {
      borderVisible: false,
      timeVisible: true,
      secondsVisible: false,
      // rightOffset 0 → setelah fitContent(), candle memenuhi seluruh lebar
      // chart sampai tepi kanan (tidak ada gap kosong untuk range pendek).
      rightOffset: 0,
      barSpacing: 8,
      fixLeftEdge: true,
      lockVisibleTimeRangeOnResize: true,
    },

    grid: {
      vertLines: {
        color: dark ? "rgba(148,163,184,0.15)" : "rgba(148,163,184,0.2)",
        style: 1,
      },
      horzLines: {
        color: dark ? "rgba(148,163,184,0.15)" : "rgba(148,163,184,0.2)",
        style: 1,
      },
    },

    crosshair: {
      mode: 1,
      vertLine: {
        visible: true,
        width: 1,
        color: dark ? "rgba(148,163,184,0.55)" : "rgba(71,85,105,0.55)",
        style: 2,
        labelVisible: false,
      },
      horzLine: {
        visible: true,
        width: 1,
        color: dark ? "rgba(148,163,184,0.55)" : "rgba(71,85,105,0.55)",
        style: 2,
        labelVisible: false,
      },
    },
  };
}

/** Opsi interaksi scroll/scale — di-apply tepat setelah createChart. */
export const INTERACTION_OPTIONS = {
  handleScroll: {
    mouseWheel: true,
    pressedMouseMove: true,
    horzTouchDrag: true,
    vertTouchDrag: false,
  },
  handleScale: {
    axisPressedMouseMove: true,
    mouseWheel: true,
    pinch: true,
  },
};
