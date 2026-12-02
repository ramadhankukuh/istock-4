"use client";

import { useCallback, useEffect, useState } from "react";
import {
  buyHolding,
  deleteHolding,
  fetchPortfolio,
  sellHolding,
  updateHolding,
} from "@/modules/portfolio/services/portfolio.client";
import type {
  BuyHoldingPayload,
  PortfolioBroker,
  PortfolioHolding,
  SellHoldingPayload,
  UpdateHoldingPayload,
} from "@/modules/portfolio/types";

type PortfolioData = {
  items: PortfolioHolding[];
  brokers: PortfolioBroker[];
  realizedTotal: number;
};

const EMPTY_DATA: PortfolioData = { items: [], brokers: [], realizedTotal: 0 };

/**
 * Data portfolio user yang login — dipanggil SEKALI di container
 * `PortfolioPage` dan dioper ke komponen presentasional.
 * `enabled=false` (belum login) → tidak ada request.
 */
export function usePortfolio(enabled: boolean) {
  const [data, setData] = useState<PortfolioData>(EMPTY_DATA);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      if (!enabled) return;
      try {
        setIsLoading(true);
        setError(null);
        const next = await fetchPortfolio(undefined, signal);
        setData(next);
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setError(
          (err as Error).message || "Gagal memuat portfolio. Coba lagi nanti.",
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

  const buy = useCallback(async (payload: BuyHoldingPayload) => {
    await buyHolding(payload);
    await load();
  }, [load]);

  const sell = useCallback(
    async (payload: SellHoldingPayload) => {
      const result = await sellHolding(payload);
      await load();
      return result;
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

  return { data, isLoading, error, buy, sell, update, remove, reload: () => void load() } as const;
}
