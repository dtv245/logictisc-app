/**
 * Tab "Tổng quan" của chuyến xe — cùng bố cục hai cột với tab Tổng quan của
 * đơn hàng (`.shipment-layout`, `.shipment-card`).
 *
 * Chỉ dùng các trường thật trên TripView. Không gọi thêm API và không suy diễn
 * tiến độ/km: dữ liệu điểm dừng vẫn nằm ở tab "Lộ trình & Điểm dừng", dữ liệu
 * tài xế ở tab "Phân công tài xế".
 */

import { Descriptions, Typography } from "antd";
import { useTranslation } from "react-i18next";

import { StatusTag } from "@/components/StatusTag";
import { statusTone } from "@/components/statusTone";
import { formatDateTime } from "@/formatters/dateTime";
import type { Trip } from "@/types/trips/trip.types";
import { formatDistance } from "@/utils/distance";

import { TripMileageSummary } from "../TripMileageSummary";
import "@/features/loads/components/redesign/ShipmentDetail.scss";

export interface TripOverviewPanelProps {
  trip: Trip;
}

const displayDateTime = (value: string | null | undefined): string =>
  value ? formatDateTime(value) : "—";

export const TripOverviewPanel = ({ trip }: TripOverviewPanelProps) => {
  const { t } = useTranslation();

  const hasDistance = Number.isFinite(Number(trip.totalDistance));
  const distance = hasDistance
    ? formatDistance(Number(trip.totalDistance), "mi", { locale: "vi-VN" })
    : "—";
  const truckLabel =
    trip.truckNumber?.trim() ||
    trip.truckId?.trim() ||
    t("trips.detail.unassignedTruck", { defaultValue: "Chưa gán xe" });
  const numberLabel =
    trip.number !== undefined && trip.number !== null ? `#${trip.number}` : "—";

  return (
    <div className="shipment-detail-container" data-testid="trip-overview-panel">
      <div className="shipment-layout">
        <div className="shipment-layout__main">
          <div className="shipment-card" data-testid="trip-hero-card">
            <div className="shipment-hero__top">
              <div>
                <div className="shipment-hero__route-title">
                  <span>
                    {trip.name?.trim() ||
                      t("resources.trips", { defaultValue: "Chuyến xe" })}{" "}
                    {numberLabel}
                  </span>
                  <StatusTag label={trip.status} tone={statusTone(trip.status)} />
                </div>
                <div className="shipment-hero__subtitle">
                  {truckLabel}
                  {hasDistance ? ` · ${distance}` : ""}
                </div>
              </div>

              <div className="shipment-hero__stats-group">
                <div className="shipment-hero__stat-box">
                  <div className="shipment-hero__stat-label">
                    {t("trips.detail.status", { defaultValue: "Trạng thái" })}
                  </div>
                  <div
                    className="shipment-hero__stat-value"
                    style={{ fontSize: "var(--font-size-md)" }}
                  >
                    {trip.status || "—"}
                  </div>
                </div>

                <div className="shipment-hero__stat-box">
                  <div className="shipment-hero__stat-label">
                    {t("trips.detail.totalDistance", {
                      defaultValue: "Tổng quãng đường",
                    })}
                  </div>
                  <div className="shipment-hero__stat-value">{distance}</div>
                </div>

                <div className="shipment-hero__stat-box">
                  <div className="shipment-hero__stat-label">
                    {t("trips.fields.completedAt", {
                      defaultValue: "Thời điểm hoàn thành",
                    })}
                  </div>
                  <div
                    className="shipment-hero__stat-value"
                    style={{ fontSize: "var(--font-size-sm)" }}
                  >
                    {displayDateTime(trip.completedAt)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div
            className="shipment-card"
            data-testid="trip-info-card"
            style={{ marginTop: "var(--spacing-lg)" }}
          >
            <Typography.Title level={5} style={{ marginTop: 0 }}>
              {t("trips.detail.info", { defaultValue: "Thông tin chuyến" })}
            </Typography.Title>
            <Descriptions
              bordered
              column={{ xs: 1, sm: 2 }}
              size="small"
              styles={{ label: { width: 180 } }}
            >
              <Descriptions.Item
                label={t("trips.fields.number", { defaultValue: "Số chuyến" })}
              >
                {numberLabel}
              </Descriptions.Item>
              <Descriptions.Item
                label={t("trips.fields.name", { defaultValue: "Tên chuyến" })}
              >
                {trip.name?.trim() || "—"}
              </Descriptions.Item>
              <Descriptions.Item
                label={t("trips.fields.status", { defaultValue: "Trạng thái" })}
              >
                <StatusTag label={trip.status} tone={statusTone(trip.status)} />
              </Descriptions.Item>
              <Descriptions.Item
                label={t("trips.fields.truckNumber", { defaultValue: "Xe tải" })}
              >
                {truckLabel}
              </Descriptions.Item>
            </Descriptions>
          </div>
        </div>

        <div className="shipment-layout__side">
          <TripMileageSummary legacyTotalDistance={trip.totalDistance} />

          <div className="shipment-card" data-testid="trip-milestones-card">
            <Typography.Title level={5} style={{ marginTop: 0 }}>
              {t("trips.detail.timeline", { defaultValue: "Mốc thời gian" })}
            </Typography.Title>
            <Descriptions bordered column={1} size="small">
              <Descriptions.Item
                label={t("trips.fields.dispatchedAt", {
                  defaultValue: "Thời điểm xuất bến",
                })}
              >
                {displayDateTime(trip.dispatchedAt)}
              </Descriptions.Item>
              <Descriptions.Item
                label={t("trips.fields.completedAt", {
                  defaultValue: "Thời điểm hoàn thành",
                })}
              >
                {displayDateTime(trip.completedAt)}
              </Descriptions.Item>
              <Descriptions.Item
                label={t("trips.fields.cancelledAt", {
                  defaultValue: "Thời điểm hủy",
                })}
              >
                {displayDateTime(trip.cancelledAt)}
              </Descriptions.Item>
            </Descriptions>
          </div>
        </div>
      </div>
    </div>
  );
};
