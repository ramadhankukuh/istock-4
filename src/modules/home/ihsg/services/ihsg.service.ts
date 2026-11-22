import "server-only";

import { NextResponse } from "next/server";

import { rateLimit, rateLimitedResponse } from "@/lib/rate-limit";
import { redis } from "@/lib/redis/redis";
import { REDIS_KEYS } from "@/lib/redis/keys";
import { REDIS_TTL } from "@/lib/redis/ttl";
import { yahooFinance } from "@/lib/yahoo-finance";
import { formatTimeWIB, toWIB } from "@/lib/utils/wib";

/**
 * Filter raw chart quotes for a specific date (WIB) within IDX trading hours.
 * Returns sorted intraday points with "HH:mm" time and price.
 */
function filterIntraday(
  quotes: { date: Date; close: number | null }[],
  targetYear: number,
  targetMonth: number,
  targetDay: number,
) {
  interface IntradayPoint {
    time: string;
    price: number;
  }

  return quotes
    .filter(
      (q): q is typeof q & { close: number } =>
        q.close !== null && q.close !== undefined && Number.isFinite(q.close),
    )
    .map((q) => ({
      date: q.date,
      wib: toWIB(q.date),
      close: Number(q.close),
    }))
    .filter(
      (d) =>
        d.wib.year === targetYear &&
        d.wib.month === targetMonth &&
        d.wib.day === targetDay,
    )
    .filter((d) => d.wib.hours >= 9 && d.wib.hours < 16)
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .map(
      (d) =>
        ({
          time: formatTimeWIB(d.date),
          price: d.close,
        }) satisfies IntradayPoint,
    );
}

export async function getIhsg(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const force = searchParams.get("force");

    const { ok, retryAfter } = await rateLimit(req, {
      limit: 30,
      windowSec: 60,
      prefix: "rl:ihsg",
    });
    if (!ok) {
      return rateLimitedResponse(retryAfter);
    }

    const cached = await redis.get(REDIS_KEYS.ihsg);
    if (cached && force !== "1") {
      return NextResponse.json(cached);
    }

    const now = new Date();
    const { year, month, day } = toWIB(now);

    // ── 1. Previous close (last complete daily bar) ──────────────────────
    // yahoo-finance2 may throw "SOME null values" when today's bar has
    // partial nulls (close=null while open/high/low are populated).  We
    // gracefully fall back to quote.regularMarketPreviousClose in that case.
    let prevClose = 0;
    try {
      const prevDays = 7;
      const startDaily = new Date(now.getTime() - prevDays * 24 * 60 * 60 * 1000);
      const dailyHistory = await yahooFinance.historical("^JKSE", {
        period1: startDaily,
        period2: now,
        interval: "1d",
      });
      prevClose =
        dailyHistory.length > 1
          ? Number(dailyHistory[dailyHistory.length - 2].close)
          : dailyHistory.length > 0
            ? Number(dailyHistory[dailyHistory.length - 1].close)
            : 0;
    } catch {
      // Fallback: use previous close from quote
      const quoteSnapshot = await yahooFinance.quote("^JKSE");
      prevClose = Number(
        quoteSnapshot.regularMarketPreviousClose ??
          quoteSnapshot.regularMarketOpen ??
          0,
      );
    }

    // ── 2. Intraday 5-minute data ───────────────────────────────────────
    // Use a 30-day window so data from the last trading session is
    // still available even after long holiday periods (e.g. 7+ days).
    const startIntraday = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const chart = await yahooFinance.chart("^JKSE", {
      period1: startIntraday,
      period2: now,
      interval: "5m",
    });

    // ── 3. Get intraday for today; if empty, fallback to previous days ──
    let intraday = filterIntraday(chart.quotes, year, month, day);
    let fallbackLabel: string | null = null;

    if (intraday.length === 0) {
      // Walk back through available data to find the last trading
      // session — handles weekends and long holidays (up to ~30 days).
      for (let i = 1; i <= 30; i++) {
        const prev = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        const prevWIB = toWIB(prev);
        intraday = filterIntraday(
          chart.quotes,
          prevWIB.year,
          prevWIB.month,
          prevWIB.day,
        );
        if (intraday.length > 0) {
          fallbackLabel = `${String(prevWIB.year)}-${String(prevWIB.month + 1).padStart(2, "0")}-${String(prevWIB.day).padStart(2, "0")}`;
          break;
        }
      }
    }

    // ── 4. Quote data for price header ──────────────────────────────────
    const quote = await yahooFinance.quote("^JKSE");
    const lastPrice =
      intraday.length > 0 ? intraday[intraday.length - 1].price : prevClose;
    const change = lastPrice - prevClose;
    const changePercent = prevClose > 0 ? (change / prevClose) * 100 : 0;

    const payload = {
      prevClose,
      intraday,
      fallbackDate: fallbackLabel,
      quote: {
        price: Number(quote.regularMarketPrice ?? lastPrice),
        change: Number(change.toFixed(2)),
        changePercent: Number(changePercent.toFixed(2)),
        marketState: quote.marketState ?? "CLOSED",
        open: Number(quote.regularMarketOpen ?? prevClose),
        dayHigh: Number(quote.regularMarketDayHigh ?? lastPrice),
        dayLow: Number(quote.regularMarketDayLow ?? lastPrice),
        volume: Number(quote.regularMarketVolume ?? 0),
      },
    };

    await redis.set(REDIS_KEYS.ihsg, payload, { exSeconds: REDIS_TTL.ihsg });
    return NextResponse.json(payload);
  } catch (error) {
    console.error("Failed to fetch IHSG data:", error);
    return NextResponse.json(
      { error: "Failed to fetch IHSG data" },
      { status: 500 },
    );
  }
}
