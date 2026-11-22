import { NextResponse } from "next/server";
import { isCronAuthorized, unauthorizedResponse } from "@/lib/server/cron-auth";
import { REDIS_KEYS } from "@/lib/redis/keys";
import { fetchAndCacheKonglo } from "@/modules/tools/konglo-tracker/services/konglo-update.service";

export const runtime = "nodejs";

export async function GET(req: Request) {
  if (!isCronAuthorized(req)) return unauthorizedResponse();

  try {
    console.log("⏰ Cron triggered: /api/konglo/update");

    await fetchAndCacheKonglo();

    return NextResponse.json({
      success: true,
      message: "Konglo data updated successfully",
      redisKey: REDIS_KEYS.konglo,
      timestamp: new Date().toISOString(),
    });
  } catch (err: unknown) {
    console.error("❌ Konglo update failed:", err);
    const message = err instanceof Error ? err.message : "Konglo update failed";
    return NextResponse.json(
      { error: message },
      { status: 500 },
    );
  }
}
