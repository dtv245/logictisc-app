/**
 * Điểm dừng của chuyến theo thứ tự backend (GET /api/trips/{id}/stops).
 * Thao tác đến/bắt đầu/hoàn thành/rời điểm dùng lại TripStopActions và chỉ hiện khi có quyền.
 * Không có chức năng đổi thứ tự: backend chưa có endpoint lưu thứ tự (route-preview chỉ xem trước).
 */
import { Card, Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useTranslation } from "react-i18next";

import { TripStopActions } from "@/components/trips/TripStopActions";
import type { TripStopAction } from "@/hooks/trips/useTripStopActions";
import type { TripStopExecution } from "@/types/trips/trips.types";
import { formatDateTime } from "@/utils/formatters/dateTime";

const STATUS_COLORS: Record<string, string> = {
  PENDING: "default",
  EN_ROUTE: "processing",
  ARRIVED: "blue",
  SERVICE_STARTED: "cyan",
  SERVICE_COMPLETED: "green",
  DEPARTED: "success",
};

export interface LoadTripStopsTableProps {
  loadId: string;
  stops: TripStopExecution[];
  canExecute: boolean;
  isSubmitting: boolean;
  onTransition: (action: TripStopAction, stopId: string) => Promise<boolean>;
}

const time = (value?: string | null) => (value ? formatDateTime(value) : "—");

export function LoadTripStopsTable({ loadId, stops, canExecute, isSubmitting, onTransition }: LoadTripStopsTableProps) {
  const { t } = useTranslation();
  const ordered = [...stops].sort((a, b) => a.order - b.order);

  const columns: ColumnsType<TripStopExecution> = [
    { title: t("loadShow.dispatch.columns.order"), dataIndex: "order", key: "order", width: 60, fixed: "left" },
    { title: t("loadShow.dispatch.columns.type"), dataIndex: "type", key: "type",
      render: (type: string) => t(`loadShow.dispatch.stopTypes.${(type ?? "").toLowerCase()}`, { defaultValue: type }) },
    { title: t("loadShow.dispatch.columns.load"), dataIndex: "loadId", key: "loadId",
      render: (id?: string | null) => (id === loadId
        ? <Tag color="blue">{t("loadShow.dispatch.thisLoad")}</Tag>
        : <Typography.Text type="secondary">{id ? t("loadShow.dispatch.otherLoad") : "—"}</Typography.Text>) },
    { title: t("loadShow.dispatch.columns.address"), key: "address", ellipsis: true,
      render: (_, stop) => [stop.addressLine1, stop.addressLine2, stop.addressCity, stop.addressState].filter(Boolean).join(", ") || "—" },
    { title: t("loadShow.dispatch.columns.appointment"), key: "appointment",
      render: (_, stop) => (stop.appointmentStart || stop.appointmentEnd
        ? `${time(stop.appointmentStart)} – ${time(stop.appointmentEnd)}` : "—") },
    { title: t("loadShow.dispatch.columns.arrived"), dataIndex: "arrivedAt", key: "arrivedAt", render: time },
    { title: t("loadShow.dispatch.columns.serviceStarted"), dataIndex: "serviceStartedAt", key: "serviceStartedAt", render: time },
    { title: t("loadShow.dispatch.columns.serviceCompleted"), dataIndex: "serviceCompletedAt", key: "serviceCompletedAt", render: time },
    { title: t("loadShow.dispatch.columns.departed"), dataIndex: "departedAt", key: "departedAt", render: time },
    { title: t("loadShow.dispatch.columns.dwell"), dataIndex: "dwellMinutes", key: "dwellMinutes",
      render: (minutes?: number | null) => (minutes != null ? t("loadShow.dispatch.minutes", { count: minutes }) : "—") },
    { title: t("loadShow.dispatch.columns.status"), dataIndex: "status", key: "status",
      render: (status: string) => <Tag color={STATUS_COLORS[(status ?? "").toUpperCase()] ?? "default"}>{status}</Tag> },
    ...(canExecute ? [{
      title: t("loadShow.dispatch.columns.actions"), key: "actions", fixed: "right" as const,
      render: (_: unknown, stop: TripStopExecution) => (
        <TripStopActions stop={stop} canExecute={canExecute} isSubmitting={isSubmitting} onTransition={onTransition} />
      ),
    }] : []),
  ];

  return (
    <Card title={t("loadShow.dispatch.stops")} data-testid="load-trip-stops">
      <Table
        rowKey="id"
        size="small"
        columns={columns}
        dataSource={ordered}
        pagination={false}
        scroll={{ x: "max-content" }}
        locale={{ emptyText: t("loadShow.dispatch.stopsEmpty") }}
        rowClassName={(stop) => (stop.loadId === loadId ? "load-trip-stops__own" : "")}
      />
    </Card>
  );
}
