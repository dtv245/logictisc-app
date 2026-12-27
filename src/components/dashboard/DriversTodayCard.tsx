/** Tài xế hôm nay: ai đang chạy, ai đã vào ca, ai chưa. */
import { Table, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { OverviewCard } from "@/components/dashboard/OverviewCard";
import { StatusTag } from "@/components/ui/StatusTag";
import { driverProfileRoutes } from "@/constants/driverProfileRoutes";
import { recordPath, routes } from "@/constants/routes";
import { useOverviewFormat } from "@/hooks/dashboard/useOverviewFormat";
import type { CardState } from "@/types/dashboard/overview.types";
import type { StatusTone } from "@/types/status.types";
import { hasCheckedIn, type DriverDay, type DriverDayState } from "@/utils/dashboard/today";
import { EMPTY_VALUE_PLACEHOLDER } from "@/utils/formatters/display";

const SHOWN_DRIVERS = 8;

const STATE_TONES: Record<DriverDayState, StatusTone> = {
  absent: "neutral",
  finished: "neutral",
  inShift: "success",
  onBreak: "warning",
  onTrip: "processing",
};

interface DriversTodayCardProps {
  /** Người chỉ xem được chấm công thì tên tài xế không phải là link. */
  canOpenDrivers: boolean;
  drivers: readonly DriverDay[];
  state: CardState;
  total: number;
}

export const DriversTodayCard = ({ canOpenDrivers, drivers, state, total }: DriversTodayCardProps) => {
  const { t } = useTranslation();
  const { clock, duration } = useOverviewFormat();
  const text = (key: string, values?: Record<string, unknown>) => t(`overview.drivers.${key}`, values);
  const muted = (value: string) => <Typography.Text type="secondary">{value}</Typography.Text>;

  const columns: ColumnsType<DriverDay> = [
    {
      key: "name",
      render: (_, { row }) => {
        const name = row.driverName ?? EMPTY_VALUE_PLACEHOLDER;
        return canOpenDrivers ? <Link to={recordPath(routes.resources.drivers.show, row.driverId)}>{name}</Link> : name;
      },
      title: text("name"),
    },
    {
      key: "status",
      render: (_, driver) => <StatusTag label={text(`states.${driver.state}`)} tone={STATE_TONES[driver.state]} />,
      title: text("status"),
    },
    {
      key: "checkIn",
      render: (_, driver) => {
        const { activeShiftCheckInAt } = driver.row;
        if (activeShiftCheckInAt) return clock(activeShiftCheckInAt);
        // Ca đã kết thúc: API tổng hợp không trả giờ vào của ca đó.
        return muted(hasCheckedIn(driver) ? EMPTY_VALUE_PLACEHOLDER : text("notIn"));
      },
      title: text("checkIn"),
    },
    {
      align: "right",
      key: "hours",
      render: (_, { row }) => (row.totalNetWorkMinutes > 0 ? duration(row.totalNetWorkMinutes) : muted(EMPTY_VALUE_PLACEHOLDER)),
      title: text("hours"),
    },
    {
      key: "trip",
      render: (_, { vehicle }) =>
        vehicle?.trip ? (
          <Link to={recordPath(routes.resources.trips.show, String(vehicle.trip.id))}>{vehicle.trip.number}</Link>
        ) : muted(text("noTrip")),
      title: text("trip"),
    },
  ];

  return (
    <OverviewCard
      empty={text("empty")}
      extra={
        <>
          {drivers.length > 0 && drivers.length === total ? (
            <Typography.Text type="secondary">
              {text("checkedIn", { count: drivers.filter(hasCheckedIn).length, total })}
            </Typography.Text>
          ) : null}
          <Link to={driverProfileRoutes.attendance}>{text("attendance")}</Link>
        </>
      }
      isEmpty={drivers.length === 0}
      isFlush
      size="two-thirds"
      state={state}
      title={text("title")}
    >
      <Table<DriverDay>
        columns={columns}
        dataSource={drivers.slice(0, SHOWN_DRIVERS)}
        pagination={false}
        rowKey={({ row }) => row.driverId}
        scroll={{ x: "max-content" }}
        size="middle"
      />
    </OverviewCard>
  );
};
