"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CandlestickSeries,
  LineSeries,
  createChart,
} from "lightweight-charts";
import type {
  ISeriesApi,
  UTCTimestamp,
} from "lightweight-charts";
import type {
  CandlePoint,
  ChartRange,
  ChartStyle,
  IntradayPoint,
  TradeSetupOverlay,
} from "@/types/chart";
import { ChartTooltip } from "./chart-tooltip";
import { CrosshairLine } from "./components/crosshair-line";
import { TradeZoneOverlay } from "./components/trade-zone-overlay";
import { buildChartOptions, INTERACTION_OPTIONS } from "./lib/chart-options";
import { formatHoverDate, formatUTCClock, formatUTCStamp } from "./lib/time-format";
import { computeTooltipPosition } from "./lib/tooltip-position";
import { buildSeriesInput } from "./lib/series-input";
import { addPriceLines } from "./lib/price-lines";

type Props = {
  candles: CandlePoint[];
  dark: boolean;
  range?: ChartRange;
  style?: ChartStyle;
  /** Titik intraday 15 menit (OHLC opsional) — dipakai kalau range === "1D". */
  intraday?: IntradayPoint[];
  /** Tanggal sesi intraday ("YYYY-MM-DD") — wajib saat intraday terisi. */
  intradayDate?: string | null;
  /** Candle 1 jam (OHLC) 7 hari — dipakai kalau range === "1W". */
  hourly?: {
    time: string;
    open: number;
    high: number;
    low: number;
    close: number;
  }[];
  previousClose?: number | null;
  tradeSetup?: TradeSetupOverlay | null;
};

