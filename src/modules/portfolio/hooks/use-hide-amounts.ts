"use client";

import { useCallback, useEffect, useState } from "react";
import { HIDE_AMOUNTS_KEY } from "@/modules/portfolio/lib/portfolio-groups";

/**
 * State sembunyikan nominal (Rp/lot) — dipakai hero ringkasan & preview card.
 * Persist localStorage hanya kenyamanan; gagal (private mode) → abaikan.
 * Pembacaan localStorage lewat microtask agar tidak setState sinkron di effect.
 */
export function useHideAmounts() {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    Promise.resolve().then(() => {
      try {
        setHidden(window.localStorage.getItem(HIDE_AMOUNTS_KEY) === "1");
      } catch {
        setHidden(false);
      }
    });
  }, []);

  const toggleHidden = useCallback(() => {
    const next = !hidden;
    setHidden(next);
    try {
      window.localStorage.setItem(HIDE_AMOUNTS_KEY, next ? "1" : "0");
    } catch {
      // localStorage tidak tersedia — abaikan.
    }
  }, [hidden]);

  return { hidden, toggleHidden } as const;
}
