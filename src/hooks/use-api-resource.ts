"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export function useApiResource<T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
  opts: {
    errorMessage?: string;
    accept?: (data: T) => boolean;
    initialData: T;
  },
) {
  const [data, setData] = useState<T>(opts.initialData);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const latest = useRef({
    fetcher,
    accept: opts.accept,
    errorMessage: opts.errorMessage,
  });

  useEffect(() => {
    latest.current = { fetcher, accept: opts.accept, errorMessage: opts.errorMessage };
  });

  const load = useCallback(async (signal?: AbortSignal) => {
    const { fetcher: currentFetcher, accept, errorMessage } = latest.current;
    try {
      setIsLoading(true);
      setError(null);
      const nextData = await currentFetcher(signal ?? new AbortController().signal);
      if (!accept || accept(nextData)) setData(nextData);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      if (errorMessage) setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    Promise.resolve().then(() => load(controller.signal));
    return () => controller.abort();
  }, [load]);

  return {
    data,
    isLoading,
    error,
    reload: () => void load(),
  } as const;
}
