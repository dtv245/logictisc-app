/**
 * Header cho màn chi tiết chuyến xe.
 *
 * Dùng đúng bộ class `shipment-header` của màn chi tiết đơn hàng để hai màn
 * có cùng nhịp thị giác: nút quay lại, breadcrumb, tiêu đề + trạng thái, và
 * các pill thông tin nhanh bên phải. Không có dữ liệu nào được suy diễn thêm:
 * chỉ hiển thị các trường thật của Trip.
 */

import { ArrowLeftOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { StatusTag } from "@/components/StatusTag";
import { statusTone } from "@/components/statusTone";
import { routes } from "@constants/routes";
import type { Trip } from "@/types/trips/trip.types";
import { formatDistance } from "@/utils/distance";

export interface TripDetailHeaderProps {
  trip: Trip;
}

export const TripDetailHeader = ({ trip }: TripDetailHeaderProps) => {
  const { t } = useTranslation();

  const numberLabel = trip.number !== undefined && trip.number !== null ? `#${trip.number}` : "";
  const fallbackTitle = t("resources.trips", { defaultValue: "Chuyến xe" });
  const title = trip.name?.trim()
    ? `${trip.name.trim()} ${numberLabel}`.trim()
    : `${fallbackTitle} ${numberLabel}`.trim();

  const truckLabel =
    trip.truckNumber?.trim() ||
    trip.truckId?.trim() ||
    t("trips.detail.unassignedTruck", { defaultValue: "Chưa gán xe" });

  const distance = Number.isFinite(Number(trip.totalDistance))
    ? formatDistance(Number(trip.totalDistance), "mi", { locale: "vi-VN" })
    : null;

  const handleBack = () => {
    if (typeof window === "undefined") return;
    if (window.history.length > 1) {
      window.history.back();
      return;
    }
    window.location.assign(routes.resources.trips.list);
  };

  return (
    <div className="shipment-header" data-testid="trip-detail-header">
      <div className="shipment-header__left">
        <button
          type="button"
          className="shipment-header__back-btn"
          onClick={handleBack}
          aria-label={t("trips.detail.back", { defaultValue: "Quay lại" })}
          data-testid="trip-back-btn"
        >
          <ArrowLeftOutlined />
        </button>

        <div>
          <div className="shipment-header__breadcrumb">
            {fallbackTitle} / {truckLabel}
            {numberLabel ? ` / ${numberLabel}` : ""}
          </div>
          <div className="shipment-header__title-row">
            <h1 className="shipment-header__title">{title}</h1>
            <StatusTag label={trip.status} tone={statusTone(trip.status)} />
          </div>
        </div>
      </div>

      <div className="shipment-header__right">
        <div
          className="shipment-header__pill-btn"
          aria-label={t("trips.detail.assignedTruck", {
            defaultValue: "Xe phụ trách: {{truck}}",
            truck: truckLabel,
          })}
        >
          <span aria-hidden="true">🚛</span> {truckLabel}
        </div>

        {distance ? (
          <div
            className="shipment-header__pill-btn"
            aria-label={t("trips.detail.distancePill", {
              defaultValue: "Tổng quãng đường: {{distance}}",
              distance,
            })}
          >
            <span aria-hidden="true">🛣️</span> {distance}
          </div>
        ) : null}
      </div>
    </div>
  );
};
