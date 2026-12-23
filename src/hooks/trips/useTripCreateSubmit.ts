import { useInvalidate, useNotification } from "@refinedev/core";
import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { useTripPlanningActions } from "@/hooks/trips/useTripPlanning";
import { buildResourceMutation } from "@/lib/crud/resourceMutation";
import type { CreateTripRequest, TripView } from "@/types/handoff.generated";
import { apiErrorText } from "@/utils/apiErrorText";
import { tripKmToMiles } from "@/utils/trips/tripDisplay";

/**
 * Chuẩn hóa payload tạo chuyến (đổi tổng quãng đường từ km sang dặm theo hợp đồng backend)
 * và tùy chọn gắn đơn hàng ban đầu ngay sau khi POST /api/trips thành công.
 */
export function useTripCreateSubmit() {
  const { t } = useTranslation();
  const { open } = useNotification();
  const invalidate = useInvalidate();
  const planning = useTripPlanningActions();
  const pendingLoadIdRef = useRef<string | undefined>(undefined);
  const [isAttachingLoad, setIsAttachingLoad] = useState(false);

  const clearPendingLoad = useCallback(() => {
    pendingLoadIdRef.current = undefined;
  }, []);

  const preparePayload = useCallback((values: Record<string, unknown>): CreateTripRequest => {
    const rawLoadId = typeof values.initialLoadId === "string" ? values.initialLoadId.trim() : "";
    pendingLoadIdRef.current = rawLoadId || undefined;

    const rawKm = Number(values.totalDistanceKm ?? 0);
    const totalDistance = Number.isFinite(rawKm) && rawKm > 0 ? tripKmToMiles(rawKm) : 0;

    return buildResourceMutation("trips", {
      name: values.name,
      status: values.status ?? "draft",
      totalDistance,
      truckId: values.truckId,
    }) as unknown as CreateTripRequest;
  }, []);

  const attachPendingLoad = useCallback(
    async (trip: TripView): Promise<boolean> => {
      const loadId = pendingLoadIdRef.current;
      pendingLoadIdRef.current = undefined;
      if (!loadId || !trip.id) return true;

      setIsAttachingLoad(true);
      try {
        await planning.attachLoad(trip.id, {
          loadId,
          expectedVersion: trip.version ?? 0,
        });
        await Promise.all([
          invalidate({ resource: "trips", invalidates: ["list", "detail"], id: trip.id }),
          invalidate({ resource: "loads", invalidates: ["list", "detail"], id: loadId }),
        ]);
        return true;
      } catch (error) {
        const fallback = t("trips.form.attachPartialWarningDesc", {
          number: trip.number ?? "",
          defaultValue: "Chuyến xe đã được tạo. Bạn có thể mở chi tiết chuyến để gắn lại đơn hàng.",
        });
        open?.({
          key: `trip-attach-${trip.id}`,
          type: "error",
          message: t("trips.form.attachPartialWarningTitle", {
            defaultValue: "Đã tạo chuyến xe nhưng chưa gắn được đơn hàng",
          }),
          description: apiErrorText(error, t, fallback),
        });
        return false;
      } finally {
        setIsAttachingLoad(false);
      }
    },
    [invalidate, open, planning, t],
  );

  return {
    isAttachingLoad,
    preparePayload,
    attachPendingLoad,
    clearPendingLoad,
  };
}
