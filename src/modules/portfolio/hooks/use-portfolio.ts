"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchPortfolio,
  addHolding,
  updateHolding,
  deleteHolding,
} from "@/modules/portfolio/services/portfolio.client";
import type {
  AddHoldingPayload,
  PortfolioHolding,
  UpdateHoldingPayload,
} from "@/modules/portfolio/types";

/**
 * Data portfolio user yang login — dipanggil SEKALI di container
 * `PortfolioPage` dan dioper ke komponen presentasional.
 */
export function usePortfolio() {
  const [items, setItems] = useState<PortfolioHolding[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await fetchPortfolio(signal);
      setItems(data.items);
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setError(
        (err as Error).message ||
          "Gagal memuat portfolio. Coba lagi nanti.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    Promise.resolve().then(() => load(controller.signal));
    return () => controller.abort();
  }, [load]);

  const add = useCallback(
    async (payload: AddHoldingPayload) => {
      await addHolding(payload);
      await load();
    },
    [load],
  );

  const update = useCallback(
    async (payload: UpdateHoldingPayload) => {
      await updateHolding(payload);
      await load();
    },
    [load],
  );

  const remove = useCallback(
    async (id: string) => {
      await deleteHolding(id);
      await load();
    },
    [load],
  );

  return {
    items,
    isLoading,
    error,
    add,
    update,
    remove,
  } as const;
}