export default function TradingStyleChart({
  candles,
  dark,
  range,
  style,
  intraday,
  intradayDate,
  hourly,
  previousClose,
  tradeSetup,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const [containerHeight, setContainerHeight] = useState(400);
  const [zone, setZone] = useState<{
    top: number;
    height: number;
    stop: number;
  } | null>(null);
  const [hoverData, setHoverData] = useState<{
    date: string;
    open?: number;
    high?: number;
    low?: number;
    close?: number;
    value?: number;
  } | null>(null);
  const [hoverPosition, setHoverPosition] = useState<{
    x: number;
    y: number;
  } | null>(null);

  const tooltipPosition = useMemo(
    () => computeTooltipPosition(hoverPosition, containerWidth, containerHeight),
    [hoverPosition, containerWidth, containerHeight],
  );

  useEffect(() => {
    if (!containerRef.current || !candles?.length) return;

    const chart = createChart(
      containerRef.current,
      buildChartOptions(dark, containerRef.current.clientWidth),
    );

    chart.applyOptions(INTERACTION_OPTIONS);

    // ── Siapkan data berdasarkan range & style aktif ──
    const { activeRange, intradayPoints, useIntraday, useHourly, effectiveStyle, seriesData } =
      buildSeriesInput({ candles, range, style, intraday, intradayDate, hourly });

    let mainSeries: ISeriesApi<"Candlestick" | "Line">;
    let isCandle = false;

    if (effectiveStyle === "line") {
      // 1D: warna garis mengikuti arah hari — merah bila harga terakhir di
      // bawah penutupan hari sebelumnya, hijau bila di atas. Untuk range lain
      // (line atas candle harian) tetap hijau.
      const lastIntradayPoint = intradayPoints[intradayPoints.length - 1];
      const lastPrice =
        lastIntradayPoint != null
          ? (lastIntradayPoint.close ?? lastIntradayPoint.price ?? null)
          : (() => {
              const lastPoint = seriesData[seriesData.length - 1];
              return lastPoint && "value" in lastPoint ? lastPoint.value : null;
            })();
      const firstPoint = seriesData[0];
      const firstPrice =
        activeRange === "1D" && previousClose != null
          ? previousClose
          : firstPoint && "value" in firstPoint
            ? firstPoint.value
            : null;
      const dayIsDown =
        firstPrice != null && lastPrice != null && lastPrice < firstPrice;

      const green = "#22c55e";
      const red = "#ef4444";
      mainSeries = chart.addSeries(LineSeries, {
        color: dayIsDown ? red : green,
        lineWidth: 3,
        priceLineVisible: false,
        lastValueVisible: true,
      });
    } else {
      isCandle = true;
      mainSeries = chart.addSeries(CandlestickSeries, {
        upColor: "#22c55e",
        downColor: "#ef4444",
        wickUpColor: "#22c55e",
        wickDownColor: "#ef4444",
        borderUpColor: "#22c55e",
        borderDownColor: "#ef4444",
      });
    }

    mainSeries.setData(seriesData as any);

    // Intraday (1D) & hourly (1W): label sumbu waktu diformat dari timestamp
    // UTC (independen dari timezone browser). 1D → "HH:mm", 1W → "DD MMM HH:mm".
    if (useIntraday || useHourly) {
      chart.applyOptions({
        localization: {
          timeFormatter: (time: UTCTimestamp) =>
            useHourly
              ? formatUTCStamp(Number(time))
              : formatUTCClock(Number(time)),
        },
        timeScale: {
          tickMarkFormatter: (time: UTCTimestamp) =>
            useHourly
              ? formatUTCStamp(Number(time))
              : formatUTCClock(Number(time)),
        },
      });
    }

    const priceLines = addPriceLines({ series: mainSeries, tradeSetup, isCandle, dark, activeRange, previousClose });

    // ── Blok zona teal(atas)/pink(bawah) dari SL sampai TP, terbagi persis di
    //    garis entry (BOW). Koordinat piksel TIDAK dibaca langsung setelah
    //    setData() — price scale auto-range baru settle di render pass
    //    berikutnya (async), jadi `computeZone` dipanggil via rAF setelah
    //    fitContent() dan dihitung ulang tiap resize / pan / zoom. ──
    const computeZone = () => {
      if (!tradeSetup || !isCandle) {
        setZone(null);
        return;
      }

      const yTpTop = mainSeries.priceToCoordinate(
        tradeSetup.tp2 ?? tradeSetup.tp1,
      );
      const yBow = mainSeries.priceToCoordinate(
        tradeSetup.buyOnWeakness,
      );
      const ySl = mainSeries.priceToCoordinate(tradeSetup.sl);

      if (yTpTop != null && yBow != null && ySl != null) {
        setZone({
          top: Math.min(yTpTop, ySl),
          height: Math.abs(ySl - yTpTop),
          stop: (yBow - yTpTop) / (ySl - yTpTop),
        });
      } else {
        setZone(null);
      }
    };

    const updateHoverFromParam = (param: any, clearWhenInvalid = true) => {
      if (
        !param?.time ||
        !param?.point ||
        param.point.x < 0 ||
        param.point.y < 0
      ) {
        if (clearWhenInvalid) {
          setHoverData(null);
          setHoverPosition(null);
        }
        return;
      }

      const point = param.seriesData?.get(mainSeries) as
        | { value?: number }
        | { open?: number; high?: number; low?: number; close?: number }
        | undefined;

      if (!point) {
        if (clearWhenInvalid) {
          setHoverData(null);
          setHoverPosition(null);
        }
        return;
      }

      if (typeof (point as { value?: number }).value === "number") {
        const value = (point as { value: number }).value;
        setHoverData({
          date: useHourly
            ? formatUTCStamp(param.time as number)
            : useIntraday
              ? formatUTCClock(param.time as number)
              : formatHoverDate(param.time),
          value,
        });
      } else {
        const candle = point as {
          open: number;
          high: number;
          low: number;
          close: number;
        };
        if (typeof candle.open !== "number") {
          if (clearWhenInvalid) {
            setHoverData(null);
            setHoverPosition(null);
          }
          return;
        }
        setHoverData({
          date: useHourly
            ? formatUTCStamp(param.time as number)
            : formatHoverDate(param.time),
          open: candle.open,
          high: candle.high,
          low: candle.low,
          close: candle.close,
        });
      }

      const snappedX = chart.timeScale().timeToCoordinate(param.time);

      setHoverPosition({
        x: snappedX ?? param.point.x,
        y: param.point.y,
      });
    };

    const handleCrosshairMove = (param: any) => {
      updateHoverFromParam(param, true);
    };

    const handleChartClick = (param: any) => {
      updateHoverFromParam(param, false);
    };

    chart.subscribeCrosshairMove(handleCrosshairMove);
    chart.subscribeClick(handleChartClick);

    chart.timeScale().fitContent();

    // Double rAF: rAF pertama nunggu browser paint, rAF kedua mastiin
    // lightweight-charts udah selesai recompute auto-scale price range —
    // baru baca koordinat piksel zone (fix box nongol di luar range candle).
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        computeZone();
      });
    });

    setContainerWidth(containerRef.current.clientWidth);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      chart.applyOptions({ width: entry.contentRect.width });
      setContainerWidth(entry.contentRect.width);
      setContainerHeight(entry.contentRect.height);
      requestAnimationFrame(() => computeZone());
    });

    resizeObserver.observe(containerRef.current);

    // Recompute zone saat user pan/zoom biar blok tetap nempel di garis
    // BOW/TP/SL (posisi vertikal bisa berubah saat price scale berubah).
    const handleVisibleRangeChange = () => {
      requestAnimationFrame(() => computeZone());
    };
    chart.timeScale().subscribeVisibleLogicalRangeChange(
      handleVisibleRangeChange,
    );

    return () => {
      chart.timeScale().unsubscribeVisibleLogicalRangeChange(
        handleVisibleRangeChange,
      );
      priceLines.forEach((line) => mainSeries.removePriceLine(line));
      chart.unsubscribeCrosshairMove(handleCrosshairMove);
      chart.unsubscribeClick(handleChartClick);
      resizeObserver.disconnect();
      chart.remove();
    };
  }, [
    candles,
    dark,
    range,
    style,
    intraday,
    intradayDate,
    hourly,
    previousClose,
    tradeSetup,
  ]);

  return (
    <div
      className="relative h-100 w-full overflow-hidden rounded-xl"
      style={{ backgroundColor: dark ? "#121212" : "#ffffff" }}
    >
      {hoverPosition && <CrosshairLine x={hoverPosition.x} dark={dark} />}

      {hoverData && tooltipPosition && (
        <ChartTooltip data={hoverData} position={tooltipPosition} dark={dark} />
      )}
      {zone && containerWidth > 0 && (
        <TradeZoneOverlay zone={zone} containerWidth={containerWidth} />
      )}

      <div
        className="h-100 w-full overflow-hidden rounded-xl"
        style={{ backgroundColor: dark ? "#121212" : "#ffffff" }}
        ref={containerRef}
      />
    </div>
  );
}
