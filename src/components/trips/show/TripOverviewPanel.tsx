/**
 * Tab "Tổng quan" của chuyến xe:
 * 1. Thanh KPI 4 cột thống nhất đơn vị km (Trạng thái, Quãng đường, Xe phụ trách, Tiến độ thời gian)
 * 2. Lưới 2 cột:
 *    - Trái: Phân tích quãng đường (km) + Thông tin định danh & kỹ thuật (đã gộp UUID và phiên bản từ tab Chi tiết)
 *    - Phải: Mốc thời gian hành trình dạng stepper dọc
 */

import {
  CarOutlined,
  ClockCircleOutlined,
  CompassOutlined,
  DashboardOutlined,
  ExportOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { TripInfoCard } from "@/components/trips/show/TripInfoCard";
import { TripMileageSummary } from "@/components/trips/show/TripMileageSummary";
import { TripMilestonesCard } from "@/components/trips/show/TripMilestonesCard";
import { StatusTag } from "@/components/ui/StatusTag";
import { routes } from "@/constants/routes";
import type { Trip } from "@/types/trips/trip.types";
import { formatDateTime } from "@/utils/formatters/dateTime";
import { statusTone } from "@/utils/statusTone";
import {
  computeTripDurationMinutes,
  formatTripDistanceKm,
  formatTripDuration,
  getTripStatusHint,
  getTripStatusLabel,
} from "@/utils/trips/tripDisplay";

import styles from "./TripShowPage.module.css";

export interface TripOverviewPanelProps {
  trip: Trip;
  onNavigate?: (path: string) => void;
}

export const TripOverviewPanel = ({
  trip,
  onNavigate,
}: TripOverviewPanelProps) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language?.startsWith("en") ? "en-US" : "vi-VN";
  const hasActual = trip.actualDistanceMiles != null && Number.isFinite(Number(trip.actualDistanceMiles));
  const hasPlanned = trip.plannedDistanceMiles != null && Number.isFinite(Number(trip.plannedDistanceMiles));
  const primaryDistanceRaw =
    trip.actualDistanceMiles ?? trip.totalDistance ?? trip.plannedDistanceMiles;
  const distanceText = formatTripDistanceKm(primaryDistanceRaw, locale);
  const distanceSourceHint = hasActual
    ? t("trips.detail.distanceSourceActual", { defaultValue: "Theo quãng đường thực tế" })
    : trip.totalDistance != null && Number.isFinite(Number(trip.totalDistance))
      ? t("trips.detail.distanceSourceRecorded", { defaultValue: "Theo quãng đường ghi nhận" })
      : hasPlanned
        ? t("trips.detail.distanceSourcePlanned", { defaultValue: "Theo quãng đường dự kiến" })
        : t("trips.mileage.unavailable", { defaultValue: "Chưa có dữ liệu" });

  const truckLabel =
    trip.truckNumber?.trim() ||
    trip.truckId?.trim() ||
    t("trips.detail.unassignedTruck", { defaultValue: "Chưa gán xe" });

  const statusLabel = getTripStatusLabel(trip.status, t);
  const statusHint = getTripStatusHint(trip.status, t);

  const durationMinutes = computeTripDurationMinutes(
    trip.dispatchedAt,
    trip.completedAt,
  );
  const durationLabel =
    durationMinutes !== null ? formatTripDuration(durationMinutes, t) : null;

  const goToTruck = () => {
    if (!trip.truckId) return;
    const path = routes.resources.trucks.show.replace(
      ":id",
      encodeURIComponent(trip.truckId),
    );
    if (onNavigate) {
      onNavigate(path);
      return;
    }
    if (typeof window !== "undefined") {
      window.location.assign(path);
    }
  };

  return (
    <div className={styles.overviewStack} data-testid="trip-overview-panel">
      {/* 1. Thanh KPI 4 cột rõ ràng (đơn vị km) */}
      <section className={styles.kpiStripCard} data-testid="trip-hero-card">
        <div className={styles.kpiGrid}>
          <div className={styles.kpiItem}>
            <span className={`${styles.kpiIcon} ${styles.kpiIconGreen}`} aria-hidden="true">
              <DashboardOutlined />
            </span>
            <div className={styles.kpiContent}>
              <span className={styles.kpiLabel}>
                {t("trips.detail.status", { defaultValue: "Trạng thái" })}
              </span>
              <div className={styles.kpiValue}>
                <StatusTag label={statusLabel} tone={statusTone(trip.status, "trips")} />
              </div>
              {statusHint ? (
                <span className={styles.kpiHint}>{statusHint}</span>
              ) : null}
            </div>
          </div>

          <div className={styles.kpiItem}>
            <span className={styles.kpiIcon} aria-hidden="true">
              <CompassOutlined />
            </span>
            <div className={styles.kpiContent}>
              <span className={styles.kpiLabel}>
                {t("trips.detail.totalDistance", {
                  defaultValue: "Tổng quãng đường",
                })}
              </span>
              <span className={styles.kpiValue}>{distanceText}</span>
              <span className={styles.kpiHint}>{distanceSourceHint}</span>
            </div>
          </div>

          <div className={styles.kpiItem}>
            <span className={`${styles.kpiIcon} ${styles.kpiIconSlate}`} aria-hidden="true">
              <CarOutlined />
            </span>
            <div className={styles.kpiContent}>
              <span className={styles.kpiLabel}>
                {t("trips.fields.truckNumber", { defaultValue: "Xe tải" })}
              </span>
              <span className={styles.kpiValue}>{truckLabel}</span>
              {trip.truckId ? (
                <button
                  type="button"
                  className={styles.kpiActionLink}
                  onClick={goToTruck}
                >
                  <span>
                    {t("trips.detail.openVehicle", { defaultValue: "Mở hồ sơ xe" })}
                  </span>
                  <ExportOutlined aria-hidden="true" />
                </button>
              ) : (
                <span className={styles.kpiHint}>
                  {t("trips.detail.unassignedTruck", {
                    defaultValue: "Chưa gán xe",
                  })}
                </span>
              )}
            </div>
          </div>

          <div className={styles.kpiItem}>
            <span className={`${styles.kpiIcon} ${styles.kpiIconAmber}`} aria-hidden="true">
              <ClockCircleOutlined />
            </span>
            <div className={styles.kpiContent}>
              <span className={styles.kpiLabel}>
                {trip.completedAt
                  ? t("trips.fields.completedAt", {
                      defaultValue: "Thời điểm hoàn thành",
                    })
                  : t("trips.fields.dispatchedAt", {
                      defaultValue: "Thời điểm xuất bến",
                    })}
              </span>
              <span className={styles.kpiValue}>
                {formatDateTime(trip.completedAt ?? trip.dispatchedAt)}
              </span>
              <span className={styles.kpiHint}>
                {durationLabel
                  ? `${t("trips.detail.durationLabel", { defaultValue: "Thời lượng vận hành" })}: ${durationLabel}`
                  : t("trips.detail.milestones.pending", {
                      defaultValue: "Chưa ghi nhận",
                    })}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Lưới nội dung 2 cột */}
      <div className={styles.contentGrid}>
        <div className={styles.columnStack}>
          <TripMileageSummary
            plannedDistanceMiles={trip.plannedDistanceMiles}
            actualDistanceMiles={trip.actualDistanceMiles}
            loadedMiles={trip.loadedMiles}
            emptyMiles={trip.emptyMiles}
            legacyTotalDistance={trip.totalDistance}
          />

          <TripInfoCard trip={trip} truckLabel={truckLabel} onOpenTruck={goToTruck} />
        </div>

        <div className={styles.columnStack}>
          <TripMilestonesCard trip={trip} />
        </div>
      </div>
    </div>
  );
};
