import { getJson } from "@/lib/api/client";
import type {
  AddHoldingPayload,
  PortfolioResponse,
  UpdateHoldingPayload,
} from "@/modules/portfolio/types";

export async function fetchPortfolio(signal?: AbortSignal): Promise<PortfolioResponse> {
  return getJson<PortfolioResponse>("/api/portfolio", {
    signal,
    errorMessage: "Gagal memuat portfolio.",
  });
}

export async function addHolding(payload: AddHoldingPayload): Promise<void> {
  const res = await fetch("/api/portfolio", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error("Gagal menambahkan aset ke portfolio.");
  }
}

export async function updateHolding(payload: UpdateHoldingPayload): Promise<void> {
  const res = await fetch("/api/portfolio", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error("Gagal mengubah aset.");
  }
}

export async function deleteHolding(id: string): Promise<void> {
  const res = await fetch(`/api/portfolio?id=${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    throw new Error("Gagal menghapus aset.");
  }
}
