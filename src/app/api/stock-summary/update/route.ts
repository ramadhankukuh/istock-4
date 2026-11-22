import { NextResponse } from "next/server";
import { isCronAuthorized, unauthorizedResponse } from "@/lib/server/cron-auth";

import { fetchAndCacheStockSummary } from "@/modules/home/top-movers/services/stock-summary.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!isCronAuthorized(req)) return unauthorizedResponse();

  try {
    const data = await fetchAndCacheStockSummary();

    return NextResponse.json({
      success: true,
      message: "Stock summary cache updated successfully",
      total: data.total,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update stock summary";

    return NextResponse.json(
      {
        success: false,
        error: message,
        timestamp: new Date().toISOString(),
      },
      { status: 500 },
    );
  }
}
