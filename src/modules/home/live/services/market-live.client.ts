import { getJson } from "@/lib/api/client";
import type { MarketLivePayload } from "../types";

export async function fetchMarketLive(signal?: AbortSignal) {
  return getJson<MarketLivePayload>("/api/market-live", {
    signal,
    errorMessage: "Data live tidak tersedia.",
  });
}
