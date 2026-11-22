import type { IndexSummaryPayload } from "@/modules/home/services/index-summary.service";
import { fetchIndexSummaryApi } from "@/modules/home/services/index-summary.client";
import { useApiResource } from "@/hooks/use-api-resource";

export function useIndexSummary() {
  const resource = useApiResource<IndexSummaryPayload | null>(
    fetchIndexSummaryApi,
    { initialData: null, errorMessage: "Index summary belum tersedia." },
  );

  return {
    indexSummary: resource.data,
    isLoading: resource.isLoading,
    error: resource.error,
    reload: resource.reload,
  };
}
