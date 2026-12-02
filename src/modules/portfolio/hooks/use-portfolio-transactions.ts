"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchTransactions } from "@/modules/portfolio/services/portfolio.client";
import type { PortfolioTransaction } from "@/modules/portfolio/types";

/**
 * Riwayat transaksi user — dipanggil SEKALI di container `PortfolioPage`;
 * filter saham dilakukan di client dari data yang sudah dimuat.
 * `enabled=false` (belum login) → tidak ada request.
 */
export function usePortfolioTransactions(enabled: boolean) {
  const [items, setItems] = useState<PortfolioTransaction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      if (!enabled) return;
      try {
        setIsLoading(true);
        setError(null);
        const data = await fetchTransactions(signal);
        setItems(data.items);
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setError(
          (err as Error).message || "Gagal memuat riwayat transaksi.",
        );
      } finally {
        setIsLoading(false);
      }
    },
    [enabled],
  );

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    Promise.resolve().then(() => load(controller.signal));
    return () => controller.abort();
  }, [load, enabled]);

  const reload = useCallback(async () => {
    await load();
  }, [load]);

  return { items, isLoading, error, reload } as const;
}
