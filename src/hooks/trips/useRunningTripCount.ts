/** Số chuyến đang chạy; không có quyền xem chuyến hoặc chưa đọc được thì bỏ trống. */
import { useCan, useList } from "@refinedev/core";

import type { Trip } from "@/types/trips/trip.types";

export function useRunningTripCount(): number | undefined {
  const canList = useCan({ action: "list", resource: "trips" }).data?.can === true;
  const { data } = useList<Trip>({
    errorNotification: false,
    filters: [{ field: "status", operator: "eq", value: "IN_PROGRESS" }],
    pagination: { current: 1, pageSize: 1 },
    queryOptions: { enabled: canList, retry: false },
    resource: "trips",
  });
  return data?.total;
}
