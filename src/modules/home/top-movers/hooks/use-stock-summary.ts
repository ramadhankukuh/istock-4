import type { StockSummaryPayload } from "@/modules/home/types";
import { fetchStockSummaryApi } from "@/modules/home/top-movers/services/stock-summary.client";
import { useApiResource } from "@/hooks/use-api-resource";

export function useStockSummary() {
  const resource = useApiResource<StockSummaryPayload | null>(
    fetchStockSummaryApi,
    {
      initialData: null,
      accept: (data) => Boolean(data && Array.isArray(data.items)),
      errorMessage:
        "Stock summary belum tersedia. Coba refresh beberapa saat lagi.",
    },
  );

  return {
    stockSummary: resource.data,
    isLoading: resource.isLoading,
    error: resource.error,
    reload: resource.reload,
  };
}
