import { getJson } from "@/lib/api/client";
import type {
  BrokerPayload,
  BuyHoldingPayload,
  PortfolioResponse,
  PortfolioTransaction,
  SellHoldingPayload,
  SellHoldingResult,
  UpdateHoldingPayload,
} from "@/modules/portfolio/types";

type ErrorResponse = { error?: string };

/**
 * Fetch JSON yang melewatkan pesan error server (400/404/409 berisi pesan
 * Indonesia dari validasi & aturan bisnis).
 */
async function requestJson<T>(
  url: string,
  init: RequestInit,
  fallbackError: string,
): Promise<T> {
  const res = await fetch(url, init);
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    // Body bukan JSON — pakai pesan fallback.
  }
  if (!res.ok) {
    const message = (body as ErrorResponse | null)?.error;
    throw new Error(message || fallbackError);
  }
  return body as T;
}

const JSON_HEADERS = { "Content-Type": "application/json" };

export async function fetchPortfolio(
  symbol?: string,
  signal?: AbortSignal,
): Promise<PortfolioResponse> {
  const query = symbol ? `?symbol=${encodeURIComponent(symbol)}` : "";
  return getJson<PortfolioResponse>(`/api/portfolio${query}`, {
    signal,
    errorMessage: "Gagal memuat portfolio.",
  });
}

export async function buyHolding(payload: BuyHoldingPayload): Promise<void> {
  await requestJson(
    "/api/portfolio",
    { method: "POST", headers: JSON_HEADERS, body: JSON.stringify(payload) },
    "Gagal menambahkan aset ke portfolio.",
  );
}

export async function sellHolding(
  payload: SellHoldingPayload,
): Promise<SellHoldingResult> {
  return requestJson<SellHoldingResult>(
    "/api/portfolio/sell",
    { method: "POST", headers: JSON_HEADERS, body: JSON.stringify(payload) },
    "Gagal menjual aset.",
  );
}

export async function updateHolding(payload: UpdateHoldingPayload): Promise<void> {
  await requestJson(
    "/api/portfolio",
    { method: "PATCH", headers: JSON_HEADERS, body: JSON.stringify(payload) },
    "Gagal mengubah aset.",
  );
}

export async function deleteHolding(id: string): Promise<void> {
  await requestJson(
    `/api/portfolio?id=${encodeURIComponent(id)}`,
    { method: "DELETE" },
    "Gagal menghapus aset.",
  );
}

export async function fetchBrokers(signal?: AbortSignal): Promise<{ items: PortfolioResponse["brokers"] }> {
  return getJson<{ items: PortfolioResponse["brokers"] }>("/api/portfolio/brokers", {
    signal,
    errorMessage: "Gagal memuat broker.",
  });
}

export async function createBroker(payload: BrokerPayload): Promise<void> {
  await requestJson(
    "/api/portfolio/brokers",
    { method: "POST", headers: JSON_HEADERS, body: JSON.stringify(payload) },
    "Gagal menambah broker.",
  );
}

export async function updateBroker(
  id: string,
  payload: BrokerPayload,
): Promise<void> {
  await requestJson(
    "/api/portfolio/brokers",
    { method: "PATCH", headers: JSON_HEADERS, body: JSON.stringify({ id, ...payload }) },
    "Gagal mengubah broker.",
  );
}

export async function deleteBroker(id: string): Promise<void> {
  await requestJson(
    `/api/portfolio/brokers?id=${encodeURIComponent(id)}`,
    { method: "DELETE" },
    "Gagal menghapus broker.",
  );
}

export async function fetchTransactions(
  signal?: AbortSignal,
): Promise<{ items: PortfolioTransaction[] }> {
  return getJson<{ items: PortfolioTransaction[] }>("/api/portfolio/transactions", {
    signal,
    errorMessage: "Gagal memuat riwayat transaksi.",
  });
}
