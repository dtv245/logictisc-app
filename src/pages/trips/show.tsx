import {
  CheckOutlined,
  CopyOutlined,
  DashboardOutlined,
  FileTextOutlined,
  NodeIndexOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { Show, TextField } from "@refinedev/antd";
import { useCan, useShow } from "@refinedev/core";
import { Alert, Button, Skeleton, Space, Tabs, Tag, Tooltip } from "antd";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { StatusTag } from "@/components/ui/StatusTag";
import { statusTone } from "@/utils/statusTone";
import { TmsContextBar } from "@/components/layout/TmsContextBar";
import { TripDetailHeader } from "@/components/trips/show/TripDetailHeader";
import { TripOverviewPanel } from "@/components/trips/show/TripOverviewPanel";
import styles from "@/components/trips/show/TripShowPage.module.css";
import { TripDriverAssignments } from "@/components/trips/show/TripDriverAssignments";
import { TripRouteMapPanel } from "@/components/trips/show/TripRouteMapPanel";
import { TripStopsTimeline } from "@/components/trips/show/TripStopsTimeline";
import {
  formatMilesWithKmHint,
  formatTripTitle,
  getTripStatusLabel,
} from "@/utils/trips/tripDisplay";
import { formatDateTime } from "@/utils/formatters/dateTime";
import { useTmsContext } from "@/hooks/tms-flow/useTmsContext";
import type { ApiError } from "@/types/api.types";
import type { Trip } from "@/types/trips/trip.types";
import { isStatus } from "@/utils/statusMatch";

export const TripShow = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { queryResult } = useShow<Trip, ApiError>({ resource: "trips" });
  const editPermission = useCan({ action: "edit", resource: "trips" });
  const canEdit = editPermission.data?.can === true;

  const tms = useTmsContext();
  const [activeTab, setActiveTab] = useState<string>("overview");
  const [copiedId, setCopiedId] = useState(false);

  const locale = i18n.language?.startsWith("en") ? "en-US" : "vi-VN";
  const trip = queryResult.data?.data;
  const tripId = trip?.id ? String(trip.id) : "";
  const completedAtInconsistent = Boolean(
    trip?.completedAt && !isStatus(trip.status, "completed"),
  );

  const handleCopyId = useCallback(() => {
    if (!tripId) return;
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(tripId);
    }
    setCopiedId(true);
    window.setTimeout(() => setCopiedId(false), 1800);
  }, [tripId]);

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

  const statusLabel = getTripStatusLabel(trip.status, t);
  const plannedDistance = formatMilesWithKmHint(trip.plannedDistanceMiles, locale);
  const actualDistance = formatMilesWithKmHint(trip.actualDistanceMiles, locale);
  const loadedDistance = formatMilesWithKmHint(trip.loadedMiles, locale);
  const emptyDistance = formatMilesWithKmHint(trip.emptyMiles, locale);
  const totalDistance = formatMilesWithKmHint(trip.totalDistance, locale);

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
        activeTab === "stops" ? (<Space direction="vertical" size="large" style={{ width: "100%" }}><TripRouteMapPanel tripId={tripId} /><TripStopsTimeline tripId={tripId} /></Space>) : null,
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
          <TripDriverAssignments tripId={tripId} />
        ) : null,
    },
    {
      key: "details",
      label: (
        <span className={styles.tabLabel}>
          <FileTextOutlined aria-hidden="true" />
          <span>{t("trips.execution.fullDetails", "Chi tiết đầy đủ")}</span>
        </span>
      ),
      children: (
        <section className={styles.sectionCard}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionHeading}>
              <h3 className={styles.sectionTitle}>
                <FileTextOutlined
                  className={styles.sectionTitleIcon}
                  aria-hidden="true"
                />
                <span>
                  {t("trips.execution.fullDetails", "Chi tiết đầy đủ")}
                </span>
              </h3>
              <span className={styles.sectionDesc}>
                {t("trips.detail.infoDesc", {
                  defaultValue:
                    "Định danh, phương tiện phụ trách và thông số quãng đường của chuyến",
                })}
              </span>
            </div>
          </div>

          <div className={styles.sectionBody}>
            <div className={styles.fieldGrid}>
              <div className={styles.fieldItem}>
                <span className={styles.fieldLabel}>
                  {t("trips.fields.number", "Số chuyến")}
                </span>
                <span className={`${styles.fieldValue} ${styles.monoText}`}>
                  <TextField
                    value={
                      trip.number !== undefined && trip.number !== null
                        ? `#${trip.number}`
                        : "—"
                    }
                  />
                </span>
              </div>

              <div className={styles.fieldItem}>
                <span className={styles.fieldLabel}>
                  {t("trips.fields.status", "Trạng thái")}
                </span>
                <span className={styles.fieldValue}>
                  <StatusTag label={statusLabel} tone={statusTone(trip.status)} />
                </span>
              </div>

              <div className={`${styles.fieldItem} ${styles.fieldItemFull}`}>
                <span className={styles.fieldLabel}>
                  {t("trips.fields.name", "Tên chuyến")}
                </span>
                <span className={styles.fieldValue}>
                  <TextField value={trip.name || "—"} />
                </span>
              </div>

              <div className={styles.fieldItem}>
                <span className={styles.fieldLabel}>
                  {t("trips.fields.truckNumber", "Xe tải")}
                </span>
                <span className={styles.fieldValue}>
                  <TextField
                    value={
                      trip.truckNumber ||
                      trip.truckId ||
                      t("trips.detail.unassignedTruck", "Chưa gán xe")
                    }
                  />
                </span>
              </div>

              <div className={styles.fieldItem}>
                <span className={styles.fieldLabel}>
                  {t("trips.detail.totalDistance", "Tổng quãng đường")}
                </span>
                <span className={styles.fieldValue}>
                  <span>{totalDistance.primary}</span>
                  {totalDistance.kmHint ? (
                    <span className={styles.kpiHint}>({totalDistance.kmHint})</span>
                  ) : null}
                </span>
              </div>

              <div className={styles.fieldItem}>
                <span className={styles.fieldLabel}>
                  {t("trips.mileage.plannedDistance", "Quãng đường dự kiến")}
                </span>
                <span className={styles.fieldValue}>
                  <span>{plannedDistance.primary}</span>
                  {plannedDistance.kmHint ? (
                    <span className={styles.kpiHint}>({plannedDistance.kmHint})</span>
                  ) : null}
                </span>
              </div>

              <div className={styles.fieldItem}>
                <span className={styles.fieldLabel}>
                  {t("trips.mileage.actualDistance", "Quãng đường thực tế")}
                </span>
                <span className={styles.fieldValue}>
                  <span>{actualDistance.primary}</span>
                  {actualDistance.kmHint ? (
                    <span className={styles.kpiHint}>({actualDistance.kmHint})</span>
                  ) : null}
                </span>
              </div>

              <div className={styles.fieldItem}>
                <span className={styles.fieldLabel}>
                  {t("trips.mileage.loadedMiles", "Quãng đường có tải")}
                </span>
                <span className={styles.fieldValue}>
                  <span>{loadedDistance.primary}</span>
                  {loadedDistance.kmHint ? (
                    <span className={styles.kpiHint}>({loadedDistance.kmHint})</span>
                  ) : null}
                </span>
              </div>

              <div className={styles.fieldItem}>
                <span className={styles.fieldLabel}>
                  {t("trips.mileage.emptyMiles", "Chạy rỗng (Deadhead)")}
                </span>
                <span className={styles.fieldValue}>
                  <span>{emptyDistance.primary}</span>
                  {emptyDistance.kmHint ? (
                    <span className={styles.kpiHint}>({emptyDistance.kmHint})</span>
                  ) : null}
                </span>
              </div>

              <div className={styles.fieldItem}>
                <span className={styles.fieldLabel}>
                  {t("trips.fields.dispatchedAt", "Thời điểm xuất bến")}
                </span>
                <span className={styles.fieldValue}>
                  <TextField
                    value={
                      trip.dispatchedAt ? formatDateTime(trip.dispatchedAt) : "—"
                    }
                  />
                </span>
              </div>

              <div className={styles.fieldItem}>
                <span className={styles.fieldLabel}>
                  {t("trips.fields.completedAt", "Thời điểm hoàn thành")}
                </span>
                <span className={styles.fieldValue}>
                  <Space size={6}>
                    <TextField
                      value={
                        trip.completedAt ? formatDateTime(trip.completedAt) : "—"
                      }
                    />
                    {completedAtInconsistent ? (
                      <Tag color="warning">
                        {t("trips.fields.inconsistent", "Không nhất quán")}
                      </Tag>
                    ) : null}
                  </Space>
                </span>
              </div>

              <div className={styles.fieldItem}>
                <span className={styles.fieldLabel}>
                  {t("trips.fields.cancelledAt", "Thời điểm hủy")}
                </span>
                <span className={styles.fieldValue}>
                  <TextField
                    value={
                      trip.cancelledAt ? formatDateTime(trip.cancelledAt) : "—"
                    }
                  />
                </span>
              </div>

              <div className={styles.fieldItem}>
                <span className={styles.fieldLabel}>
                  {t("trips.fields.createdAt", "Thời điểm tạo")}
                </span>
                <span className={styles.fieldValue}>
                  <TextField
                    value={trip.createdAt ? formatDateTime(trip.createdAt) : "—"}
                  />
                </span>
              </div>

              <div className={styles.fieldItem}>
                <span className={styles.fieldLabel}>
                  {t("trips.detail.recordId", "Mã định danh (UUID)")}
                </span>
                <span className={`${styles.fieldValue} ${styles.monoText}`}>
                  <span>{tripId}</span>
                  <Tooltip
                    title={
                      copiedId
                        ? t("trips.detail.copied", "Đã sao chép")
                        : t("trips.detail.copyId", "Sao chép mã ID")
                    }
                  >
                    <Button
                      type="text"
                      size="small"
                      icon={copiedId ? <CheckOutlined /> : <CopyOutlined />}
                      onClick={handleCopyId}
                      aria-label={t("trips.detail.copyId", "Sao chép mã ID")}
                    />
                  </Tooltip>
                </span>
              </div>

              <div className={styles.fieldItem}>
                <span className={styles.fieldLabel}>
                  {t("trips.detail.version", "Phiên bản bản ghi")}
                </span>
                <span className={`${styles.fieldValue} ${styles.monoText}`}>
                  {trip.version !== null && trip.version !== undefined
                    ? `v${trip.version}`
                    : "—"}
                </span>
              </div>
            </div>
          </div>
        </section>
      ),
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
