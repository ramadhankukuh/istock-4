import "server-only";

import { NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { authDb } from "@/lib/db/auth-db";
import {
  portfolioBroker,
  portfolioHolding,
  portfolioTransaction,
} from "@/lib/db/schema";
import { getSession, unauthenticatedResponse } from "@/lib/server/require-session";
import {
  deleteHoldingSchema,
  editHoldingSchema,
} from "@/modules/portfolio/lib/portfolio-schemas";
import { scaleCostFee, mergeOnBrokerChange } from "@/modules/portfolio/lib/portfolio-math";
import type { PortfolioHolding } from "@/modules/portfolio/types";
import {
  INVALID_SYMBOL,
  getCurrentPriceBySymbol,
  getOptionalSymbol,
  listBrokersWithActiveLots,
  notFoundResponse,
  parseJsonBody,
  sumActiveLotsByBroker,
  validationErrorResponse,
  enforceWriteRateLimit,
} from "@/modules/portfolio/services/portfolio-shared.service";

async function listHoldings(
  userId: string,
  symbol?: string | null,
): Promise<PortfolioHolding[]> {
  const rows = await authDb
    .select()
    .from(portfolioHolding)
    .where(
      symbol
        ? and(eq(portfolioHolding.userId, userId), eq(portfolioHolding.symbol, symbol))
        : eq(portfolioHolding.userId, userId),
    )
    .orderBy(asc(portfolioHolding.createdAt));

  const prices = await getCurrentPriceBySymbol(rows.map((row) => row.symbol));

  return rows.map((row) => ({
    id: row.id,
    symbol: row.symbol,
    brokerId: row.brokerId,
    brokerName: "",
    lots: row.lots,
    avgPrice: row.avgPrice,
    costFee: row.costFee,
    currentPrice: prices.get(row.symbol) ?? null,
  }));
}

/** GET /api/portfolio — posisi aktif (+ broker + realized total, filter simbol opsional). */
export async function getPortfolio(req: Request): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return unauthenticatedResponse();

  const symbol = getOptionalSymbol(req);
  if (symbol === INVALID_SYMBOL) {
    return validationErrorResponse("Kode saham tidak valid");
  }

  const userId = session.user.id;
  const items = await listHoldings(userId, symbol);
  const lotsByBroker = await sumActiveLotsByBroker(userId);
  const brokers = await listBrokersWithActiveLots(userId, lotsByBroker);

  const nameById = new Map(brokers.map((b) => [b.id, b.name]));
  const withNames = items.map((item) => ({
    ...item,
    brokerName: nameById.get(item.brokerId) ?? "",
  }));

  const sellRows = await authDb
    .select({ realizedPnl: portfolioTransaction.realizedPnl })
    .from(portfolioTransaction)
    .where(
      symbol
        ? and(
            eq(portfolioTransaction.userId, userId),
            eq(portfolioTransaction.side, "SELL"),
            eq(portfolioTransaction.symbol, symbol),
          )
        : and(
            eq(portfolioTransaction.userId, userId),
            eq(portfolioTransaction.side, "SELL"),
          ),
    );
  const realizedTotal = sellRows.reduce(
    (sum, row) => sum + (row.realizedPnl ?? 0),
    0,
  );

  return NextResponse.json({ items: withNames, brokers, realizedTotal });
}

/**
 * PATCH /api/portfolio — koreksi manual lot/harga/broker.
 * Tidak membuat transaksi dan tidak menghasilkan realized P/L.
 */
export async function patchPortfolio(req: Request): Promise<NextResponse> {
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
  const parsed = editHoldingSchema.safeParse(parseJsonBody(body));
  if (!parsed.success) {
    return validationErrorResponse(
      parsed.error.issues[0]?.message ?? "Data tidak valid.",
    );
  }
  const { id, lots, avgPrice, brokerId } = parsed.data;
  const userId = session.user.id;

  const existing = await authDb
    .select()
    .from(portfolioHolding)
    .where(and(eq(portfolioHolding.id, id), eq(portfolioHolding.userId, userId)))
    .limit(1);
  if (existing.length === 0) return notFoundResponse("Aset tidak ditemukan.");
  const holding = existing[0];

  const targetBroker = await authDb
    .select({ id: portfolioBroker.id })
    .from(portfolioBroker)
    .where(
      and(eq(portfolioBroker.userId, userId), eq(portfolioBroker.id, brokerId)),
    )
    .limit(1);
  if (targetBroker.length === 0) return notFoundResponse("Broker tidak ditemukan.");

  const costFee = scaleCostFee(holding.costFee, holding.lots, lots);
  const brokerChanged = holding.brokerId !== brokerId;

  // Broker sama → update baris; broker beda → gabung bila target sudah punya posisi.
  await authDb.transaction(async (tx) => {
    if (!brokerChanged) {
      await tx
        .update(portfolioHolding)
        .set({ lots, avgPrice, costFee, updatedAt: new Date() })
        .where(eq(portfolioHolding.id, holding.id));
      return;
    }

    const target = await tx
      .select()
      .from(portfolioHolding)
      .where(
        and(
          eq(portfolioHolding.userId, userId),
          eq(portfolioHolding.symbol, holding.symbol),
          eq(portfolioHolding.brokerId, brokerId),
        ),
      )
      .limit(1);

    if (target.length === 0) {
      await tx
        .update(portfolioHolding)
        .set({ brokerId, lots, avgPrice, costFee, updatedAt: new Date() })
        .where(eq(portfolioHolding.id, holding.id));
      return;
    }

    const merged = mergeOnBrokerChange(
      { lots, avgPrice, costFee },
      { lots: target[0].lots, avgPrice: target[0].avgPrice, costFee: target[0].costFee },
    );
    await tx
      .update(portfolioHolding)
      .set({ lots: merged.lots, avgPrice: merged.avgPrice, costFee: merged.costFee, updatedAt: new Date() })
      .where(eq(portfolioHolding.id, target[0].id));
    await tx.delete(portfolioHolding).where(eq(portfolioHolding.id, holding.id));
  });

  return NextResponse.json({ id: holding.id });
}

/** DELETE /api/portfolio?id= — hapus posisi + semua transaksi (user, symbol, broker). */
export async function deletePortfolio(req: Request): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return unauthenticatedResponse();

  const limited = await enforceWriteRateLimit(req);
  if (limited) return limited;

  const { searchParams } = new URL(req.url);
  const parsed = deleteHoldingSchema.safeParse({ id: searchParams.get("id") });
  if (!parsed.success) {
    return validationErrorResponse(
      parsed.error.issues[0]?.message ?? "Data tidak valid.",
    );
  }
  const userId = session.user.id;

  const existing = await authDb
    .select()
    .from(portfolioHolding)
    .where(
      and(eq(portfolioHolding.id, parsed.data.id), eq(portfolioHolding.userId, userId)),
    )
    .limit(1);
  if (existing.length === 0) return notFoundResponse("Aset tidak ditemukan.");
  const holding = existing[0];

  await authDb.transaction(async (tx) => {
    await tx
      .delete(portfolioTransaction)
      .where(
        and(
          eq(portfolioTransaction.userId, userId),
          eq(portfolioTransaction.symbol, holding.symbol),
          eq(portfolioTransaction.brokerId, holding.brokerId),
        ),
      );
    await tx.delete(portfolioHolding).where(eq(portfolioHolding.id, holding.id));
  });

  return NextResponse.json({ id: holding.id });
}
