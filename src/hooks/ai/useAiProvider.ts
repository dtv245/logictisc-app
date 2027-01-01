/** Dịch vụ AI công ty đang chọn, và các lệnh lưu, kiểm tra, xóa khóa. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { aiQueryKeys } from "@/api/ai/ai.api";
import {
  checkAiProvider,
  fetchAiProviderSettings,
  removeAiProviderKey,
  saveAiProvider,
} from "@/api/ai/aiProvider.api";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import { ApiHttpError } from "@/lib/httpError";
import type { AiProviderSettings } from "@/types/ai/aiProvider.types";

export const useAiProvider = () => {
  const { tenant } = useCurrentTenant();
  const queryClient = useQueryClient();
  const queryKey = aiQueryKeys.provider(tenant?.tenantKey);

  const settings = useQuery({
    queryFn: async ({ signal }) => {
      try {
        return await fetchAiProviderSettings(signal);
      } catch (error) {
        // Máy chủ bản cũ chưa có phần này: `null` để màn chỉ hiện dịch vụ đang dùng, không hiện nút lưu.
        if (error instanceof ApiHttpError && error.statusCode === 404) return null;
        throw error;
      }
    },
    queryKey,
    retry: false,
  });
  const refresh = async (saved: AiProviderSettings) => {
    queryClient.setQueryData(queryKey, saved);
    // Tên dịch vụ và mô hình đang dùng còn hiện ở chỗ khác.
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: aiQueryKeys.settings(tenant?.tenantKey) }),
      queryClient.invalidateQueries({ queryKey: aiQueryKeys.features(tenant?.tenantKey) }),
    ]);
  };

  return {
    check: useMutation({ mutationFn: checkAiProvider }),
    remove: useMutation({ mutationFn: removeAiProviderKey, onSuccess: refresh }),
    save: useMutation({ mutationFn: saveAiProvider, onSuccess: refresh }),
    settings,
  };
};
