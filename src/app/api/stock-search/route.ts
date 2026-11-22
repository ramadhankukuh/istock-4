import { NextRequest, NextResponse } from "next/server";
import { searchIdxStocks } from "@/modules/chart/services/stock-search.service";
import { REDIS_KEYS } from "@/lib/redis/keys";
import { REDIS_TTL } from "@/lib/redis/ttl";
import { readThrough } from "@/lib/redis/cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";


export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") ?? "").trim();

    if (!q) {
      return NextResponse.json({ results: [] });
    }

    const cacheKey = REDIS_KEYS.stockSearch(q);
    const payload = await readThrough(
      cacheKey,
      REDIS_TTL.stockSearch,
      () => searchIdxStocks(q),
    );
    return NextResponse.json(payload);
  } catch (error: unknown) {
    console.error("Failed to search stocks:", error);
    return NextResponse.json({ results: [] });
  }
}
