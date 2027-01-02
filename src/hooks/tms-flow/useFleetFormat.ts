/** Cách ghi xe, chuyến và điểm dừng trên bản đồ xe theo ngôn ngữ đang chọn. */
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import type { FleetVehicle } from "@/types/tms-flow/fleet.types";
import type { StatusTone } from "@/types/status.types";
import type { StopEta } from "@/types/trips/tripPlanning.types";
import type { TripStopExecution } from "@/types/trips/trips.types";
import { formatTimeNearNow } from "@/utils/formatters/dateTime";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { statusTone } from "@/utils/status/statusTone";
import { formatTripDuration, getStopTypeMeta, getTripStatusLabel } from "@/utils/trips/tripDisplay";

export const useFleetFormat = () => {
  const { i18n, t } = useTranslation();

  return useMemo(() => {
    const locale = toIntlLocale(i18n.language);
    const clock = (value: string) => formatTimeNearNow(value, locale);
    const number = (value: number, maximumFractionDigits = 0) => value.toLocaleString(locale, { maximumFractionDigits });
    const appointmentOf = (stop: TripStopExecution) => stop.appointmentEnd ?? stop.appointmentStart;

    const stopPlace = (stop: TripStopExecution) =>
      stop.addressCity?.trim() || stop.addressState?.trim() || stop.addressLine1?.trim() || "";
    const stopType = (stop: TripStopExecution) => getStopTypeMeta(stop.type, t).label;

    return {
      /** Xe tới điểm cuối trễ hay đúng giờ; chưa có giờ dự kiến hoặc giờ hẹn thì không có nhãn. */
      arrivalTag: ({ etas, stops }: FleetVehicle): { label: string; tone: StatusTone } | undefined => {
        const late = etas.find(({ stopId }) => stopId === stops[stops.length - 1]?.id)?.lateMinutes;
        if (late == null) return undefined;
        return late > 0
          ? { label: t("fleetMap.tag.late", { duration: formatTripDuration(late, t) }), tone: "error" }
          : { label: t("fleetMap.tag.onTime"), tone: "success" };
      },
      clock,
      number,
      stopPlace,
      stopName: (stop: TripStopExecution) => [stopType(stop), stopPlace(stop)].filter(Boolean).join(", "),
      stopTime: (stop: TripStopExecution) => {
        const appointment = appointmentOf(stop);
        return appointment ? clock(appointment) : "";
      },
      /** Nhãn ngắn cạnh điểm dừng trên bản đồ. */
      stopLabel: (stop: TripStopExecution, eta?: StopEta) => {
        const name = stopType(stop);
        const appointment = appointmentOf(stop);
        if (stop.departedAt) return t("fleetMap.stop.done", { name, time: clock(stop.departedAt) });
        if (eta?.eta) return t("fleetMap.stop.eta", { name, time: clock(eta.eta) });
        return appointment ? t("fleetMap.stop.appointment", { name, time: clock(appointment) }) : name;
      },
      /** Các mốc giờ của một điểm: giờ thật nếu đã đến, không thì giờ dự kiến. */
      stopTimes: (stop: TripStopExecution, eta?: StopEta) => {
        const appointment = appointmentOf(stop);
        const parts: Array<[key: string, value?: string | null]> = stop.arrivedAt
          ? [["arrived", stop.arrivedAt], ["departed", stop.departedAt], ["appointment", appointment]]
          : [["eta", eta?.eta], ["appointment", appointment]];
        return parts
          .flatMap(([key, value]) => (value ? [t(`tripDetail.stops.${key}`, { time: clock(value) })] : []))
          .join(", ");
      },
      tag: ({ situation, state, trip, truck }: FleetVehicle): { label: string; tone: StatusTone } => {
        if (situation.lateMinutes !== null) {
          return { label: t("fleetMap.tag.late", { duration: formatTripDuration(situation.lateMinutes, t) }), tone: "error" };
        }
        if (situation.nextEta?.eta) return { label: t("fleetMap.tag.onTime"), tone: "processing" };
        return trip
          ? { label: getTripStatusLabel(trip.status, t), tone: statusTone(trip.status, "trips") }
          : { label: t(`fleetMap.tag.${state}`), tone: statusTone(truck.status, "trucks") };
      },
      tons: ({ truck }: FleetVehicle) =>
        truck.vehicleCapacity ? t("fleetMap.list.tons", { tons: number(truck.vehicleCapacity / 1000, 1) }) : null,
    };
  }, [i18n, t]);
};
