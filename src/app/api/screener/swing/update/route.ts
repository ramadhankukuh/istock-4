import { NextRequest, NextResponse } from "next/server";
import { runSwingScreenerUpdate } from "@/modules/explore/swing-screener/services/screener-update.service";
import { tradingDayGuard } from "@/lib/server/trading-day-guard";
import { isCronAuthorized, unauthorizedResponse } from "@/lib/server/cron-auth";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * GET /api/screener/swing/update  (dipakai cron Vercel)
 * POST /api/screener/swing/update (trigger manual)
 *
 * Jalankan pipeline screener: fetch 1x IDX → upsert Turso → trim 250 hari →
 * hitung indikator → tulis Redis.
 *
 * Guard hari bursa: kalau hari ini (WIB) weekend / libur bursa, request
 * dilewati (tidak fetch IDX) kecuali `?force=1`. Ini menghemat request dan
 * menghindari upsert data kosong.
 *
 * Otentikasi: cron Vercel otomatis mengirim `Authorization: Bearer <CRON_SECRET>`
 * saat env `CRON_SECRET` di-set (konvensi resmi Vercel). `x-cron-secret` tetap
 * diterima untuk kompatibilitas trigger manual lama. Kalau `CRON_SECRET` belum
 * di-set, endpoint terbuka (dev).
 */

async function runUpdate() {
  const payload = await runSwingScreenerUpdate();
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
    "Bukan hari bursa (weekend/libur) — request IDX dilewati.",
  );
  if (skipped) return skipped;

  try {
    return await runUpdate();
  } catch (error) {
    console.error("Swing screener update failed:", error);
    return NextResponse.json(
      { error: "Update screener gagal." },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  if (!isCronAuthorized(req)) return unauthorizedResponse();

  const skipped = tradingDayGuard(
    req,
    "Bukan hari bursa (weekend/libur) — request IDX dilewati.",
  );
  if (skipped) return skipped;

  try {
    return await runUpdate();
  } catch (error) {
    console.error("Swing screener update failed:", error);
    return NextResponse.json(
      { error: "Update screener gagal." },
      { status: 500 },
    );
  }
}
