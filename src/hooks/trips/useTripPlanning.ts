/**
 * Lập kế hoạch chuyến: gắn/gỡ Load và lưu thứ tự điểm dừng (khóa lạc quan theo trip.version),
 * cùng ETA từng điểm dừng. Lỗi trả nguyên cho nơi gọi để hiển thị tại chỗ.
 */
import { useCustom, useCustomMutation, useDataProvider, useInvalidate } from "@refinedev/core";
import { useCallback, useState } from "react";

import { TRIP_PLANNING_ENDPOINTS } from "@/api/trips/tripPlanning.api";
import type { ApiError } from "@/types/api.types";
import type {
  AttachLoadToTripRequest,
  ReorderTripStopsRequest,
  TripEtaView,
  TripStopPlanView,
} from "@/types/trips/tripPlanning.types";

export function useTripPlanningActions() {
  const { mutateAsync } = useCustomMutation<TripStopPlanView, ApiError>();
  const invalidate = useInvalidate();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Backend đổi xe và trạng thái của đơn theo chuyến, nên bản ghi đơn đang mở cũng phải tải lại.
  const refreshLoad = useCallback(
    (loadId: string) => void invalidate({ resource: "loads", invalidates: ["list", "detail"], id: loadId }),
    [invalidate],
  );

  const run = useCallback(
    async (request: Parameters<typeof mutateAsync>[0]): Promise<TripStopPlanView> => {
      setIsSubmitting(true);
      try {
        const result = await mutateAsync({ ...request, successNotification: false, errorNotification: false });
        return result.data;
      } finally {
        setIsSubmitting(false);
      }
    },
    [mutateAsync],
  );

  const attachLoad = useCallback(
    async (tripId: string, body: AttachLoadToTripRequest) => {
      const plan = await run({ url: TRIP_PLANNING_ENDPOINTS.attachLoad(tripId), method: "post", values: body });
      refreshLoad(body.loadId);
      return plan;
    },
    [refreshLoad, run],
  );
  // useCustomMutation không truyền query params, còn đường dẫn không được chứa "?":
  // gọi thẳng dataProvider.custom để gửi expectedVersion dưới dạng query.
  const dataProvider = useDataProvider();
  const detachLoad = useCallback(
    async (tripId: string, loadId: string, expectedVersion: number): Promise<TripStopPlanView> => {
      setIsSubmitting(true);
      try {
        const custom = dataProvider().custom;
        if (!custom) throw new Error("CUSTOM_REQUESTS_UNSUPPORTED");
        const result = await custom<TripStopPlanView>({
          url: TRIP_PLANNING_ENDPOINTS.detachLoad(tripId, loadId),
          method: "delete",
          query: { expectedVersion },
        });
        refreshLoad(loadId);
        return result.data;
      } finally {
        setIsSubmitting(false);
      }
    },
    [dataProvider, refreshLoad],
  );
  const reorderStops = useCallback(
    (tripId: string, body: ReorderTripStopsRequest) =>
      run({ url: TRIP_PLANNING_ENDPOINTS.reorderStops(tripId), method: "put", values: body }),
    [run],
  );

  return { attachLoad, detachLoad, reorderStops, isSubmitting };
}

export function useTripEta(tripId: string | null | undefined, { enabled = true }: { enabled?: boolean } = {}) {
  const active = enabled && Boolean(tripId);
  const query = useCustom<TripEtaView, ApiError>({
    url: TRIP_PLANNING_ENDPOINTS.tripEta(tripId ?? ""),
    method: "get",
    queryOptions: { enabled: active, retry: false, staleTime: 60_000 },
    errorNotification: false,
  });
  return {
    data: query.data?.data,
    isLoading: active && query.isLoading,
    isError: query.isError,
    error: query.error ?? null,
    refetch: () => void query.refetch(),
  };
}
