/** Bảng chuyến hôm nay: chuyến trễ đứng đầu, kèm điểm kế tiếp, giờ dự kiến so với giờ hẹn và mức đầy tải. */
import { Progress, Table, theme, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";

import { OverviewCard } from "@/components/dashboard/OverviewCard";
import { StatusTag } from "@/components/ui/StatusTag";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { recordPath, routes } from "@/constants/routes";
import { useOverviewFormat } from "@/hooks/dashboard/useOverviewFormat";
import type { CardState, TodayTrip } from "@/types/dashboard/overview.types";
import type { Load } from "@/types/loads/load.types";
import type { FleetRoute, FleetVehicle } from "@/types/tms-flow/fleet.types";
import { EMPTY_VALUE_PLACEHOLDER } from "@/utils/formatters/display";
import { lbsToKg, milesToKm } from "@/utils/loads/loadUnits";
import { isStatus } from "@/utils/status/statusMatch";
import { isDarkTheme } from "@/utils/status/statusPalette";
import { statusTone } from "@/utils/status/statusTone";
import { loadIdsOnBoard } from "@/utils/tms-flow/fleet";
import { fleetColor } from "@/utils/tms-flow/fleetPalette";
import { getTripStatusLabel } from "@/utils/trips/tripDisplay";

interface TodayTripsCardProps {
  loads: ReadonlyMap<string, Load>;
  /** Đường đi của từng xe, khoá theo mã xe. */
  routes: ReadonlyMap<string, FleetRoute>;
  state: CardState;
  trips: readonly TodayTrip[];
  vehicles: readonly FleetVehicle[];
}

const tripPath = ({ trip }: TodayTrip) => recordPath(routes.resources.trips.show, String(trip.id));

const loadsOf = ({ stops }: TodayTrip, loads: ReadonlyMap<string, Load>): Load[] =>
  [...new Set(stops.map(({ loadId }) => loadId))].flatMap((id) => {
    const load = id ? loads.get(id) : undefined;
    return load ? [load] : [];
  });

/** Khối lượng đang trên xe, hoặc sẽ chở khi chuyến chưa bắt đầu; để trống khi có đơn chưa biết khối lượng. */
const cargoKg = (item: TodayTrip, loads: ReadonlyMap<string, Load>): number | null => {
  const { situation, stops } = item;
  const ids = situation.doneCount === 0
    ? new Set(stops.flatMap(({ loadId }) => (loadId ? [loadId] : [])))
    : loadIdsOnBoard(stops);
  if (stops.length === 0) return null;
  let total = 0;
  for (const id of ids) {
    const weight = loads.get(id)?.weightLbs;
    if (!weight) return null;
    total += lbsToKg(Number(weight));
  }
  return total;
};

export const TodayTripsCard = ({ loads, routes: fleetRoutes, state, trips, vehicles }: TodayTripsCardProps) => {
  const { t } = useTranslation();
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const { clock, duration, number, stopName, stopPlace, stopTime } = useOverviewFormat();
  const text = (key: string, values?: Record<string, unknown>) => t(`overview.trips.${key}`, values);
  const isDark = isDarkTheme(token);
  const planned = trips.filter(({ trip }) => isStatus(trip.status, "planned")).length;
  const vehicleOf = ({ trip }: TodayTrip) => vehicles.find(({ truck }) => truck.id === trip.truckId);

  const columns: ColumnsType<TodayTrip> = [
    {
      key: "trip",
      render: (_, item) => (
        <TwoLineCell
          main={<Link to={tripPath(item)}>{item.trip.number}</Link>}
          sub={loadsOf(item, loads).map((load) => load.number).join(", ")}
        />
      ),
      title: text("trip"),
    },
    {
      key: "truck",
      render: (_, item) => {
        const vehicle = vehicleOf(item);
        return (
          <TwoLineCell
            main={vehicle?.plate ?? item.trip.truckNumber ?? text("noTruck")}
            sub={vehicle?.truck.mainDriverName}
          />
        );
      },
      title: text("truck"),
    },
    {
      key: "route",
      render: (_, { stops, trip }) => {
        const from = stops[0] && stopPlace(stops[0]);
        const to = stops.length > 1 ? stopPlace(stops[stops.length - 1]) : "";
        const leftAt = stops[0]?.departedAt ?? trip.dispatchedAt;
        return (
          <TwoLineCell
            main={from && to ? text("routeValue", { from, to }) : trip.name}
            sub={leftAt ? text("left", { time: clock(leftAt) }) : text("notLeft")}
          />
        );
      },
      title: text("route"),
    },
    {
      key: "done",
      render: (_, { situation, stops }) =>
        stops.length === 0 ? EMPTY_VALUE_PLACEHOLDER : (
          <Progress
            aria-label={text("done")}
            format={() => `${situation.doneCount}/${stops.length}`}
            percent={(situation.doneCount / stops.length) * 100}
            size="small"
            strokeColor={situation.lateMinutes === null ? undefined : fleetColor("late", isDark)}
          />
        ),
      title: text("done"),
      width: 124,
    },
    {
      key: "next",
      render: (_, { situation: { nextStop } }) => (nextStop ? stopName(nextStop) : EMPTY_VALUE_PLACEHOLDER),
      title: text("next"),
    },
    {
      key: "eta",
      render: (_, { situation: { lateMinutes, nextEta, nextStop } }) => {
        const appointment = nextStop && stopTime(nextStop);
        return (
          <TwoLineCell
            main={
              <Typography.Text strong type={lateMinutes === null ? undefined : "danger"}>
                {nextEta?.eta ? clock(nextEta.eta) : EMPTY_VALUE_PLACEHOLDER}
              </Typography.Text>
            }
            sub={appointment ? text("due", { time: appointment }) : null}
          />
        );
      },
      title: text("eta"),
    },
    {
      align: "right",
      key: "km",
      render: (_, item) => {
        const vehicle = vehicleOf(item);
        const route = vehicle?.trip?.id === item.trip.id ? fleetRoutes.get(vehicle.truck.id) : undefined;
        const planMiles = item.trip.plannedDistanceMiles ?? item.trip.totalDistance;
        const total = route?.totalKm ?? (planMiles ? milesToKm(planMiles) : null);
        const known = item.situation.doneCount === 0 ? 0 : null;
        const done = route?.totalKm && route.remainingKm !== null ? route.totalKm - route.remainingKm : known;
        return (
          <TwoLineCell
            main={done === null ? EMPTY_VALUE_PLACEHOLDER : number(done)}
            sub={total ? text("kmOf", { km: number(total) }) : null}
          />
        );
      },
      title: text("km"),
    },
    {
      align: "right",
      key: "cargo",
      render: (_, item) => {
        const weight = cargoKg(item, loads);
        const capacity = vehicleOf(item)?.truck.vehicleCapacity;
        return (
          <TwoLineCell
            main={weight === null ? EMPTY_VALUE_PLACEHOLDER : `${number(weight)} kg`}
            sub={weight !== null && capacity ? text("cargoShare", { percent: Math.round((weight / capacity) * 100) }) : null}
          />
        );
      },
      title: text("cargo"),
    },
    {
      key: "status",
      render: (_, { situation: { lateMinutes }, trip }) => (
        <div className="overview-tags">
          <StatusTag label={getTripStatusLabel(trip.status, t)} tone={statusTone(trip.status, "trips")} />
          {lateMinutes === null ? null : (
            <StatusTag label={t("fleetMap.tag.late", { duration: duration(lateMinutes) })} tone="error" />
          )}
        </div>
      ),
      title: text("status"),
    },
  ];

  return (
    <OverviewCard
      empty={text("empty")}
      extra={
        <>
          {trips.length > 0 ? (
            <Typography.Text type="secondary">
              {t("overview.kpi.tripsSub", { planned, running: trips.length - planned })}
            </Typography.Text>
          ) : null}
          <Link to={routes.resources.trips.list}>{text("all")}</Link>
        </>
      }
      isEmpty={trips.length === 0}
      isFlush
      size="full"
      state={state}
      title={text("title")}
    >
      <Table<TodayTrip>
        columns={columns}
        dataSource={[...trips]}
        onRow={(item) => ({
          className: "overview-clickable",
          onClick: (event) => {
            // Bấm vào link thì để link tự xử lý, kể cả mở tab mới.
            if (!(event.target as HTMLElement).closest("a")) navigate(tripPath(item));
          },
        })}
        pagination={false}
        rowKey={({ trip }) => String(trip.id)}
        scroll={{ x: "max-content" }}
        size="middle"
      />
    </OverviewCard>
  );
};
