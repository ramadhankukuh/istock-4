import type { ExploreCategory } from "@/modules/explore/global-market/types";
import { fetchExploreApi } from "@/modules/explore/global-market/services/explore.client";
import { useApiResource } from "@/hooks/use-api-resource";

export function useExplore() {
  const resource = useApiResource<ExploreCategory[]>(
    fetchExploreApi,
    {
      initialData: [],
      accept: (data) => Array.isArray(data) && data.length > 0,
      errorMessage:
        "Data realtime belum tersedia. Coba refresh beberapa saat lagi.",
    },
  );

  return {
    categories: resource.data,
    isLoading: resource.isLoading,
    error: resource.error,
    reload: resource.reload,
  };
}
