"use client";

import { useState } from "react";
import { CAPTCHA_HEADER } from "@/lib/constants/captcha";
import { publicEnv } from "@/lib/env.client";

/**
 * State token Turnstile untuk satu form. Token hanya berlaku sekali, jadi
 * panggil `reset()` setelah setiap request; widget dirender ulang lewat
 * `widgetKey`. Tanpa site key (dev lokal) verifikasi dilewati di client.
 */
export function useTurnstile() {
  const [token, setToken] = useState("");
  const [widgetKey, setWidgetKey] = useState(0);
  const isEnabled = publicEnv.turnstileSiteKey !== "";

  const reset = () => {
    setToken("");
    setWidgetKey((value) => value + 1);
  };

  return {
    /** `false` selama menunggu token: tombol kirim harus nonaktif. */
    isReady: !isEnabled || token !== "",
    fetchOptions: token ? { headers: { [CAPTCHA_HEADER]: token } } : undefined,
    reset,
    widgetKey,
    setToken,
  };
}
