import type { MacroIndicator } from "@/modules/home/types";
import { fetchMacroApi } from "@/modules/home/macro/services/macro.client";
import { useApiResource } from "@/hooks/use-api-resource";

export function useMacro() {
  const resource = useApiResource<MacroIndicator[] | null>(
    fetchMacroApi,
    { initialData: null },
  );

  return {
    macro: resource.data,
    isLoading: resource.isLoading,
    reload: resource.reload,
  };
}
