import "server-only";

import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { authDb } from "@/lib/db/auth-db";
import { portfolioBroker, portfolioHolding } from "@/lib/db/schema";
import { redis } from "@/lib/redis/redis";
import { REDIS_KEYS } from "@/lib/redis/keys";
import {
  rateLimitedResponse,
  rateLimit,
} from "@/lib/rate-limit";
import { symbolQuerySchema } from "@/modules/portfolio/lib/portfolio-schemas";

/** Budget rate limit bersama untuk semua endpoint tulis portfolio. */
export const WRITE_RATE_LIMIT = { limit: 30, windowSec: 60, prefix: "rl:portfolio" };

export function parseJsonBody(body: unknown): Record<string, unknown> | null {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  return body as Record<string, unknown>;
}

export function validationErrorResponse(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

export function notFoundResponse(message: string) {
  return NextResponse.json({ error: message }, { status: 404 });
}

export function conflictResponse(message: string) {
  return NextResponse.json({ error: message }, { status: 409 });
}

export async function enforceWriteRateLimit(req: Request): Promise<NextResponse | null> {
  const limit = await rateLimit(req, WRITE_RATE_LIMIT);
  if (!limit.ok) return rateLimitedResponse(limit.retryAfter);
  return null;
}

type StockSummaryPayload = {
  items?: Array<{ stockCode?: unknown; close?: unknown }>;
};

/**
 * Harga penutupan terakhir per simbol dari cache Redis `stockSummary`
 * (ditulis cron hari bursa). null bila cache kosong / simbol tidak ada.
 */
export async function getCurrentPriceBySymbol(
  symbols: string[],
): Promise<Map<string, number>> {
  const priceBySymbol = new Map<string, number>();
  if (symbols.length === 0) return priceBySymbol;

  const cached = await redis.get<StockSummaryPayload>(REDIS_KEYS.stockSummary);
  const items = cached?.items;
  if (!Array.isArray(items)) return priceBySymbol;

  const wanted = new Set(symbols);
  for (const item of items) {
    const code = typeof item.stockCode === "string" ? item.stockCode : "";
    if (!wanted.has(code)) continue;
    const close = Number(item.close);
    if (Number.isFinite(close) && close > 0) {
      priceBySymbol.set(code, close);
    }
  }
  return priceBySymbol;
}

/** Parse query opsional "?symbol=BBRI"; null bila tidak ada. */
export function getOptionalSymbol(req: Request): string | null | typeof INVALID_SYMBOL {
  const raw = new URL(req.url).searchParams.get("symbol");
  if (raw === null || raw === "") return null;
  const parsed = symbolQuerySchema.safeParse({ symbol: raw });
  if (!parsed.success) return INVALID_SYMBOL;
  return parsed.data.symbol;
}

/** Sentinel: query symbol ada tapi tidak valid (dipetakan ke 400). */
export const INVALID_SYMBOL = Symbol("invalid-symbol");

/** Semua broker user + jumlah lot aktif per broker, urut nama. */
export async function listBrokersWithActiveLots(
  userId: string,
  activeLotsByBrokerId?: Map<string, number>,
) {
  const brokers = await authDb
    .select()
    .from(portfolioBroker)
    .where(eq(portfolioBroker.userId, userId))
    .orderBy(asc(portfolioBroker.name));

  const lotsMap = activeLotsByBrokerId ?? (await sumActiveLotsByBroker(userId));

  return brokers.map((broker) => ({
    id: broker.id,
    name: broker.name,
    buyFeePercent: broker.buyFeePercent,
    sellFeePercent: broker.sellFeePercent,
    activeLots: lotsMap.get(broker.id) ?? 0,
  }));
}

/** Total lot aktif per broker milik user (untuk guard hapus broker & UI). */
export async function sumActiveLotsByBroker(
  userId: string,
): Promise<Map<string, number>> {
  const rows = await authDb
    .select({ brokerId: portfolioHolding.brokerId, lots: portfolioHolding.lots })
    .from(portfolioHolding)
    .where(eq(portfolioHolding.userId, userId));

  const lotsByBroker = new Map<string, number>();
  for (const row of rows) {
    lotsByBroker.set(row.brokerId, (lotsByBroker.get(row.brokerId) ?? 0) + row.lots);
  }
  return lotsByBroker;
}
