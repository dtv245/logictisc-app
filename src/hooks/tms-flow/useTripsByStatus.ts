/** Các chuyến theo một trạng thái, mới tạo trước, tự tải lại mỗi phút. */
import { useList } from "@refinedev/core";

import type { ApiError } from "@/types/api.types";
import type { Trip } from "@/types/trips/trip.types";

const REFRESH_MS = 60_000;

export const useTripsByStatus = (status: "ACTIVE" | "COMPLETED" | "IN_PROGRESS" | "PLANNED", enabled: boolean) =>
  useList<Trip, ApiError>({
    errorNotification: false,
    filters: [{ field: "status", operator: "eq", value: status }],
    pagination: { current: 1, pageSize: 100 },
    queryOptions: { enabled, refetchInterval: REFRESH_MS, retry: false },
    resource: "trips",
  });
