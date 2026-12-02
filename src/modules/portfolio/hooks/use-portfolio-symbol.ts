"use client";

import { useCallback, useEffect, useState } from "react";
import {
  buyHolding,
  fetchPortfolio,
} from "@/modules/portfolio/services/portfolio.client";
import type {
  BuyHoldingPayload,
  PortfolioBroker,
  PortfolioHolding,
} from "@/modules/portfolio/types";

type SymbolData = {
  holdings: PortfolioHolding[];
  brokers: PortfolioBroker[];
};

const EMPTY_DATA: SymbolData = { holdings: [], brokers: [] };

/**
 * Data portfolio untuk SATU simbol (dipakai `PortfolioSymbolSection` di
 * /chart): posisi per broker + daftar broker milik user.
 * `enabled=false` (belum login) → tidak ada request.
 */
export function usePortfolioSymbol(symbol: string, enabled: boolean) {
  const [data, setData] = useState<SymbolData>(EMPTY_DATA);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      if (!enabled) return;
      try {
        setIsLoading(true);
        setError(null);
        const next = await fetchPortfolio(symbol, signal);
        setData({ holdings: next.items, brokers: next.brokers });
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setError(
          (err as Error).message || "Gagal memuat portfolio. Coba lagi nanti.",
        );
      } finally {
        setIsLoading(false);
      }
    },
    [enabled, symbol],
  );

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    Promise.resolve().then(() => load(controller.signal));
    return () => controller.abort();
  }, [load, enabled]);

  const buy = useCallback(
    async (payload: BuyHoldingPayload) => {
      await buyHolding(payload);
      await load();
    },
    [load],
  );

  return { holdings: data.holdings, brokers: data.brokers, isLoading, error, buy, reload: () => void load() } as const;
}
