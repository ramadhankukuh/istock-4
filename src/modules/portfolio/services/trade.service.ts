import "server-only";

import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { and, eq, gte } from "drizzle-orm";
import { authDb } from "@/lib/db/auth-db";
import {
  portfolioBroker,
  portfolioHolding,
  portfolioTransaction,
} from "@/lib/db/schema";
import { getSession, unauthenticatedResponse } from "@/lib/server/require-session";
import {
  buyHoldingSchema,
  sellHoldingSchema,
} from "@/modules/portfolio/lib/portfolio-schemas";
import {
  MAX_BROKERS,
  applyBuy,
  applySell,
  feeFromPercent,
} from "@/modules/portfolio/lib/portfolio-math";
import { brokerNameKey } from "@/modules/portfolio/lib/broker-name";
import {
  conflictResponse,
  notFoundResponse,
  parseJsonBody,
  validationErrorResponse,
  enforceWriteRateLimit,
} from "@/modules/portfolio/services/portfolio-shared.service";

type BrokerRow = {
  id: string;
  name: string;
  buyFeePercent: number;
  sellFeePercent: number;
};

async function findBroker(userId: string, brokerId: string) {
  const rows = await authDb
    .select()
    .from(portfolioBroker)
    .where(and(eq(portfolioBroker.userId, userId), eq(portfolioBroker.id, brokerId)))
    .limit(1);
  return rows[0] ?? null;
}

async function findHolding(userId: string, symbol: string, brokerId: string) {
  const rows = await authDb
    .select()
    .from(portfolioHolding)
    .where(
      and(
        eq(portfolioHolding.userId, userId),
        eq(portfolioHolding.symbol, symbol),
        eq(portfolioHolding.brokerId, brokerId),
      ),
    )
    .limit(1);
  return rows[0] ?? null;
}

/**
 * POST /api/portfolio — Buy. Kontrak lama diperluas: wajib brokerId atau
 * newBrokerName; fee kosong → fee default broker; posisi + transaksi BUY
 * dibuat dalam satu transaksi DB.
 */
export async function postPortfolioBuy(req: Request): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return unauthenticatedResponse();

  const limited = await enforceWriteRateLimit(req);
  if (limited) return limited;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return validationErrorResponse("Body request tidak valid.");
  }
  const parsed = buyHoldingSchema.safeParse(parseJsonBody(body));
  if (!parsed.success) {
    return validationErrorResponse(
      parsed.error.issues[0]?.message ?? "Data tidak valid.",
    );
  }
  const { symbol, lots, avgPrice, feePercent } = parsed.data;
  const userId = session.user.id;

  let broker: BrokerRow;
  if (parsed.data.brokerId) {
    const found = await findBroker(userId, parsed.data.brokerId);
    if (!found) return notFoundResponse("Broker tidak ditemukan.");
    broker = found;
  } else {
    // Broker baru: tolak bila nama sudah dipakai, dan batasi 20 per user.
    const nameKey = brokerNameKey(parsed.data.newBrokerName ?? "");
    const duplicate = await authDb
      .select({ id: portfolioBroker.id })
      .from(portfolioBroker)
      .where(and(eq(portfolioBroker.userId, userId), eq(portfolioBroker.nameKey, nameKey)))
      .limit(1);
    if (duplicate.length > 0) {
      return conflictResponse("Broker sudah ada, pilih dari dropdown.");
    }
    const countRows = await authDb
      .select({ id: portfolioBroker.id })
      .from(portfolioBroker)
      .where(eq(portfolioBroker.userId, userId));
    if (countRows.length >= MAX_BROKERS) {
      return validationErrorResponse("Maksimal 20 broker.");
    }
    const insertedBroker = await authDb
      .insert(portfolioBroker)
      .values({
        id: randomUUID(),
        userId,
        name: (parsed.data.newBrokerName ?? "").trim().replace(/\s+/g, " "),
        nameKey,
        buyFeePercent: 0,
        sellFeePercent: 0,
      })
      .returning();
    broker = insertedBroker[0];
  }

  const effectiveFeePercent = feePercent ?? broker.buyFeePercent;
  const feeAmount = feeFromPercent(lots * 100 * avgPrice, effectiveFeePercent);

  const result = await authDb.transaction(async (tx) => {
    const existingRows = await tx
      .select()
      .from(portfolioHolding)
      .where(
        and(
          eq(portfolioHolding.userId, userId),
          eq(portfolioHolding.symbol, symbol),
          eq(portfolioHolding.brokerId, broker.id),
        ),
      )
      .limit(1);
    const existing = existingRows[0] ?? null;
    let holdingId: string;
    let status: number;

    if (existing) {
      const merged = applyBuy(
        { lots: existing.lots, avgPrice: existing.avgPrice, costFee: existing.costFee },
        { lots, price: avgPrice, feeAmount },
      );
      await tx
        .update(portfolioHolding)
        .set({ lots: merged.lots, avgPrice: merged.avgPrice, costFee: merged.costFee, updatedAt: new Date() })
        .where(eq(portfolioHolding.id, existing.id));
      holdingId = existing.id;
      status = 200;
    } else {
      const inserted = await tx
        .insert(portfolioHolding)
        .values({
          id: randomUUID(),
          userId,
          symbol,
          brokerId: broker.id,
          lots,
          avgPrice,
          costFee: feeAmount,
        })
        .returning({ id: portfolioHolding.id });
      holdingId = inserted[0]?.id ?? "";
      status = 201;
    }

    await tx.insert(portfolioTransaction).values({
      id: randomUUID(),
      userId,
      symbol,
      brokerId: broker.id,
      brokerName: broker.name,
      side: "BUY",
      lots,
      price: avgPrice,
      feeAmount,
    });

    return { holdingId, status };
  });

  return NextResponse.json({ id: result.holdingId }, { status: result.status });
}

