/** Đơn nào đã có POD trong app. Đọc riêng từng đơn vì danh sách đơn của backend chưa kèm thông tin này. */
import { useCan, useDataProvider } from "@refinedev/core";
import { useQueries } from "@tanstack/react-query";

import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";

/** `unknown`: không được xem tài liệu hoặc không đọc được, nên không kết luận là thiếu. */
export type PodState = "checking" | "found" | "missing" | "unknown";

export const useLoadPods = (loadIds: readonly string[]): ReadonlyMap<string, PodState> => {
  const { tenant } = useCurrentTenant();
  const dataProvider = useDataProvider();
  const permission = useCan({ action: "list", resource: "documents" });
  const canList = permission.data?.can === true;
  const pods = useQueries({
    queries: loadIds.map((loadId) => ({
      enabled: canList,
      queryFn: () =>
        dataProvider().getList({
          filters: [
            { field: "loadId", operator: "eq", value: loadId },
            { field: "type", operator: "eq", value: "proof_of_delivery" },
          ],
          pagination: { current: 1, pageSize: 1 },
          resource: "documents",
        }),
      queryKey: ["load-documents", tenant?.tenantKey, loadId, "pod"],
      retry: false,
    })),
  });

  return new Map(
    loadIds.map((loadId, index) => {
      const { data, isError } = pods[index];
      if (data) return [loadId, data.total > 0 ? "found" : "missing"];
      return [loadId, permission.isLoading || (canList && !isError) ? "checking" : "unknown"];
    }),
  );
};
