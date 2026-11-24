import "server-only";

import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { authDb } from "@/lib/db/auth-db";
import { portfolioHolding } from "@/lib/db/schema";
import { redis } from "@/lib/redis/redis";
import { REDIS_KEYS } from "@/lib/redis/keys";
import { rateLimit, rateLimitedResponse } from "@/lib/rate-limit";
import { getSession, unauthenticatedResponse } from "@/lib/server/require-session";
import {
  addHoldingSchema,
  deleteHoldingSchema,
  updateHoldingSchema,
} from "@/modules/portfolio/lib/portfolio-schemas";
import { mergeAverage } from "@/modules/portfolio/lib/portfolio-math";
import type { PortfolioHolding } from "@/modules/portfolio/types";

const WRITE_RATE_LIMIT = { limit: 30, windowSec: 60, prefix: "rl:portfolio" };

type StockSummaryPayload = {
  items?: Array<{ stockCode?: unknown; close?: unknown }>;
};

function parseJsonBody(body: unknown): Record<string, unknown> | null {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  return body as Record<string, unknown>;
}

function validationErrorResponse(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

/**
 * Harga penutupan terakhir per simbol dari cache Redis `stockSummary`
 * (ditulis cron hari bursa). null bila cache kosong / simbol tidak ada.
 */
async function getCurrentPriceBySymbol(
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

async function listHoldings(userId: string): Promise<PortfolioHolding[]> {
  const rows = await authDb
    .select()
    .from(portfolioHolding)
    .where(eq(portfolioHolding.userId, userId))
    .orderBy(asc(portfolioHolding.createdAt));

  const prices = await getCurrentPriceBySymbol(rows.map((row) => row.symbol));

  return rows.map((row) => ({
    id: row.id,
    symbol: row.symbol,
    lots: row.lots,
    avgPrice: row.avgPrice,
    currentPrice: prices.get(row.symbol) ?? null,
  }));
}

export async function getPortfolio(): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return unauthenticatedResponse();

  const items = await listHoldings(session.user.id);
  return NextResponse.json({ items });
}

export async function postPortfolio(req: Request): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return unauthenticatedResponse();

  const limit = await rateLimit(req, WRITE_RATE_LIMIT);
  if (!limit.ok) return rateLimitedResponse(limit.retryAfter);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return validationErrorResponse("Body request tidak valid.");
  }
  const parsed = addHoldingSchema.safeParse(parseJsonBody(body));
  if (!parsed.success) {
    return validationErrorResponse(
      parsed.error.issues[0]?.message ?? "Data tidak valid.",
    );
  }

  const { symbol, lots, avgPrice } = parsed.data;

  const existing = await authDb
    .select()
    .from(portfolioHolding)
    .where(
      and(
        eq(portfolioHolding.userId, session.user.id),
        eq(portfolioHolding.symbol, symbol),
      ),
    )
    .limit(1);

  if (existing.length > 0) {
    // Upsert: simbol sama → gabung lot dan hitung ulang rata-rata.
    const merged = mergeAverage(
      existing[0].lots,
      existing[0].avgPrice,
      lots,
      avgPrice,
    );
    const updated = await authDb
      .update(portfolioHolding)
      .set({ lots: merged.lots, avgPrice: merged.avgPrice, updatedAt: new Date() })
      .where(eq(portfolioHolding.id, existing[0].id))
      .returning({ id: portfolioHolding.id });
    return NextResponse.json({ id: updated[0]?.id ?? existing[0].id }, { status: 200 });
  }

  const inserted = await authDb
    .insert(portfolioHolding)
    .values({
      id: randomUUID(),
      userId: session.user.id,
      symbol,
      lots,
      avgPrice,
    })
    .returning({ id: portfolioHolding.id });

  return NextResponse.json({ id: inserted[0]?.id ?? null }, { status: 201 });
}

export async function patchPortfolio(req: Request): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return unauthenticatedResponse();

  const limit = await rateLimit(req, WRITE_RATE_LIMIT);
  if (!limit.ok) return rateLimitedResponse(limit.retryAfter);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return validationErrorResponse("Body request tidak valid.");
  }
  const parsed = updateHoldingSchema.safeParse(parseJsonBody(body));
  if (!parsed.success) {
    return validationErrorResponse(
      parsed.error.issues[0]?.message ?? "Data tidak valid.",
    );
  }

  const { id, lots, avgPrice } = parsed.data;

  // Filter userId dari sesi: user tidak boleh mengubah holding milik orang lain.
  const updated = await authDb
    .update(portfolioHolding)
    .set({ lots, avgPrice, updatedAt: new Date() })
    .where(
      and(
        eq(portfolioHolding.id, id),
        eq(portfolioHolding.userId, session.user.id),
      ),
    )
    .returning({ id: portfolioHolding.id });

  if (updated.length === 0) {
    return NextResponse.json({ error: "Aset tidak ditemukan." }, { status: 404 });
  }
  return NextResponse.json({ id: updated[0].id });
}

export async function deletePortfolio(req: Request): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return unauthenticatedResponse();

  const limit = await rateLimit(req, WRITE_RATE_LIMIT);
  if (!limit.ok) return rateLimitedResponse(limit.retryAfter);

  const { searchParams } = new URL(req.url);
  const parsed = deleteHoldingSchema.safeParse({
    id: searchParams.get("id"),
  });
  if (!parsed.success) {
    return validationErrorResponse(
      parsed.error.issues[0]?.message ?? "Data tidak valid.",
    );
  }

  const deleted = await authDb
    .delete(portfolioHolding)
    .where(
      and(
        eq(portfolioHolding.id, parsed.data.id),
        eq(portfolioHolding.userId, session.user.id),
      ),
    )
    .returning({ id: portfolioHolding.id });

  if (deleted.length === 0) {
    return NextResponse.json({ error: "Aset tidak ditemukan." }, { status: 404 });
  }
  return NextResponse.json({ id: deleted[0].id });
}
