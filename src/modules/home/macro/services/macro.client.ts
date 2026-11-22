import type {
  MacroHistoryPayload,
  MacroIndicator,
  MacroKey,
} from "@/modules/home/types";
import { getJson } from "@/lib/api/client";

export async function fetchMacroApi(signal?: AbortSignal) {
  return getJson<MacroIndicator[]>("/api/macro", {
    signal,
    errorMessage: "Gagal mengambil data makro.",
  });
}

export async function fetchMacroHistoryApi(
  key: MacroKey,
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({ history: key });
  return getJson<MacroHistoryPayload>(`/api/macro?${params.toString()}`, {
    signal,
    errorMessage: "Gagal mengambil histori data makro.",
  });
}
