/** Cài đặt AI của công ty đang mở, chỉ đọc. */
import { useQuery } from "@tanstack/react-query";

import { aiQueryKeys, fetchAiSettings } from "@/api/ai/ai.api";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";

export const useAiSettings = () => {
  const { tenant } = useCurrentTenant();
  return useQuery({
    queryFn: ({ signal }) => fetchAiSettings(signal),
    queryKey: aiQueryKeys.settings(tenant?.tenantKey),
    retry: false,
  });
};
