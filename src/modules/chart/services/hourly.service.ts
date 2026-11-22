import "server-only";

import { NextRequest, NextResponse } from "next/server";
import { yahooFinance } from "@/lib/yahoo-finance";
import { redis } from "@/lib/redis/redis";
import { REDIS_KEYS } from "@/lib/redis/keys";
import { REDIS_TTL } from "@/lib/redis/ttl";
import { normalizeIdxSymbol, stripJk } from "@/lib/utils/symbol";
import { isIdxSessionTime, toWIB } from "@/lib/utils/wib";

const WINDOW_DAYS = 7; // 1W → candle 1 jam selama 7 hari kalender terakhir

/**
 * Filter quotes 1 jam untuk jam trading IDX (09:00–16:00 WIB) dan buang bar
 * dengan OHLC null. Return candle terurut ascending.
 */
function filterHourly(
  quotes: {
    date: Date;
    open: number | null;
    high: number | null;
    low: number | null;
    close: number | null;
  }[],
) {
  return quotes
    .filter(
      (q): q is typeof q & Record<"open" | "high" | "low" | "close", number> =>
        q.open !== null &&
        q.open !== undefined &&
        q.high !== null &&
        q.high !== undefined &&
        q.low !== null &&
        q.low !== undefined &&
        q.close !== null &&
        q.close !== undefined,
    )
    .map((q) => ({ date: q.date, wib: toWIB(q.date), q }))
    // 09:00 s.d. 15:59 + bar 16:00 (closing auction) — IDX tutup resmi 16:00 WIB.
    .filter(
      (d) =>
        isIdxSessionTime(d.wib, { includeClosingAuction: true }),
    )
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .map(({ wib, q }) => ({
      time: `${wib.year}-${String(wib.month + 1).padStart(2, "0")}-${String(
        wib.day,
      ).padStart(2, "0")} ${String(wib.hours).padStart(2, "0")}:${String(
        wib.minutes,
      ).padStart(2, "0")}`,
      open: Number(q.open),
      high: Number(q.high),
      low: Number(q.low),
      close: Number(q.close),
    }));
}

export async function getHourlyChart(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const rawSymbol = searchParams.get("symbol") ?? "";
    const symbol = normalizeIdxSymbol(rawSymbol);

    if (!symbol) {
      return NextResponse.json(
        { error: "Symbol is required" },
        { status: 400 },
      );
    }

    const shortCode = stripJk(symbol);
    const cacheKey = REDIS_KEYS.chartHourly(shortCode);

    const cached = await redis.get(cacheKey);
    if (cached) {
      return NextResponse.json(cached);
    }

    const now = new Date();
    const start = new Date(
      now.getTime() - WINDOW_DAYS * 24 * 60 * 60 * 1000,
    );
    const chart = await yahooFinance.chart(
      symbol,
      {
        period1: start,
        period2: now,
        interval: "1h",
      },
      { validateResult: false } as any,
    );

    const points = filterHourly(chart.quotes);
    const payload = { symbol: shortCode, points };

    // Cache pendek supaya toggle range bolak-balik tidak spam Yahoo Finance.
    await redis.set(cacheKey, payload, { exSeconds: REDIS_TTL.chartHourly });

    return NextResponse.json(payload);
  } catch (error: unknown) {
    console.error("Failed to fetch hourly chart:", error);
    const message =
      error instanceof Error ? error.message : "Failed to fetch hourly chart";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
