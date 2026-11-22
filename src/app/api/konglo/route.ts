import { NextResponse } from "next/server";
import { redis } from "@/lib/redis/redis";
import { REDIS_KEYS } from "@/lib/redis/keys";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const cached = await redis.get(REDIS_KEYS.konglo);

    if (!cached) {
      return NextResponse.json({
        message: "Cache belum tersedia. Menunggu cron job.",
        data: [],
      });
    }

    return NextResponse.json(cached);
  } catch (err: unknown) {
    console.error("Konglo API error:", err);
    const message = err instanceof Error ? err.message : "Konglo API error";
    return NextResponse.json(
      { error: message },
      { status: 500 },
    );
  }
}
