import "server-only";

import { redis } from "@/lib/redis/redis";

export async function readThrough<T>(
  key: string,
  ttlSeconds: number | undefined,
  loader: () => Promise<T>,
  opts: { force?: boolean } = {},
): Promise<T> {
  if (!opts.force) {
    const cached = await redis.get<T>(key);
    if (cached) return cached;
  }

  const fresh = await loader();
  await redis.set(
    key,
    fresh,
    ttlSeconds ? { exSeconds: ttlSeconds } : undefined,
  );
  return fresh;
}
