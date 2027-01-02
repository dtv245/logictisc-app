/** Thẻ tiến trình của chuyến đang theo dõi: từng điểm dừng theo thứ tự, điểm trễ màu đỏ. */
import { useTranslation } from "react-i18next";

import { ProgressCard, type ProgressStep } from "@/components/tms-flow/ProgressCard";
import { useFleetFormat } from "@/hooks/tms-flow/useFleetFormat";
import type { FleetVehicle } from "@/types/tms-flow/fleet.types";
import { displayValue } from "@/utils/formatters/display";
import { isStatus } from "@/utils/status/statusMatch";

export const TripProgress = ({ vehicle }: { vehicle: FleetVehicle }) => {
  const { t } = useTranslation();
  const { arrivalTag, clock, stopName, stopTimes } = useFleetFormat();
  const { etas, plate, situation, stops, trip, truck } = vehicle;
  if (!trip || stops.length === 0) return null;

  const etaOf = (stopId: string) => etas.find((item) => item.stopId === stopId);
  const lastEta = etaOf(stops[stops.length - 1].id);

  return (
    <ProgressCard
      eta={lastEta?.eta ? { label: t("dispatchBoard.progress.eta"), time: clock(lastEta.eta) } : undefined}
      steps={stops.map((stop): ProgressStep => {
        const eta = etaOf(stop.id);
        const isDone = isStatus(stop.status, "departed");
        return {
          detail: stopTimes(stop, eta),
          isLate: !isDone && (eta?.lateMinutes ?? 0) > 0,
          key: stop.id,
          name: stopName(stop),
          state: isDone ? "done" : stop.id === situation.nextStop?.id ? "current" : "next",
        };
      })}
      subtitle={[plate, truck.mainDriverName?.trim()].filter(Boolean).join(", ")}
      tag={arrivalTag(vehicle)}
      title={t("dispatchBoard.progress.trip", { number: displayValue(trip.number) })}
    />
  );
};
