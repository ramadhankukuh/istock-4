import type { IndexSummaryPayload } from "@/modules/home/services/index-summary.service";
import { getJson } from "@/lib/api/client";

export async function fetchIndexSummaryApi(signal?: AbortSignal) {
  return getJson<IndexSummaryPayload>("/api/index-summary", {
    signal,
    errorMessage: "Gagal mengambil index summary IDX.",
  });
}
