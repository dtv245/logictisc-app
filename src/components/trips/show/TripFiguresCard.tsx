/** Số liệu chuyến. Số nào backend chưa ghi thì để dấu gạch, không ước tính thay. */
import { Card, Descriptions } from "antd";
import { useTranslation } from "react-i18next";

import type { TripDetailState } from "@/hooks/trips/useTripDetail";
import type { Trip } from "@/types/trips/trip.types";
import { formatDateTime } from "@/utils/formatters/dateTime";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { cubicFeetToCubicMeters } from "@/utils/loads/loadUnits";
import { isStatus } from "@/utils/status/statusMatch";
import { arrangeTripCargo } from "@/utils/trips/tripCargo";
import { formatTripDistanceKm, formatTripDuration, plannedTripMiles } from "@/utils/trips/tripDisplay";

interface TripFiguresCardProps {
  detail: Pick<TripDetailState, "etas" | "loads" | "stops" | "truck">;
  trip: Trip;
}

export const TripFiguresCard = ({ detail, trip }: TripFiguresCardProps) => {
  const { i18n, t } = useTranslation();
  const locale = toIntlLocale(i18n.language);
  const text = (key: string) => t(`tripDetail.figures.${key}`);
  const km = (miles?: number | null) => formatTripDistanceKm(miles, locale);
  const time = (value?: string | null) => formatDateTime(value, { locale });
  const number = (value: number, digits: number) =>
    value.toLocaleString(locale, { maximumFractionDigits: digits });

  const dwell = detail.stops.reduce((sum, stop) => sum + Math.max(0, stop.dwellMinutes ?? 0), 0);
  const { totalKg } = arrangeTripCargo(detail.loads, detail.stops);
  const capacityKg = detail.truck?.vehicleCapacity ?? 0;
  const volumeM3 = cubicFeetToCubicMeters(
    detail.loads.reduce((sum, load) => sum + Number(load.volumeCuft ?? 0), 0),
  );
  const lastEta = detail.etas.at(-1)?.eta;

  const weight = () => {
    if (totalKg === 0) return "—";
    if (capacityKg === 0) return `${number(totalKg, 0)} kg`;
    return t("tripDetail.figures.weightOf", {
      weight: number(totalKg, 0),
      capacity: `${number(capacityKg, 0)} kg`,
      percent: number((totalKg / capacityKg) * 100, 0),
    });
  };

  const rows: Array<[string, string]> = [
    ["planned", km(plannedTripMiles(trip))],
    ["actual", km(trip.actualDistanceMiles)],
    ["loaded", km(trip.loadedMiles)],
    ["empty", km(trip.emptyMiles)],
    [
      "dispatched",
      !trip.dispatchedAt && isStatus(trip.status, "planned") ? text("notDispatched") : time(trip.dispatchedAt),
    ],
    ...(lastEta ? ([["eta", time(lastEta)]] satisfies Array<[string, string]>) : []),
    ...(trip.completedAt ? ([["completed", time(trip.completedAt)]] satisfies Array<[string, string]>) : []),
    ...(trip.cancelledAt ? ([["cancelled", time(trip.cancelledAt)]] satisfies Array<[string, string]>) : []),
    ["dwell", dwell > 0 ? formatTripDuration(dwell, t) : "—"],
    ["weight", weight()],
    ["volume", volumeM3 > 0 ? `${number(volumeM3, 1)} m³` : "—"],
  ];

  return (
    <Card data-testid="trip-figures" title={text("title")}>
      <Descriptions
        column={1}
        items={rows.map(([key, children]) => ({ key, label: text(key), children }))}
        size="small"
      />
    </Card>
  );
};
