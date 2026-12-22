import { useCustom, useCustomMutation } from "@refinedev/core";
import { useCallback, useState } from "react";

import { LOAD_ITEMS_ENDPOINT } from "@/api/loads/loadItems.api";
import type { ApiError } from "@/types/api.types";
import type { LoadItemRequest, LoadItemsView } from "@/types/loads/loadItems.types";

/** Ghi dòng hàng cho một Load bất kỳ (dùng ngay sau khi tạo Load). */
export function useReplaceLoadItems() {
  const { mutateAsync } = useCustomMutation<LoadItemsView, ApiError>();
  return useCallback(
    async (loadId: string, items: LoadItemRequest[]): Promise<LoadItemsView> => {
      const result = await mutateAsync({
        url: LOAD_ITEMS_ENDPOINT(loadId),
        method: "put",
        values: { items },
        successNotification: false,
        errorNotification: false,
      });
      return result.data;
    },
    [mutateAsync],
  );
}

/** Dòng hàng của một Load: đọc khi khối hiển thị được mount, ghi bằng PUT thay toàn bộ. */
export function useLoadItems(loadId: string, { enabled = true }: { enabled?: boolean } = {}) {
  const query = useCustom<LoadItemsView, ApiError>({
    url: LOAD_ITEMS_ENDPOINT(loadId),
    method: "get",
    queryOptions: { enabled: enabled && Boolean(loadId) },
    errorNotification: false,
  });
  const { mutateAsync } = useCustomMutation<LoadItemsView, ApiError>();
  const [isSaving, setIsSaving] = useState(false);

  const replaceItems = useCallback(
    async (items: LoadItemRequest[]): Promise<LoadItemsView> => {
      setIsSaving(true);
      try {
        const result = await mutateAsync({
          url: LOAD_ITEMS_ENDPOINT(loadId),
          method: "put",
          values: { items },
          successNotification: false,
          errorNotification: false,
        });
        await query.refetch();
        return result.data;
      } finally {
        setIsSaving(false);
      }
    },
    [loadId, mutateAsync, query],
  );

  return {
    data: query.data?.data,
    isLoading: enabled && query.isLoading,
    isError: query.isError,
    error: query.error ?? null,
    refetch: query.refetch,
    isSaving,
    replaceItems,
  };
}
