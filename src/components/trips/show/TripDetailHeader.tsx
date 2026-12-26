/**
 * Header cho màn hình chi tiết chuyến xe.
 * - Hiển thị nút quay lại, breadcrumb bấm về danh sách, mã chuyến monospace,
 *   tiêu đề không lặp số, trạng thái có chú thích, và pill xe + quãng đường (km).
 */

import {
  ArrowLeftOutlined,
  CarOutlined,
  CompassOutlined,
  EditOutlined,
  ReloadOutlined,
} from "@ant-design/icons";
import { Button, Tooltip } from "antd";
import { useTranslation } from "react-i18next";

import { getResourceCapabilities } from "@/components/crud/resourceCapabilities";
import { StatusTag } from "@/components/ui/StatusTag";
import { routes } from "@/constants/routes";
import type { Trip } from "@/types/trips/trip.types";
import { statusTone } from "@/utils/statusTone";
import {
  formatTripDistanceKm,
  formatTripTitle,
  getTripStatusHint,
  getTripStatusLabel,
  isClosedTripStatus,
} from "@/utils/trips/tripDisplay";

import styles from "./TripShowPage.module.css";

export interface TripDetailHeaderProps {
  trip: Trip;
  canEdit?: boolean;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  onNavigate?: (path: string) => void;
}

export const TripDetailHeader = ({
  trip,
  canEdit = false,
  onRefresh,
  isRefreshing = false,
  onNavigate,
}: TripDetailHeaderProps) => {
  const { t, i18n } = useTranslation();

  const locale = i18n.language?.startsWith("en") ? "en-US" : "vi-VN";
  const numberLabel =
    trip.number !== undefined && trip.number !== null ? `#${trip.number}` : "";
  const fallbackResource = t("resources.trips", { defaultValue: "Chuyến đi" });
  const title = formatTripTitle(trip, fallbackResource);

  const truckLabel =
    trip.truckNumber?.trim() ||
    trip.truckId?.trim() ||
    t("trips.detail.unassignedTruck", { defaultValue: "Chưa gán xe" });

  const distanceValue =
    trip.actualDistanceMiles ?? trip.totalDistance ?? trip.plannedDistanceMiles;
  const distance =
    distanceValue !== null &&
    distanceValue !== undefined &&
    Number.isFinite(Number(distanceValue))
      ? formatTripDistanceKm(Number(distanceValue), locale)
      : null;

  const statusLabel = getTripStatusLabel(trip.status, t);
  const statusHint = getTripStatusHint(trip.status, t);
  const showEditButton =
    canEdit &&
    getResourceCapabilities("trips").edit &&
    !isClosedTripStatus(trip.status) &&
    Boolean(trip.id);

  const goTo = (path: string) => {
    if (onNavigate) {
      onNavigate(path);
      return;
    }
    if (typeof window !== "undefined") {
      window.location.assign(path);
    }
  };

  const handleBack = () => {
    if (typeof window === "undefined") return;
    if (window.history.length > 1) {
      window.history.back();
      return;
    }
    goTo(routes.resources.trips.list);
  };

  return (
    <header className={styles.headerCard} data-testid="trip-detail-header">
      <div className={styles.headerTopRow}>
        <div className={styles.headerLeft}>
          <button
            type="button"
            className={styles.backBtn}
            onClick={handleBack}
            aria-label={t("trips.detail.back", { defaultValue: "Quay lại" })}
            data-testid="trip-back-btn"
          >
            <ArrowLeftOutlined />
          </button>

          <div className={styles.headerTitleBlock}>
            <nav className={styles.breadcrumbRow} aria-label="Breadcrumb">
              <button
                type="button"
                className={styles.breadcrumbLink}
                onClick={() => goTo(routes.resources.trips.list)}
              >
                {fallbackResource}
              </button>
              {numberLabel ? (
                <>
                  <span className={styles.breadcrumbSep} aria-hidden="true">
                    /
                  </span>
                  <span>{numberLabel}</span>
                </>
              ) : null}
            </nav>

            <div className={styles.titleRow}>
              {numberLabel ? (
                <span className={styles.codeBadge}>{numberLabel}</span>
              ) : null}
              <h1 className={styles.title}>{title}</h1>
              <Tooltip title={statusHint || undefined}>
                <span>
                  <StatusTag
                    label={statusLabel}
                    tone={statusTone(trip.status, "trips")}
                  />
                </span>
              </Tooltip>
            </div>
          </div>
        </div>

        <div className={styles.headerRight}>
          {trip.truckId ? (
            <Tooltip
              title={t("trips.detail.viewTruck", {
                defaultValue: "Xem chi tiết xe",
              })}
            >
              <button
                type="button"
                className={`${styles.infoPill} ${styles.infoPillClickable}`}
                onClick={() =>
                  goTo(
                    routes.resources.trucks.show.replace(
                      ":id",
                      encodeURIComponent(trip.truckId!),
                    ),
                  )
                }
                aria-label={t("trips.detail.assignedTruck", {
                  defaultValue: "Xe phụ trách: {{truck}}",
                  truck: truckLabel,
                })}
              >
                <CarOutlined className={styles.infoPillIcon} aria-hidden="true" />
                <span>{truckLabel}</span>
              </button>
            </Tooltip>
          ) : (
            <div
              className={styles.infoPill}
              aria-label={t("trips.detail.assignedTruck", {
                defaultValue: "Xe phụ trách: {{truck}}",
                truck: truckLabel,
              })}
            >
              <CarOutlined className={styles.infoPillIcon} aria-hidden="true" />
              <span>{truckLabel}</span>
            </div>
          )}

          {distance ? (
            <div
              className={styles.infoPill}
              aria-label={t("trips.detail.distancePill", {
                defaultValue: "Tổng quãng đường: {{distance}}",
                distance,
              })}
            >
              <CompassOutlined
                className={styles.infoPillIcon}
                aria-hidden="true"
              />
              <span>{distance}</span>
            </div>
          ) : null}

          {onRefresh ? (
            <Button
              icon={<ReloadOutlined spin={isRefreshing} />}
              onClick={onRefresh}
            >
              {t("trips.detail.refresh", { defaultValue: "Làm mới" })}
            </Button>
          ) : null}

          {showEditButton ? (
            <Button
              type="primary"
              icon={<EditOutlined />}
              onClick={() =>
                goTo(
                  routes.resources.trips.edit.replace(
                    ":id",
                    encodeURIComponent(trip.id),
                  ),
                )
              }
            >
              {t("trips.detail.edit", { defaultValue: "Chỉnh sửa" })}
            </Button>
          ) : null}
        </div>
      </div>
    </header>
  );
};
