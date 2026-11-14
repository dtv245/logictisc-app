import { Show, TextField } from "@refinedev/antd";
import { useShow } from "@refinedev/core";
import { Alert, Button, Card, Descriptions, Space, Tabs, Tag } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { formatDateTime } from "@/formatters/dateTime";
import { StatusTag } from "@/components/StatusTag";
import { statusTone } from "@/components/statusTone";
import { TmsContextBar } from "@/components/tms-flow/TmsContextBar";
import { TripDriverAssignments } from "@/features/trips/components/TripDriverAssignments";
import { TripDetailHeader } from "@/features/trips/components/redesign/TripDetailHeader";
import { TripOverviewPanel } from "@/features/trips/components/redesign/TripOverviewPanel";
import { TripStopsTimeline } from "@/features/trips/components/TripStopsTimeline";
import { useTmsContext } from "@/hooks/tms-flow/useTmsContext";
import type { ApiError } from "@/types/api.types";
import type { Trip } from "@/types/trips/trip.types";
import "@/features/loads/components/redesign/ShipmentDetail.scss";

export const TripShow = () => {
  const { t } = useTranslation();
  const { queryResult } = useShow<Trip, ApiError>({ resource: "trips" });
  const tms = useTmsContext();
  const [activeTab, setActiveTab] = useState<string>("overview");

  const trip = queryResult.data?.data;
  const tripId = trip?.id ? String(trip.id) : "";
  // Trạng thái chỉ hỗ trợ completedAt khi đã completed. Giữ nguyên dữ liệu
  // backend nhưng cảnh báo rõ thay vì ẩn timestamp hoặc coi là bình thường.
  const completedAtInconsistent = Boolean(
    trip?.completedAt && trip.status?.toLowerCase() !== "completed",
  );

  if (queryResult.isError) {
    return (
      <Alert
        action={
          <Button onClick={() => void queryResult.refetch()} size="small">
            {t("actions.retry")}
          </Button>
        }
        description={queryResult.error?.message}
        message={t("crud.loadError")}
        showIcon
        type="error"
      />
    );
  }

  if (queryResult.isLoading || !trip) {
    return (
      <Show isLoading={true}>
        <div style={{ minHeight: 200 }} />
      </Show>
    );
  }

  const tabItems = [
    {
      key: "overview",
      label: t("trips.detail.overview", { defaultValue: "Tổng quan" }),
      children:
        activeTab === "overview" ? <TripOverviewPanel trip={trip} /> : null,
    },
    {
      key: "stops",
      label: t("trips.execution.stopsTimeline", "Stops & Timeline"),
      children: activeTab === "stops" ? <TripStopsTimeline tripId={tripId} /> : null,
    },
    {
      key: "drivers",
      label: t("trips.execution.driverAssignments", "Driver Assignments"),
      children:
        activeTab === "drivers" ? <TripDriverAssignments tripId={tripId} /> : null,
    },
    {
      key: "details",
      label: t("trips.execution.fullDetails", "Full Details"),
      children: (
        <Card>
          <Descriptions bordered column={{ xs: 1, sm: 2 }}>
            <Descriptions.Item label={t("trips.fields.number", "Number")}>
              <TextField value={trip.number} />
            </Descriptions.Item>
            <Descriptions.Item label={t("trips.fields.name", "Name")}>
              <TextField value={trip.name} />
            </Descriptions.Item>
            <Descriptions.Item label={t("trips.fields.status", "Status")}>
              <StatusTag label={trip.status} tone={statusTone(trip.status)} />
            </Descriptions.Item>
            <Descriptions.Item label={t("trips.fields.truckNumber", "Truck")}>
              <TextField value={trip.truckNumber || trip.truckId || "—"} />
            </Descriptions.Item>
            <Descriptions.Item
              label={t("trips.fields.dispatchedAt", "Dispatched At")}
            >
              <TextField
                value={
                  trip.dispatchedAt
                    ? formatDateTime(trip.dispatchedAt)
                    : "—"
                }
              />
            </Descriptions.Item>
            <Descriptions.Item
              label={t("trips.fields.completedAt", "Completed At")}
            >
              <Space size={4}>
                <TextField
                  value={
                    trip.completedAt
                      ? formatDateTime(trip.completedAt)
                      : "—"
                  }
                />
                {completedAtInconsistent ? (
                  <Tag color="warning">
                    {t("trips.fields.inconsistent", "Không nhất quán")}
                  </Tag>
                ) : null}
              </Space>
            </Descriptions.Item>
            <Descriptions.Item
              label={t("trips.fields.cancelledAt", "Cancelled At")}
            >
              <TextField
                value={
                  trip.cancelledAt
                    ? formatDateTime(trip.cancelledAt)
                    : "—"
                }
              />
            </Descriptions.Item>
            <Descriptions.Item
              label={t("trips.fields.createdAt", "Created At")}
            >
              <TextField
                value={
                  "—"
                }
              />
            </Descriptions.Item>
          </Descriptions>
        </Card>
      ),
    },
  ];

  return (
    <div className="shipment-detail-show-wrapper">
      <TripDetailHeader trip={trip} />

      <div className="tms-row" style={{ marginBottom: 16 }}>
        <TmsContextBar
          active="tripShow"
          buildUrl={tms.buildUrl}
          context={{
            ...tms,
            shipmentId: tms.shipmentId ?? undefined,
            truckId: trip.truckId ?? null,
            tripId: tripId || null,
          }}
          testIdPrefix="trip-show-context"
          tripLabel={trip.name || (trip.number != null ? `#${trip.number}` : null)}
          truckLabel={trip.truckNumber ?? null}
        />
      </div>

      {completedAtInconsistent ? (
        <Alert
          style={{ marginBottom: 16 }}
          type="warning"
          showIcon
          message="Dữ liệu không nhất quán: chuyến chưa hoàn tất nhưng đã có thời điểm hoàn tất. Vui lòng liên hệ quản trị viên."
        />
      ) : null}

      <Show
        breadcrumb={null}
        goBack={null}
        headerButtons={null}
        isLoading={queryResult.isLoading}
        title={null}
        data-testid="trip-show-page"
      >
        <Tabs
          activeKey={activeTab}
          className="shipment-tabs-modern"
          onChange={setActiveTab}
          items={tabItems}
          data-testid="trip-execution-tabs"
        />
      </Show>
    </div>
  );
};
