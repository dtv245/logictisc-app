/** Bảng chuyến của tài xế, dùng cho tab Tổng quan (vài chuyến gần nhất) và tab Chuyến. */
import { Table, type TableColumnsType } from "antd";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { StatusTag } from "@/components/ui/StatusTag";
import { recordPath, routes } from "@/constants/routes";
import { useDriverFormat } from "@/hooks/drivers/useDriverFormat";
import type { Trip } from "@/types/trips/trip.types";
import { tripMinutes } from "@/utils/drivers/driverTrips";
import { displayValue } from "@/utils/formatters/display";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { statusTone } from "@/utils/status/statusTone";
import { formatTripKm, getTripStatusLabel, plannedTripMiles } from "@/utils/trips/tripDisplay";

interface DriverTripsTableProps {
  empty: string;
  trips: readonly Trip[];
}

export const DriverTripsTable = ({ empty, trips }: DriverTripsTableProps) => {
  const { i18n, t } = useTranslation();
  const { date, duration } = useDriverFormat();
  const locale = toIntlLocale(i18n.language);
  const title = (key: string) => t(`driverProfile.trips.columns.${key}`);

  const columns: TableColumnsType<Trip> = [
    {
      key: "number",
      title: title("trip"),
      render: (_, trip) => (
        <Link className="table-number-link" to={recordPath(routes.resources.trips.show, String(trip.id))}>
          {displayValue(trip.number)}
        </Link>
      ),
    },
    { key: "name", title: title("name"), render: (_, trip) => displayValue(trip.name) },
    {
      key: "date",
      title: title("date"),
      render: (_, { completedAt, dispatchedAt }) => date(dispatchedAt ?? completedAt ?? ""),
    },
    {
      align: "right",
      key: "distance",
      title: title("distance"),
      render: (_, trip) => formatTripKm(trip.actualDistanceMiles ?? plannedTripMiles(trip), locale),
    },
    {
      align: "right",
      key: "duration",
      title: title("duration"),
      render: (_, trip) => {
        const minutes = tripMinutes(trip);
        return minutes === null ? "—" : duration(minutes);
      },
    },
    {
      key: "status",
      title: title("status"),
      render: (_, { status }) => <StatusTag label={getTripStatusLabel(status, t)} tone={statusTone(status, "trips")} />,
    },
  ];

  return (
    <Table<Trip>
      columns={columns}
      dataSource={[...trips]}
      locale={{ emptyText: empty }}
      pagination={false}
      rowKey="id"
      scroll={{ x: "max-content" }}
      size="middle"
    />
  );
};
