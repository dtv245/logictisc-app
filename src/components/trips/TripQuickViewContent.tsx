/** Nội dung ngăn xem nhanh của một chuyến đã tải xong. */
import { Descriptions, Flex, Typography } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { TripRouteMapPanel } from "@/components/trips/show/TripRouteMapPanel";
import type { TripSituationState } from "@/hooks/trips/useTripSituation";
import type { Trip } from "@/types/trips/trip.types";
import { formatDateTime } from "@/utils/formatters/dateTime";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { telHref } from "@/utils/formatters/phone";
import { isStatus } from "@/utils/status/statusMatch";
import {
  formatStopAddress,
  formatTripDistanceKm,
  getStopTypeMeta,
  isClosedTripStatus,
  plannedTripMiles,
} from "@/utils/trips/tripDisplay";

type Row = [key: string, label: string, value: ReactNode];

const Section = ({ rows, title }: { rows: Row[]; title: string }) => (
  <Descriptions
    className="resource-detail-view"
    column={1}
    items={rows.map(([key, label, children]) => ({ key, label, children }))}
    size="small"
    title={title}
  />
);

interface TripQuickViewContentProps {
  situation: TripSituationState;
  trip: Trip;
}

export const TripQuickViewContent = ({ situation, trip }: TripQuickViewContentProps) => {
  const { i18n, t } = useTranslation();
  const locale = toIntlLocale(i18n.language);
  const time = (value?: string | null) => formatDateTime(value, { locale });
  const text = (key: string) => t(`tripList.quickView.${key}`);
  const loading = t("asyncState.loading");
  const { doneCount, driver, driversQuery, etaQuery, nextEta, nextStop, stops, stopsQuery } = situation;

  const progress: Row = [
    "progress",
    text("progress"),
    t("tripList.quickView.progressValue", { done: doneCount, total: stops.length }),
  ];

  const nextStopRows = (): Row[] => {
    if (stopsQuery.isLoading) return [["stop", text("stop"), loading]];
    if (stopsQuery.isError) return [["stop", text("stop"), text("stopsError")]];
    if (stops.length === 0) return [["stop", text("stop"), text("noStops")]];
    if (!nextStop) return [["stop", text("stop"), text("allStopsDone")], progress];

    const appointment = nextStop.appointmentEnd ?? nextStop.appointmentStart;
    return [
      ["stop", text("stop"), getStopTypeMeta(nextStop.type, t).label],
      ["address", text("address"), formatStopAddress(nextStop) || "—"],
      [
        "eta",
        text("eta"),
        etaQuery.isLoading ? (
          loading
        ) : nextEta?.eta ? (
          <Typography.Text strong type={situation.lateMinutes === null ? undefined : "danger"}>
            {time(nextEta.eta)}
          </Typography.Text>
        ) : (
          text("etaError")
        ),
      ],
      ["appointment", text("appointment"), time(appointment)],
      progress,
    ];
  };

  const driverText = () => {
    if (driversQuery.isLoading) return loading;
    if (driversQuery.isError) return text("driversError");
    const names = [driver.main, ...driver.others].flatMap((item) => (item ? [item.driverName] : []));
    return names.join(", ") || text("noDriver");
  };

  const plannedMiles = plannedTripMiles(trip);
  const planned = formatTripDistanceKm(plannedMiles, locale);
  // Chỉ có nghĩa khi xe đang chạy và backend đã ghi số km đã chạy.
  const remainingMiles =
    plannedMiles != null && trip.actualDistanceMiles != null && !isClosedTripStatus(trip.status)
      ? Math.max(0, Number(plannedMiles) - Number(trip.actualDistanceMiles))
      : null;
  const journeyRows: Row[] = [
    [
      "distance",
      text("distance"),
      trip.actualDistanceMiles == null
        ? planned
        : t("tripList.quickView.distanceValue", {
            actual: formatTripDistanceKm(trip.actualDistanceMiles, locale),
            planned,
          }),
    ],
    ...(remainingMiles === null
      ? []
      : [["remaining", text("remaining"), formatTripDistanceKm(remainingMiles, locale)] satisfies Row]),
    ["empty", text("emptyDistance"), formatTripDistanceKm(trip.emptyMiles, locale)],
    [
      "dispatched",
      text("dispatched"),
      !trip.dispatchedAt && isStatus(trip.status, "planned")
        ? text("notDispatched")
        : time(trip.dispatchedAt),
    ],
    ...(trip.completedAt
      ? [["completed", text("completed"), time(trip.completedAt)] satisfies Row]
      : []),
  ];

  return (
    <Flex gap={24} vertical>
      <TripRouteMapPanel compact trip={trip} />
      <div>
        <Section rows={nextStopRows()} title={text("nextStop")} />
        {situation.etaLimitations.length > 0 ? (
          <Typography.Text style={{ display: "block", fontSize: 12, marginTop: 8 }} type="secondary">
            {situation.etaLimitations
              .map((code) => t(`loadDetail.eta.limitations.${code}`, { defaultValue: code }))
              .join(" · ")}
          </Typography.Text>
        ) : null}
      </div>
      <Section
        rows={[
          ["truck", text("truck"), trip.truckNumber?.trim() || text("noTruck")],
          ["driver", text("driver"), driverText()],
          ...(driver.phone
            ? [["phone", text("phone"), <Typography.Link href={telHref(driver.phone)} key="phone">{driver.phone}</Typography.Link>] satisfies Row]
            : []),
        ]}
        title={text("vehicle")}
      />
      <Section rows={journeyRows} title={text("journey")} />
    </Flex>
  );
};
