import { NextRequest, NextResponse } from "next/server";
import { publishSwingScreener } from "@/modules/explore/swing-screener/services/screener-update.service";
import { tradingDayGuard } from "@/lib/server/trading-day-guard";
import { isCronAuthorized, unauthorizedResponse } from "@/lib/server/cron-auth";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * GET/POST /api/screener/swing/publish  (dipakai cron Vercel jam 21:00 WIB)
 *
 * Hitung indikator dari histori Turso (tanpa fetch IDX) lalu tulis hasil ke
 * Redis. Dipisah dari `/update` supaya request IDX (19:00) dan publish ke FE
 * (21:00) bisa dijadwalkan terpisah.
 *
 * Guard hari bursa: kalau hari ini (WIB) weekend / libur bursa, publish
 * dilewati (data tidak berubah) kecuali `?force=1`.
 *
 * Otentikasi: `Authorization: Bearer <CRON_SECRET>` atau `x-cron-secret`.
 */

async function runPublish() {
  const payload = await publishSwingScreener();
  return NextResponse.json({
    ok: true,
    total: payload.total,
    passedCount: payload.passedCount,
    lastUpdate: payload.lastUpdate,
    summary: payload.summary ?? null,
  });
}

export async function GET(req: NextRequest) {
  if (!isCronAuthorized(req)) return unauthorizedResponse();

  const skipped = tradingDayGuard(
    req,
    "Bukan hari bursa (weekend/libur) — publish dilewati.",
  );
  if (skipped) return skipped;

  try {
    return await runPublish();
  } catch (error) {
    console.error("Swing screener publish failed:", error);
    return NextResponse.json(
      { error: "Publish screener gagal." },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  if (!isCronAuthorized(req)) return unauthorizedResponse();

  const skipped = tradingDayGuard(
    req,
    "Bukan hari bursa (weekend/libur) — publish dilewati.",
  );
  if (skipped) return skipped;

  try {
    return await runPublish();
  } catch (error) {
    console.error("Swing screener publish failed:", error);
    return NextResponse.json(
      { error: "Publish screener gagal." },
      { status: 500 },
    );
  }
}
