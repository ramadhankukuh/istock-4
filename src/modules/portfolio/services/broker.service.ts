import "server-only";

import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { and, eq, ne } from "drizzle-orm";
import { authDb } from "@/lib/db/auth-db";
import { portfolioBroker, portfolioHolding } from "@/lib/db/schema";
import { getSession, unauthenticatedResponse } from "@/lib/server/require-session";
import {
  createBrokerSchema,
  deleteBrokerSchema,
  updateBrokerSchema,
} from "@/modules/portfolio/lib/portfolio-schemas";
import { MAX_BROKERS } from "@/modules/portfolio/lib/portfolio-math";
import { brokerNameKey } from "@/modules/portfolio/lib/broker-name";
import {
  conflictResponse,
  listBrokersWithActiveLots,
  notFoundResponse,
  parseJsonBody,
  validationErrorResponse,
  enforceWriteRateLimit,
} from "@/modules/portfolio/services/portfolio-shared.service";

/** GET /api/portfolio/brokers — daftar broker + lot aktif. */
export async function getBrokers(): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return unauthenticatedResponse();

  const items = await listBrokersWithActiveLots(session.user.id);
  return NextResponse.json({ items });
}

async function assertBrokerNameFree(
  userId: string,
  nameKey: string,
  excludeId?: string,
): Promise<NextResponse | null> {
  const duplicate = await authDb
    .select({ id: portfolioBroker.id })
    .from(portfolioBroker)
    .where(
      excludeId
        ? and(
            eq(portfolioBroker.userId, userId),
            eq(portfolioBroker.nameKey, nameKey),
            ne(portfolioBroker.id, excludeId),
          )
        : and(eq(portfolioBroker.userId, userId), eq(portfolioBroker.nameKey, nameKey)),
    )
    .limit(1);
  if (duplicate.length > 0) {
    return conflictResponse("Broker sudah ada, pilih dari dropdown.");
  }
  return null;
}

/** POST /api/portfolio/brokers — tambah broker (maks 20 per user). */
export async function postBroker(req: Request): Promise<NextResponse> {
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
  const parsed = createBrokerSchema.safeParse(parseJsonBody(body));
  if (!parsed.success) {
    return validationErrorResponse(
      parsed.error.issues[0]?.message ?? "Data tidak valid.",
    );
  }
  const userId = session.user.id;
  const nameKey = brokerNameKey(parsed.data.name);

  const duplicate = await assertBrokerNameFree(userId, nameKey);
  if (duplicate) return duplicate;

  const countRows = await authDb
    .select({ id: portfolioBroker.id })
    .from(portfolioBroker)
    .where(eq(portfolioBroker.userId, userId));
  if (countRows.length >= MAX_BROKERS) {
    return validationErrorResponse("Maksimal 20 broker.");
  }

  const inserted = await authDb
    .insert(portfolioBroker)
    .values({
      id: randomUUID(),
      userId,
      name: parsed.data.name.trim().replace(/\s+/g, " "),
      nameKey,
      buyFeePercent: parsed.data.buyFeePercent,
      sellFeePercent: parsed.data.sellFeePercent,
    })
    .returning({ id: portfolioBroker.id });

  return NextResponse.json({ id: inserted[0]?.id ?? null }, { status: 201 });
}

/** PATCH /api/portfolio/brokers — rename / ubah fee default. */
export async function patchBroker(req: Request): Promise<NextResponse> {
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
  const parsed = updateBrokerSchema.safeParse(parseJsonBody(body));
  if (!parsed.success) {
    return validationErrorResponse(
      parsed.error.issues[0]?.message ?? "Data tidak valid.",
    );
  }
  const { id, name, buyFeePercent, sellFeePercent } = parsed.data;
  const userId = session.user.id;
  const nameKey = brokerNameKey(name);

  const existing = await authDb
    .select()
    .from(portfolioBroker)
    .where(and(eq(portfolioBroker.userId, userId), eq(portfolioBroker.id, id)))
    .limit(1);
  if (existing.length === 0) return notFoundResponse("Broker tidak ditemukan.");

  const duplicate = await assertBrokerNameFree(userId, nameKey, id);
  if (duplicate) return duplicate;

  await authDb
    .update(portfolioBroker)
    .set({
      name: name.trim().replace(/\s+/g, " "),
      nameKey,
      buyFeePercent,
      sellFeePercent,
      updatedAt: new Date(),
    })
    .where(eq(portfolioBroker.id, id));

  return NextResponse.json({ id });
}

/** DELETE /api/portfolio/brokers?id= — ditolak bila masih ada lot aktif. */
export async function deleteBroker(req: Request): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return unauthenticatedResponse();

  const limited = await enforceWriteRateLimit(req);
  if (limited) return limited;

  const { searchParams } = new URL(req.url);
  const parsed = deleteBrokerSchema.safeParse({ id: searchParams.get("id") });
  if (!parsed.success) {
    return validationErrorResponse(
      parsed.error.issues[0]?.message ?? "Data tidak valid.",
    );
  }
  const userId = session.user.id;

  const existing = await authDb
    .select()
    .from(portfolioBroker)
    .where(and(eq(portfolioBroker.userId, userId), eq(portfolioBroker.id, parsed.data.id)))
    .limit(1);
  if (existing.length === 0) return notFoundResponse("Broker tidak ditemukan.");

  const activeHoldings = await authDb
    .select({ id: portfolioHolding.id })
    .from(portfolioHolding)
    .where(eq(portfolioHolding.brokerId, parsed.data.id))
    .limit(1);
  if (activeHoldings.length > 0) {
    return conflictResponse("Masih ada lot aktif di broker ini.");
  }

  // Riwayat transaksi tetap: FK set null, broker_name snapshot tidak berubah.
  await authDb.delete(portfolioBroker).where(eq(portfolioBroker.id, parsed.data.id));

  return NextResponse.json({ id: parsed.data.id });
}
