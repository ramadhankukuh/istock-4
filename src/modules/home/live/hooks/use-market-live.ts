"use client";

import { useEffect, useState } from "react";

import { MARKET_LIVE_POLL_INTERVAL_MS } from "../constants";
import { fetchMarketLive } from "../services/market-live.client";
import type { MarketLivePayload } from "../types";

/**
 * Ambil data live saat mount; bila `live: true`, polling tiap
 * MARKET_LIVE_POLL_INTERVAL_MS dan berhenti saat tab tidak terlihat
 * atau respons `live: false`. Error jaringan dianggap tidak live
 * (FE menampilkan jalur Redis seperti biasa).
 */
export function useMarketLive() {
  const [marketLive, setMarketLive] = useState<MarketLivePayload | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setInterval> | null = null;

    const stopPolling = () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    };

    const load = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const payload = await fetchMarketLive(controller.signal);
        if (!payload.live) stopPolling();
        setMarketLive(payload.live ? payload : null);
      } catch {
        if (controller.signal.aborted) return;
        // Gagal polling = desain fallback, bukan error UI.
        stopPolling();
        setMarketLive(null);
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    Promise.resolve().then(() => void load());
    timer = setInterval(() => void load(), MARKET_LIVE_POLL_INTERVAL_MS);

    return () => {
      controller.abort();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      stopPolling();
    };
  }, []);

  return { marketLive } as const;
}
