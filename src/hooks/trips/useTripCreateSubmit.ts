import { useInvalidate } from "@refinedev/core";
import { App, Button } from "antd";
import { createElement, useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { recordPath, routes } from "@/constants/routes";
import { useTripPlanningActions } from "@/hooks/trips/useTripPlanning";
import { buildResourceMutation } from "@/lib/crud/resourceMutation";
import type { CreateTripRequest, TripView } from "@/types/handoff.generated";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { tripKmToMiles } from "@/utils/trips/tripDisplay";

/**
 * Chuẩn hóa payload tạo chuyến (đổi tổng quãng đường từ km sang dặm theo hợp đồng backend)
 * và tùy chọn gắn đơn hàng ban đầu ngay sau khi POST /api/trips thành công.
 */
export function useTripCreateSubmit() {
  const { t } = useTranslation();
  const { notification } = App.useApp();
  const navigate = useNavigate();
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
      status: values.status ?? "PLANNED",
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
        await invalidate({ resource: "trips", invalidates: ["list", "detail"], id: trip.id });
        return true;
      } catch (error) {
        // L-12: nói rõ hai việc — chuyến đã tạo, đơn nào chưa gắn + lý do — kèm nút mở chuyến.
        const reason = apiErrorText(error, t, t("trips.stops.attachLoadFailed"));
        const tripUrl = recordPath(routes.resources.trips.show, trip.id);
        const key = `trip-attach-${trip.id}`;
        notification.warning({
          btn: createElement(
            Button,
            {
              onClick: () => {
                notification.destroy(key);
                navigate(tripUrl);
              },
              size: "small",
              type: "primary",
            },
            t("trips.form.openTripAction"),
          ),
          description: t("trips.form.attachPartialWarningDesc", {
            load: loadId,
            number: trip.number ?? trip.id,
            reason,
          }),
          duration: 0,
          key,
          message: t("trips.form.attachPartialWarningTitle"),
        });
        return false;
      } finally {
        setIsAttachingLoad(false);
      }
    },
    [invalidate, navigate, notification, planning, t],
  );

  return {
    isAttachingLoad,
    preparePayload,
    attachPendingLoad,
    clearPendingLoad,
  };
}
