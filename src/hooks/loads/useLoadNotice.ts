/** Một câu nói tình trạng của đơn. Chỉ nói "đủ thông tin" khi backend đã kiểm tra đơn này. */
import { useTranslation } from "react-i18next";

import { useLoadNextStep } from "@/hooks/loads/useLoadNextStep";
import { useMinuteClock } from "@/hooks/ui/useMinuteClock";
import type { Load } from "@/types/loads/load.types";
import { loadAlert, loadNextStep, shortDuration } from "@/utils/loads/loadListRow";

export type LoadNoticeType = "error" | "info" | "success" | "warning";

export const useLoadNotice = (load: Load): { message: string; type: LoadNoticeType } => {
  const { t } = useTranslation();
  const { hasBlockingGaps, isInfoChecked } = useLoadNextStep(load);
  const alert = loadAlert(load, hasBlockingGaps, useMinuteClock());

  if (alert?.kind === "pickupLate" || alert?.kind === "deliveryLate") {
    const { key, values } = shortDuration(alert.minutes);
    return { type: "error", message: t(`loadList.notices.${alert.kind}`, { duration: t(`loadList.duration.${key}`, values) }) };
  }
  switch (loadNextStep(load, hasBlockingGaps)) {
    case null:
      return { type: "info", message: t("loadList.notices.cancelled") };
    case "invoice":
      return { type: "success", message: t("loadList.notices.delivered") };
    case "track":
      return { type: "info", message: t(load.pickedUpAt ? "loadList.notices.onTheWay" : "loadList.notices.waitingPickup") };
    case "complete":
      return { type: "warning", message: t("loadList.notices.missingInfo") };
    case "dispatch":
      if (!load.weightLbs) return { type: "warning", message: t("loadList.notices.noWeight") };
      return { type: "info", message: t(isInfoChecked ? "loadList.notices.ready" : "loadList.notices.waitingTruck") };
  }
};
