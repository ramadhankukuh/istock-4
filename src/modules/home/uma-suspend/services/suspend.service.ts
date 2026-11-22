import "server-only";

import { NextResponse } from "next/server";

import { rateLimit, rateLimitedResponse } from "@/lib/rate-limit";
import { redis } from "@/lib/redis/redis";
import {
  IDX_ENDPOINTS,
  IDX_FILE_BASE_URL,
  idxInfoHeaders,
} from "@/lib/constants/idx";
import { REDIS_KEYS } from "@/lib/redis/keys";
import { REDIS_TTL } from "@/lib/redis/ttl";

const IDX_SUSPEND_API = IDX_ENDPOINTS.suspend;

export async function getSuspend(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const resultCount = searchParams.get("resultCount") ?? "20";
    const type = searchParams.get("type"); // Suspend | Unsuspend | null

    const { ok, retryAfter } = await rateLimit(req, {
      limit: 30,
      windowSec: 60,
      prefix: "rl:suspend",
    });
    if (!ok) {
      return rateLimitedResponse(retryAfter);
    }

    const cacheKey = REDIS_KEYS.stockInfoSuspend(resultCount, type);
    const cached = await redis.get(cacheKey);
    if (cached) {
      return NextResponse.json(cached);
    }

    const url = `${IDX_SUSPEND_API}?resultCount=${resultCount}`;

    const res = await fetch(url, {
      headers: idxInfoHeaders,
      cache: "no-store",
    });

    if (!res.ok) {
      throw new Error("Gagal fetch Suspend IDX");
    }

    const json = await res.json();

    let items = (json.Results || []).map(
      (x: {
        Date?: string;
        Kode?: string;
        Judul?: string;
        Info_Type?: string;
        Data_Download?: string | null;
      }) => ({
        tanggal: x.Date,
        kode: x.Kode,
        judul: x.Judul,
        tipe: x.Info_Type, // Suspend | Unsuspend
        file: x.Data_Download ? `${IDX_FILE_BASE_URL}${x.Data_Download}` : null,
      }),
    );

    if (type) {
      items = items.filter(
        (x: { tipe?: string }) => x.tipe?.toLowerCase() === type.toLowerCase(),
      );
    }

    const payload = {
      total: items.length,
      items,
    };

    await redis.set(cacheKey, payload, { exSeconds: REDIS_TTL.stockInfo });
    return NextResponse.json(payload);
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Terjadi kesalahan";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
