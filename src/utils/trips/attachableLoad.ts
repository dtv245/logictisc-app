import type { TFunction } from "i18next";

import { loadStatusLabel } from "@/utils/loads/loadStatusLabel";

/** Các trạng thái đơn đã rời kho hoặc đã kết thúc, không thể gắn thêm vào chuyến mới (L-12). */
export const NON_ATTACHABLE_LOAD_STATUSES: ReadonlySet<string> = new Set([
  "PICKED_UP",
  "IN_TRANSIT",
  "DELIVERED",
  "COMPLETED",
  "CANCELLED",
]);

/**
 * Trả về lý do không gắn được đơn vào chuyến (để làm mờ trong danh sách chọn, C-11 & L-12),
 * hoặc `false` nếu đơn có thể gắn được.
 */
export const unattachableLoadReason = (
  record: Record<string, unknown>,
  t: TFunction,
  options?: { attachedLoadIds?: ReadonlySet<string> },
): string | false => {
  const id = String(record.id ?? "");
  if (id && options?.attachedLoadIds?.has(id)) {
    return t("trips.form.loadAlreadyOnThisTrip");
  }

  const tripId = record.tripId ?? record.assignedTripId ?? record.activeTripId;
  if (typeof tripId === "string" && tripId.trim().length > 0) {
    return t("trips.form.loadOnAnotherTrip");
  }

  const status = String(record.status ?? "").toUpperCase();
  if (status && NON_ATTACHABLE_LOAD_STATUSES.has(status)) {
    return t("trips.form.loadStatusNotAttachable", { status: loadStatusLabel(status, t) });
  }

  return false;
};
