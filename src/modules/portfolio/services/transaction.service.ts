import "server-only";

import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { authDb } from "@/lib/db/auth-db";
import { portfolioTransaction } from "@/lib/db/schema";
import { getSession, unauthenticatedResponse } from "@/lib/server/require-session";
import {
  INVALID_SYMBOL,
  getOptionalSymbol,
  validationErrorResponse,
} from "@/modules/portfolio/services/portfolio-shared.service";
import type { PortfolioTransaction } from "@/modules/portfolio/types";

/** Riwayat maksimal yang dikirim ke FE (terbaru dulu). */
const TRANSACTION_LIST_LIMIT = 200;

/** GET /api/portfolio/transactions?symbol= — riwayat transaksi user. */
export async function getTransactions(req: Request): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return unauthenticatedResponse();

  const symbol = getOptionalSymbol(req);
  if (symbol === INVALID_SYMBOL) {
    return validationErrorResponse("Kode saham tidak valid");
  }
  const userId = session.user.id;

  const rows = await authDb
    .select()
    .from(portfolioTransaction)
    .where(
      symbol
        ? and(
            eq(portfolioTransaction.userId, userId),
            eq(portfolioTransaction.symbol, symbol),
          )
        : eq(portfolioTransaction.userId, userId),
    )
    .orderBy(desc(portfolioTransaction.createdAt))
    .limit(TRANSACTION_LIST_LIMIT);

  const items: PortfolioTransaction[] = rows.map((row) => ({
    id: row.id,
    symbol: row.symbol,
    brokerName: row.brokerName,
    side: row.side === "SELL" ? "SELL" : "BUY",
    lots: row.lots,
    price: row.price,
    feeAmount: row.feeAmount,
    realizedPnl: row.realizedPnl,
    createdAt: row.createdAt.toISOString(),
  }));

  return NextResponse.json({ items });
}
