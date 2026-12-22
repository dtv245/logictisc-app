/**
 * Điểm dừng của chuyến theo thứ tự backend (GET /api/trips/{id}/stops).
 * Thao tác đến/bắt đầu/hoàn thành/rời điểm dùng lại TripStopActions và chỉ hiện khi có quyền.
 * ETA từng điểm lấy từ GET /api/trips/{id}/eta. Đổi thứ tự lưu bằng PUT /api/trips/{id}/stops/order:
 * điểm đã bắt đầu bị khóa, điểm lấy phải trước điểm giao của cùng Load (kiểm tra trước ở client, backend kiểm lại).
 */
import { ArrowDownOutlined, ArrowUpOutlined, LockOutlined, OrderedListOutlined } from "@ant-design/icons";
import { Alert, Button, Card, Space, Table, Tag, Tooltip, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { TripStopActions } from "@/components/trips/show/TripStopActions";
import type { TripStopAction } from "@/hooks/trips/useTripStopActions";
import type { TripEtaView } from "@/types/trips/tripPlanning.types";
import type { TripStopExecution } from "@/types/trips/trips.types";
import { formatDateTime } from "@/utils/formatters/dateTime";
import { isLockedStop, moveStop, pickupAfterDeliveryLoads, sameOrder } from "@/utils/trips/stopReorder";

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
  /** ETA của chuyến; null/undefined = chưa có (cột hiện "—"). */
  eta?: TripEtaView | null;
  etaLoading?: boolean;
  /** Có quyền và chuyến còn mở: hiện nút "Sắp xếp lại". */
  canReorder?: boolean;
  isSavingOrder?: boolean;
  /** Trả true khi lưu thành công để thoát chế độ sắp xếp. */
  onSaveOrder?: (stopIds: string[]) => Promise<boolean>;
  extra?: ReactNode;
}

const time = (value?: string | null) => (value ? formatDateTime(value) : "—");

