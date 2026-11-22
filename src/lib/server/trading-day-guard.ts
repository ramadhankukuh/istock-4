import "server-only";

import { NextResponse } from "next/server";

import { isTradingDay, toWIBDateString } from "@/lib/utils/trading-day";

export function tradingDayGuard(
  req: Request,
  reason: string,
): NextResponse | null {
  const force = new URL(req.url).searchParams.get("force") === "1";
  const date = toWIBDateString();

  if (!force && !isTradingDay(date)) {
    return NextResponse.json({
      ok: true,
      skipped: true,
      reason,
      date,
    });
  }

  return null;
}
