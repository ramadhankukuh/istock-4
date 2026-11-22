import type { StockSummaryPayload } from "@/modules/home/types";
import { getJson } from "@/lib/api/client";

export async function fetchStockSummaryApi(signal?: AbortSignal) {
  return getJson<StockSummaryPayload>("/api/stock-summary", {
    signal,
    errorMessage: "Gagal mengambil stock summary IDX.",
  });
}