/**
 * POST /api/portfolio/sell — jual per broker (average cost).
 * Update posisi kondisional (anti race dua sell bersamaan); posisi habis
 * → baris dihapus; transaksi SELL selalu tersimpan.
 */
export async function postPortfolioSell(req: Request): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return unauthenticatedResponse();

  const limited = await enforceWriteRateLimit(req);
  if (limited) return limited;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return validationErrorResponse("Body request tidak valid.");
  }
  const parsed = sellHoldingSchema.safeParse(parseJsonBody(body));
  if (!parsed.success) {
    return validationErrorResponse(
      parsed.error.issues[0]?.message ?? "Data tidak valid.",
    );
  }
  const { symbol, brokerId, lots, price, feePercent } = parsed.data;
  const userId = session.user.id;

  const broker = await findBroker(userId, brokerId);
  if (!broker) return notFoundResponse("Broker tidak ditemukan.");

  const holding = await findHolding(userId, symbol, brokerId);
  if (!holding) return notFoundResponse("Posisi tidak ditemukan.");

  let sell: ReturnType<typeof applySell>;
  try {
    sell = applySell(
      { lots: holding.lots, avgPrice: holding.avgPrice, costFee: holding.costFee },
      {
        lots,
        price,
        feeAmount: feeFromPercent(
          lots * 100 * price,
          feePercent ?? broker.sellFeePercent,
        ),
      },
    );
  } catch (error: unknown) {
    return validationErrorResponse(
      error instanceof Error ? error.message : "Data tidak valid.",
    );
  }

  const outcome = await authDb.transaction(async (tx) => {
    // Kondisional: bila posisi sudah berubah oleh request lain, 0 baris → 409.
    const condition = and(
      eq(portfolioHolding.id, holding.id),
      eq(portfolioHolding.userId, userId),
      gte(portfolioHolding.lots, lots),
    );

    if (sell.closed) {
      const removed = await tx.delete(portfolioHolding).where(condition).returning({ id: portfolioHolding.id });
      if (removed.length === 0) return null;
    } else {
      const updated = await tx
        .update(portfolioHolding)
        .set({
          lots: sell.remainingLots,
          costFee: sell.remainingCostFee,
          updatedAt: new Date(),
        })
        .where(condition)
        .returning({ id: portfolioHolding.id });
      if (updated.length === 0) return null;
    }

    await tx.insert(portfolioTransaction).values({
      id: randomUUID(),
      userId,
      symbol,
      brokerId: broker.id,
      brokerName: broker.name,
      side: "SELL",
      lots,
      price,
      feeAmount: feeFromPercent(lots * 100 * price, feePercent ?? broker.sellFeePercent),
      avgPriceAtSell: sell.avgPrice,
      realizedPnl: sell.realizedNet,
    });

    return sell;
  });

  if (!outcome) return conflictResponse("Posisi berubah, coba lagi.");

  return NextResponse.json({
    realizedPnl: outcome.realizedNet,
    remainingLots: outcome.remainingLots,
    closed: outcome.closed,
  });
}