export function LoadTripStopsTable({
  loadId, stops, canExecute, isSubmitting, onTransition, eta, etaLoading, canReorder, isSavingOrder, onSaveOrder, extra,
}: LoadTripStopsTableProps) {
  const { t } = useTranslation();
  const ordered = useMemo(() => [...stops].sort((a, b) => a.order - b.order), [stops]);
  const [draft, setDraft] = useState<TripStopExecution[] | null>(null);
  const rows = draft ?? ordered;
  const invalidLoads = draft ? pickupAfterDeliveryLoads(draft) : [];
  const etaByStop = useMemo(() => new Map((eta?.stops ?? []).map((item) => [item.stopId, item])), [eta]);

  const move = (index: number, direction: -1 | 1) => {
    const next = moveStop(rows, index, direction);
    if (next) setDraft(next);
  };
  const save = async () => {
    if (!draft || !onSaveOrder) return;
    if (await onSaveOrder(draft.map((stop) => stop.id))) setDraft(null);
  };

  const reorderColumn: ColumnsType<TripStopExecution> = draft ? [{
    title: "", key: "move", width: 96, fixed: "left",
    render: (_: unknown, stop: TripStopExecution, index: number) => (isLockedStop(stop)
      ? <Tooltip title={t("loadShow.planning.locked")}><LockOutlined aria-label={t("loadShow.planning.locked")} /></Tooltip>
      : (
        <Space size={2}>
          <Button size="small" type="text" icon={<ArrowUpOutlined />} aria-label={t("loadShow.planning.moveUp")}
            disabled={!moveStop(rows, index, -1)} onClick={() => move(index, -1)} data-testid={`stop-move-up-${index}`} />
          <Button size="small" type="text" icon={<ArrowDownOutlined />} aria-label={t("loadShow.planning.moveDown")}
            disabled={!moveStop(rows, index, 1)} onClick={() => move(index, 1)} data-testid={`stop-move-down-${index}`} />
        </Space>
      )),
  }] : [];

  const columns: ColumnsType<TripStopExecution> = [
    ...reorderColumn,
    { title: t("loadShow.dispatch.columns.order"), key: "order", width: 60, fixed: "left",
      render: (_: unknown, stop: TripStopExecution, index: number) => (draft ? index + 1 : stop.order) },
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
    { title: t("loadShow.eta.column"), key: "eta",
      render: (_, stop) => {
        const item = etaByStop.get(stop.id);
        if (!item) return etaLoading ? <Typography.Text type="secondary">…</Typography.Text> : "—";
        if (!item.eta) return <Typography.Text type="secondary">{t(`loadShow.eta.sources.${item.etaSource}`, { defaultValue: item.etaSource })}</Typography.Text>;
        return (
          <Space direction="vertical" size={0}>
            <span>{time(item.eta)}</span>
            <Space size={4} wrap>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {t(`loadShow.eta.sources.${item.etaSource}`, { defaultValue: item.etaSource })}
              </Typography.Text>
              {item.lateMinutes != null && item.lateMinutes > 0 && <Tag color="error">{t("loadShow.eta.late", { minutes: item.lateMinutes })}</Tag>}
            </Space>
          </Space>
        );
      } },
    { title: t("loadShow.dispatch.columns.arrived"), dataIndex: "arrivedAt", key: "arrivedAt", render: time },
    { title: t("loadShow.dispatch.columns.serviceStarted"), dataIndex: "serviceStartedAt", key: "serviceStartedAt", render: time },
    { title: t("loadShow.dispatch.columns.serviceCompleted"), dataIndex: "serviceCompletedAt", key: "serviceCompletedAt", render: time },
    { title: t("loadShow.dispatch.columns.departed"), dataIndex: "departedAt", key: "departedAt", render: time },
    { title: t("loadShow.dispatch.columns.dwell"), dataIndex: "dwellMinutes", key: "dwellMinutes",
      render: (minutes?: number | null) => (minutes != null ? t("loadShow.dispatch.minutes", { count: minutes }) : "—") },
    { title: t("loadShow.dispatch.columns.status"), dataIndex: "status", key: "status",
      render: (status: string) => <Tag color={STATUS_COLORS[(status ?? "").toUpperCase()] ?? "default"}>{status}</Tag> },
    ...(canExecute && !draft ? [{
      title: t("loadShow.dispatch.columns.actions"), key: "actions", fixed: "right" as const,
      render: (_: unknown, stop: TripStopExecution) => (
        <TripStopActions stop={stop} canExecute={canExecute} isSubmitting={isSubmitting} onTransition={onTransition} />
      ),
    }] : []),
  ];

  return (
    <Card
      title={t("loadShow.dispatch.stops")}
      data-testid="load-trip-stops"
      extra={draft ? (
        <Space wrap>
          <Button onClick={() => setDraft(null)} disabled={isSavingOrder}>{t("loadShow.planning.cancel")}</Button>
          <Button type="primary" loading={isSavingOrder} disabled={sameOrder(draft, ordered) || invalidLoads.length > 0}
            onClick={() => void save()} data-testid="stop-order-save">
            {t("loadShow.planning.saveOrder")}
          </Button>
        </Space>
      ) : (
        <Space wrap>
          {extra}
          {canReorder && onSaveOrder && ordered.length > 1 && (
            <Button icon={<OrderedListOutlined />} onClick={() => setDraft(ordered)} data-testid="stop-reorder">
              {t("loadShow.planning.reorder")}
            </Button>
          )}
        </Space>
      )}
    >
      {draft && <Alert type="info" showIcon style={{ marginBottom: 12 }} message={t("loadShow.planning.reorderHint")} />}
      {invalidLoads.length > 0 && (
        <Alert type="error" showIcon style={{ marginBottom: 12 }} message={t("loadShow.planning.pickupAfterDelivery")} data-testid="stop-order-invalid" />
      )}
      {eta && eta.limitations.length > 0 && !draft && (
        <Alert type="warning" showIcon style={{ marginBottom: 12 }} data-testid="trip-eta-limitations"
          message={eta.limitations.map((code) => t(`loadShow.eta.limitations.${code}`, { defaultValue: code })).join(" · ")} />
      )}
      <Table
        rowKey="id"
        size="small"
        columns={columns}
        dataSource={rows}
        pagination={false}
        scroll={{ x: "max-content" }}
        locale={{ emptyText: t("loadShow.dispatch.stopsEmpty") }}
        rowClassName={(stop) => (stop.loadId === loadId ? "load-trip-stops__own" : "")}
      />
    </Card>
  );
}
