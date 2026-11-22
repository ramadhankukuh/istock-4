import type { ExploreCategory } from "@/modules/explore/global-market/types";
import { getJson } from "@/lib/api/client";

export async function fetchExploreApi(signal?: AbortSignal) {
  return getJson<ExploreCategory[]>("/api/explore", {
    signal,
    errorMessage: "Gagal mengambil data market realtime.",
  });
}
