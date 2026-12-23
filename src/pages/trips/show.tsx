import {
  DashboardOutlined,
  NodeIndexOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { Show } from "@refinedev/antd";
import { useCan, useShow } from "@refinedev/core";
import { Alert, Button, Skeleton, Space, Tabs } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { getResourceCapabilities } from "@/components/crud/resourceCapabilities";
import { TmsContextBar } from "@/components/layout/TmsContextBar";
import { TripDetailHeader } from "@/components/trips/show/TripDetailHeader";
import { TripDriverAssignments } from "@/components/trips/show/TripDriverAssignments";
import { TripOverviewPanel } from "@/components/trips/show/TripOverviewPanel";
import { TripRouteMapPanel } from "@/components/trips/show/TripRouteMapPanel";
import styles from "@/components/trips/show/TripShowPage.module.css";
import { TripStopsTimeline } from "@/components/trips/show/TripStopsTimeline";
import { useTmsContext } from "@/hooks/tms-flow/useTmsContext";
import type { ApiError } from "@/types/api.types";
import type { Trip } from "@/types/trips/trip.types";
import { isStatus } from "@/utils/statusMatch";
import { formatTripTitle, isClosedTripStatus } from "@/utils/trips/tripDisplay";

export const TripShow = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { queryResult } = useShow<Trip, ApiError>({ resource: "trips" });
  const editPermission = useCan({ action: "edit", resource: "trips" });

  const tms = useTmsContext();
  const [activeTab, setActiveTab] = useState<string>("overview");

  const trip = queryResult.data?.data;
  const tripId = trip?.id ? String(trip.id) : "";
  const canEdit =
    editPermission.data?.can === true &&
    getResourceCapabilities("trips").edit &&
    !isClosedTripStatus(trip?.status);
  const completedAtInconsistent = Boolean(
    trip?.completedAt && !isStatus(trip.status, "completed"),
  );

  if (queryResult.isError) {
    return (
      <main className={styles.page}>
        <div className={styles.container}>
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
        </div>
      </main>
    );
  }

  if (queryResult.isLoading || !trip) {
    return (
      <main className={styles.page}>
        <div className={styles.container}>
          <Show isLoading={true}>
            <div className={styles.headerCard}>
              <Skeleton active paragraph={{ rows: 2 }} />
            </div>
          </Show>
        </div>
      </main>
    );
  }

  const tabItems = [
    {
      key: "overview",
      label: (
        <span className={styles.tabLabel}>
          <DashboardOutlined aria-hidden="true" />
          <span>{t("trips.detail.overview", { defaultValue: "Tổng quan" })}</span>
        </span>
      ),
      children:
        activeTab === "overview" ? (
          <TripOverviewPanel trip={trip} onNavigate={(path) => navigate(path)} />
        ) : null,
    },
    {
      key: "stops",
      label: (
        <span className={styles.tabLabel}>
          <NodeIndexOutlined aria-hidden="true" />
          <span>
            {t("trips.execution.stopsTimeline", "Lộ trình & Điểm dừng")}
          </span>
        </span>
      ),
      children:
        activeTab === "stops" ? (
          <Space direction="vertical" size="large" style={{ width: "100%" }}>
            <TripRouteMapPanel tripId={tripId} />
            <TripStopsTimeline
              tripId={tripId}
              tripStatus={trip.status}
              tripVersion={trip.version ?? 0}
              onTripMutated={() => void queryResult.refetch()}
            />
          </Space>
        ) : null,
    },
    {
      key: "drivers",
      label: (
        <span className={styles.tabLabel}>
          <TeamOutlined aria-hidden="true" />
          <span>
            {t("trips.execution.driverAssignments", "Phân công tài xế")}
          </span>
        </span>
      ),
      children:
        activeTab === "drivers" ? (
          <TripDriverAssignments
            tripId={tripId}
            canManage={editPermission.data?.can === true && !isClosedTripStatus(trip.status)}
          />
        ) : null,
    },
  ];

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <TripDetailHeader
          trip={trip}
          canEdit={canEdit}
          isRefreshing={queryResult.isFetching}
          onRefresh={() => void queryResult.refetch()}
          onNavigate={(path) => navigate(path)}
        />

        <div className={styles.contextBarWrap}>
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
            tripLabel={formatTripTitle(
              trip,
              t("resources.trips", { defaultValue: "Chuyến đi" }),
            )}
            truckLabel={trip.truckNumber ?? null}
          />
        </div>

        {completedAtInconsistent ? (
          <Alert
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
          wrapperProps={{ style: { background: "transparent", padding: 0 } }}
          contentProps={{ style: { background: "transparent", padding: 0 } }}
          data-testid="trip-show-page"
        >
          <Tabs
            activeKey={activeTab}
            className={styles.tabsWrap}
            onChange={setActiveTab}
            items={tabItems}
            data-testid="trip-execution-tabs"
          />
        </Show>
      </div>
    </main>
  );
};
