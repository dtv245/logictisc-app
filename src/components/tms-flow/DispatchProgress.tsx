/** Thẻ tiến trình của đơn đang xếp xe: xếp xe, lấy hàng, giao hàng. */
import { useTranslation } from "react-i18next";

import { ProgressCard, type ProgressStep } from "@/components/tms-flow/ProgressCard";
import type { StatusTagProps } from "@/components/ui/StatusTag";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import type { DispatchRoute } from "@/hooks/tms-flow/useDispatchRoute";
import type { Load } from "@/types/loads/load.types";
import type { TmsAiSuggestion } from "@/types/tms-flow/tmsFlow.types";
import { placeName } from "@/utils/loads/loadListRow";
import { suggestionEta } from "@/utils/tms-flow/dispatchChecks";
import { formatTripDuration } from "@/utils/trips/tripDisplay";

interface DispatchProgressProps {
  load: Load;
  route: DispatchRoute;
  suggestion?: TmsAiSuggestion;
}

export const DispatchProgress = ({ load, route, suggestion }: DispatchProgressProps) => {
  const { t } = useTranslation();
  const { dayTime, distance } = useLoadFormat();
  const text = (key: string, values?: Record<string, unknown>) => t(`dispatchBoard.progress.${key}`, values);
  const eta = suggestion && suggestionEta(suggestion);
  const { requestedDeliveryDate: deadline, requestedPickupDate: pickup } = load;
  const spareMinutes = eta && deadline
    ? Math.round((new Date(deadline).getTime() - new Date(eta).getTime()) / 60_000)
    : null;
  const km = distance(load);

  const tag = (): StatusTagProps | undefined => {
    if (spareMinutes === null) return undefined;
    const duration = formatTripDuration(Math.abs(spareMinutes), t);
    if (spareMinutes === 0) return { label: t("fleetMap.tag.onTime"), tone: "success" };
    return spareMinutes > 0
      ? { label: text("early", { duration }), tone: "success" }
      : { label: t("fleetMap.tag.late", { duration }), tone: "error" };
  };
  const deliveryTime = () => {
    if (!deadline) return eta ? text("expected", { time: dayTime(eta) }) : t("loadList.noSchedule");
    return eta
      ? text("expectedBy", { eta: dayTime(eta), time: dayTime(deadline) })
      : text("appointment", { time: dayTime(deadline) });
  };
  const origin = placeName(load.originAddressCity, load.originAddressState) || t("loadList.noPlace");
  const destination = placeName(load.destinationAddressCity, load.destinationAddressState) || t("loadList.noPlace");
  const steps: ProgressStep[] = [
    { detail: suggestion?.truckNumber ?? text("noTruck"), key: "assign", name: text("assign"), state: "current" },
    {
      detail: pickup ? text("appointment", { time: dayTime(pickup) }) : t("loadList.noSchedule"),
      key: "pickup",
      name: text("pickup", { place: origin }),
      state: "next",
    },
    {
      detail: deliveryTime(),
      isLate: spareMinutes !== null && spareMinutes < 0,
      key: "delivery",
      name: text("delivery", { place: destination }),
      state: "next",
    },
  ];

  const note = route.isMissingPlace ? text("missingPlace") : route.isReference ? text("straightLine") : undefined;

  return (
    <ProgressCard
      eta={eta ? { label: text("eta"), time: dayTime(eta) } : undefined}
      note={note}
      steps={steps}
      subtitle={[t("dispatchBoard.orders.route", { from: origin, to: destination }), km && `${km} km`].filter(Boolean).join(", ")}
      tag={tag()}
      title={text("order", { number: load.number })}
    />
  );
};
