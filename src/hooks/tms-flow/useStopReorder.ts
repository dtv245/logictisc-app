/**
 * Gợi ý đổi thứ tự điểm dừng của chuyến đang xem: đề xuất, đang đổi, đã áp dụng.
 * Chỉ người bấm nút mới đổi được thứ tự; backend trả về thành công thì mới coi là đã đổi.
 */
import { useCan } from "@refinedev/core";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { useRoutePreview, useTripPlanningActions } from "@/hooks/trips/useTripPlanning";
import { ROUTE_DRAW_MS } from "@/lib/mapbox/mapIcons";
import type { FleetVehicle } from "@/types/tms-flow/fleet.types";
import { isVersionConflictError } from "@/utils/forms/crudNotifications";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { buildReorderProposal, MIN_OPEN_STOPS, type ReorderProposal } from "@/utils/trips/reorderProposal";
import { isLockedStop } from "@/utils/trips/stopReorder";
import { isStatus } from "@/utils/status/statusMatch";
import { isClosedTripStatus } from "@/utils/trips/tripDisplay";

interface AppliedOrder {
  at: number;
  /** Lúc backend tính ra thứ tự này. */
  computedAt: number;
  /** Các điểm còn đổi chỗ được lúc áp dụng. */
  openIds: string[];
  previousIds: string[];
  proposal: ReorderProposal;
  tripId: string;
  version: number;
}

interface SendingOrder {
  computedAt: number;
  kind: "apply" | "undo";
  /** Giữ lại để thẻ đứng yên trong lúc gửi và tải lại số liệu. */
  proposal: ReorderProposal;
  tripId: string;
}

interface ReorderNotice {
  text: string;
  tripId: string;
}

const idsOf = (stops: ReadonlyArray<{ id: string }>) => stops.map(({ id }) => id);
const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

interface StopReorderOptions {
  /** Tải lại chuyến và điểm dừng, xong khi số liệu đã mới. */
  refetch: () => Promise<void>;
  vehicle?: FleetVehicle;
}

export const useStopReorder = ({ refetch, vehicle }: StopReorderOptions) => {
  const { t } = useTranslation();
  const { reorderStops } = useTripPlanningActions();
  const canEdit = useCan({ action: "edit", resource: "trips" }).data?.can === true;
  const [applied, setApplied] = useState<AppliedOrder>();
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());
  const [notice, setNotice] = useState<ReorderNotice>();
  const [pending, setPending] = useState<SendingOrder>();

  const trip = vehicle?.trip;
  const tripId = trip && String(trip.id);
  const versionKey = `${tripId}:${trip?.version ?? ""}`;
  const sending = pending?.tripId === tripId ? pending : undefined;
  const openStops = vehicle?.stops.filter((stop) => !isStatus(stop.status, "departed")) ?? [];
  const isApplied = applied !== undefined
    && applied.tripId === tripId
    && idsOf(vehicle?.stops ?? []).join() === idsOf(applied.proposal.stops).join();

  const route = useRoutePreview(tripId, {
    enabled: canEdit
      && !isApplied
      // Đang gửi thì phiên bản chuyến đổi giữa chừng, chưa phải lúc tính tiếp.
      && sending === undefined
      && !closed.has(versionKey)
      && !isClosedTripStatus(trip?.status)
      && openStops.length >= MIN_OPEN_STOPS
      && vehicle?.serviceMinutes !== undefined,
    etas: vehicle?.etas ?? [],
    serviceMinutes: vehicle?.serviceMinutes,
    tripVersion: trip?.version,
  });
  const stops = vehicle?.stops;
  const proposal = useMemo(
    () => (stops ? buildReorderProposal(stops, route.etas, route.preview) : null),
    [route.etas, route.preview, stops],
  );
  const isOffered = proposal !== null && !isApplied && !closed.has(versionKey);

  const close = (key: string) => setClosed((current) => new Set(current).add(key));

  const handleError = async (error: unknown) => {
    const { code } = (error ?? {}) as { code?: string };
    const text = (key: string) => t(`fleetMap.reorder.errors.${key}`);
    if (!tripId) return;
    if (isVersionConflictError(error as { code?: string; statusCode?: number }) || code === "STOP_ORDER_MISMATCH") {
      setNotice({ text: text("changed"), tripId });
      await refetch();
      await route.reset();
      return;
    }
    if (code === "LOCKED_STOP_MOVED" || code === "TRIP_IMMUTABLE_STATUS") {
      setNotice({ text: text(code === "LOCKED_STOP_MOVED" ? "locked" : "tripClosed"), tripId });
      close(versionKey);
      await refetch();
      return;
    }
    setNotice({ text: apiErrorText(error, t, text("unknown")), tripId });
  };

  const apply = async (): Promise<boolean> => {
    if (!tripId || !vehicle || !proposal || pending) return false;
    setNotice(undefined);
    setPending({ computedAt: route.computedAt, kind: "apply", proposal, tripId });
    const isStill = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    try {
      const [plan] = await Promise.all([
        reorderStops(tripId, {
          expectedVersion: route.preview?.tripVersion ?? trip.version ?? 0,
          stopIds: idsOf(proposal.stops),
        }),
        // Để tuyến mới kịp vẽ hết trước khi đổi màu.
        isStill ? undefined : wait(ROUTE_DRAW_MS),
      ]);
      const at = Date.now();
      close(versionKey);
      await refetch();
      setApplied({
        at,
        computedAt: route.computedAt,
        openIds: idsOf(vehicle.stops.filter((stop) => !isLockedStop(stop))),
        previousIds: idsOf(vehicle.stops),
        proposal,
        tripId,
        version: plan.tripVersion,
      });
      return true;
    } catch (error) {
      await handleError(error);
      return false;
    } finally {
      setPending(undefined);
    }
  };

  const undo = async (): Promise<boolean> => {
    if (!tripId || !applied || pending) return false;
    setNotice(undefined);
    setPending({ computedAt: applied.computedAt, kind: "undo", proposal: applied.proposal, tripId });
    try {
      const plan = await reorderStops(tripId, {
        expectedVersion: Math.max(applied.version, trip.version ?? 0),
        stopIds: applied.previousIds,
      });
      // Người dùng vừa bỏ thứ tự này, đừng đề xuất lại ngay.
      close(`${tripId}:${plan.tripVersion}`);
      await refetch();
      setApplied(undefined);
      return true;
    } catch (error) {
      await handleError(error);
      return false;
    } finally {
      setPending(undefined);
    }
  };

  const kept = sending ?? (isApplied ? applied : undefined);
  const isUndoing = sending?.kind === "undo";
  const isShownApplied = isUndoing || (isApplied && !sending);
  return {
    apply,
    appliedAt: isShownApplied ? applied?.at : undefined,
    /** Xe đã tới thêm một điểm sau khi áp dụng thì không trả lại thứ tự cũ được nữa. */
    canUndo: isUndoing || (isApplied
      && applied.openIds.every((id) => vehicle?.stops.some((stop) => stop.id === id && !isLockedStop(stop)))),
    clearNotice: () => setNotice(undefined),
    computedAt: kept?.computedAt ?? route.computedAt,
    dismiss: () => close(versionKey),
    notice: notice?.tripId === tripId ? notice?.text : undefined,
    proposal: kept?.proposal ?? (isOffered ? proposal : null),
    sending: sending?.kind,
    undo,
  };
};
