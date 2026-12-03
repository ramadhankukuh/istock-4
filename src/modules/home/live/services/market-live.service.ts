import "server-only";

import { NextResponse } from "next/server";
import { z } from "zod";

import {
  MARKET_LIVE_FETCH_TIMEOUT_MS,
  MARKET_LIVE_MIN_STOCKS,
  MARKET_LIVE_MOVER_LIMIT,
  MARKET_LIVE_WORKER_URL,
} from "../constants";
import { rateLimit, rateLimitedResponse } from "@/lib/rate-limit";
import { redis } from "@/lib/redis/redis";
import { REDIS_KEYS } from "@/lib/redis/keys";
import { REDIS_TTL } from "@/lib/redis/ttl";
import { isIdxSessionOpen } from "../lib/is-idx-session-open";
import { buildLivePayload } from "../lib/map-worker-payload";
import type { MarketLivePayload } from "../types";

const moverRowSchema = z.object({
  code: z.string(),
  name: z.string(),
  change_pct: z.number().nullable(),
  value: z.number().nullable(),
  volume: z.number().nullable(),
});

const dashboardSchema = z.object({
  ok: z.literal(true),
  fetched_at: z.string(),
  gainers: z.array(moverRowSchema),
  losers: z.array(moverRowSchema),
  value: z.array(moverRowSchema),
  volume: z.array(moverRowSchema),
});

const summarySchema = z.object({
  ok: z.literal(true),
  fetched_at: z.string(),
  data: z.object({
    stocks: z.number(),
    up: z.number(),
    down: z.number(),
  }),
});

// Selalu HTTP 200 untuk live:false — FE fallback ke Redis tanpa error UI.
const notLive = (reason: "disabled" | "market-closed" | "tv-error") =>
  NextResponse.json({ live: false, reason } satisfies MarketLivePayload);

async function fetchWorkerJson(path: string): Promise<unknown> {
  const base = MARKET_LIVE_WORKER_URL.replace(/\/+$/, "");
  const response = await fetch(`${base}${path}`, {
    signal: AbortSignal.timeout(MARKET_LIVE_FETCH_TIMEOUT_MS),
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`worker ${path} status ${response.status}`);
  }
  return response.json();
}

/**
 * Data realtime saat sesi IDX buka: Top Movers + breadth dari worker
 * TradingView. Hasil sukses di-cache singkat di Redis agar banyak user
 * tidak menembak worker berulang. Tidak pernah menulis ke `stockSummary`.
 */
export async function getMarketLive(req: Request) {
  const { ok, retryAfter } = await rateLimit(req, {
    limit: 30,
    windowSec: 60,
    prefix: "rl:market-live",
  });
  if (!ok) {
    return rateLimitedResponse(retryAfter);
  }

  if (!MARKET_LIVE_WORKER_URL) {
    return notLive("disabled");
  }

  if (!isIdxSessionOpen(new Date())) {
    return notLive("market-closed");
  }

  const cached = await redis.get<MarketLivePayload>(REDIS_KEYS.marketLive);
  if (cached) {
    return NextResponse.json(cached);
  }

  try {
    const [rawDashboard, rawSummary] = await Promise.all([
      fetchWorkerJson(`/dashboard?limit=${MARKET_LIVE_MOVER_LIMIT}`),
      fetchWorkerJson("/summary"),
    ]);
    const dashboard = dashboardSchema.parse(rawDashboard);
    const summary = summarySchema.parse(rawSummary);

    const { stocks, up, down } = summary.data;
    if (stocks < MARKET_LIVE_MIN_STOCKS || up + down <= 0) {
      // Belum ada transaksi / data tidak wajar → anggap belum valid.
      return notLive("tv-error");
    }

    const payload = buildLivePayload(dashboard, summary);

    await redis.set(REDIS_KEYS.marketLive, payload, {
      exSeconds: REDIS_TTL.marketLive,
    });

    return NextResponse.json(payload);
  } catch (error) {
    console.error("market-live: TradingView worker gagal:", error);
    return notLive("tv-error");
  }
}
