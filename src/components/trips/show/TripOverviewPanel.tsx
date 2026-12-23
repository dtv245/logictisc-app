/**
 * Tab "Tổng quan" của chuyến xe:
 * 1. Thanh KPI 4 cột thống nhất đơn vị km (Trạng thái, Quãng đường, Xe phụ trách, Tiến độ thời gian)
 * 2. Lưới 2 cột:
 *    - Trái: Phân tích quãng đường (km) + Thông tin định danh & kỹ thuật (đã gộp UUID và phiên bản từ tab Chi tiết)
 *    - Phải: Mốc thời gian hành trình dạng stepper dọc
 */

import {
  CalendarOutlined,
  CarOutlined,
  CheckOutlined,
  ClockCircleOutlined,
  CloseOutlined,
  CompassOutlined,
  CopyOutlined,
  DashboardOutlined,
  ExportOutlined,
  FileTextOutlined,
} from "@ant-design/icons";
import { Button, Tag, Tooltip } from "antd";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";

import { TripMileageSummary } from "@/components/trips/show/TripMileageSummary";
import { StatusTag } from "@/components/ui/StatusTag";
import { routes } from "@/constants/routes";
import type { Trip } from "@/types/trips/trip.types";
import { formatDateTime } from "@/utils/formatters/dateTime";
import { isStatus } from "@/utils/statusMatch";
import { statusTone } from "@/utils/statusTone";
import {
  computeTripDurationMinutes,
  formatTripDistanceKm,
  formatTripDuration,
  formatTripTitle,
  getTripStatusHint,
  getTripStatusLabel,
} from "@/utils/trips/tripDisplay";

import styles from "./TripShowPage.module.css";

export interface TripOverviewPanelProps {
  trip: Trip;
  onNavigate?: (path: string) => void;
}

const displayDateTime = (value: string | null | undefined): string =>
  value ? formatDateTime(value) : "—";

export const TripOverviewPanel = ({
  trip,
  onNavigate,
}: TripOverviewPanelProps) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language?.startsWith("en") ? "en-US" : "vi-VN";
  const [copiedId, setCopiedId] = useState(false);

  const tripId = trip.id ? String(trip.id) : "";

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
  const numberLabel =
    trip.number !== undefined && trip.number !== null ? `#${trip.number}` : "—";

  const statusLabel = getTripStatusLabel(trip.status, t);
  const statusHint = getTripStatusHint(trip.status, t);
  const displayName = formatTripTitle(
    trip,
    t("resources.trips", { defaultValue: "Chuyến đi" }),
  );

  const durationMinutes = computeTripDurationMinutes(
    trip.dispatchedAt,
    trip.completedAt,
  );
  const durationLabel =
    durationMinutes !== null ? formatTripDuration(durationMinutes, t) : null;

  const completedAtInconsistent = Boolean(
    trip.completedAt && !isStatus(trip.status, "completed"),
  );

  const handleCopyId = useCallback(() => {
    if (!tripId) return;
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(tripId);
    }
    setCopiedId(true);
    window.setTimeout(() => setCopiedId(false), 1800);
  }, [tripId]);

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

  const milestones: Array<{
    key: string;
    label: string;
    time?: string | null;
    danger?: boolean;
    warning?: boolean;
  }> = [
    {
      key: "created",
      label: t("trips.detail.milestones.created", {
        defaultValue: "Khởi tạo chuyến",
      }),
      time: trip.createdAt,
    },
    {
      key: "dispatched",
      label: t("trips.detail.milestones.dispatched", {
        defaultValue: "Xuất bến / Điều phối",
      }),
      time: trip.dispatchedAt,
    },
    {
      key: "completed",
      label: t("trips.detail.milestones.completed", {
        defaultValue: "Hoàn thành chuyến",
      }),
      time: trip.completedAt,
      warning: completedAtInconsistent,
    },
  ];

  if (trip.cancelledAt || isStatus(trip.status, "CANCELLED")) {
    milestones.push({
      key: "cancelled",
      label: t("trips.detail.milestones.cancelled", {
        defaultValue: "Hủy chuyến",
      }),
      time: trip.cancelledAt,
      danger: true,
    });
  }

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
                <StatusTag label={statusLabel} tone={statusTone(trip.status)} />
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
                {displayDateTime(trip.completedAt ?? trip.dispatchedAt)}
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

          <section className={styles.sectionCard} data-testid="trip-info-card">
            <div className={styles.sectionHeader}>
              <div className={styles.sectionHeading}>
                <h3 className={styles.sectionTitle}>
                  <FileTextOutlined
                    className={styles.sectionTitleIcon}
                    aria-hidden="true"
                  />
                  <span>
                    {t("trips.detail.info", {
                      defaultValue: "Thông tin chuyến xe",
                    })}
                  </span>
                </h3>
                <span className={styles.sectionDesc}>
                  {t("trips.detail.infoDesc", {
                    defaultValue:
                      "Định danh, phương tiện phụ trách và thông số bản ghi của chuyến",
                  })}
                </span>
              </div>
            </div>

            <div className={styles.sectionBody}>
              <div className={styles.fieldGrid}>
                <div className={styles.fieldItem}>
                  <span className={styles.fieldLabel}>
                    {t("trips.fields.number", { defaultValue: "Số chuyến" })}
                  </span>
                  <span className={`${styles.fieldValue} ${styles.monoText}`}>
                    {numberLabel}
                  </span>
                </div>

                <div className={styles.fieldItem}>
                  <span className={styles.fieldLabel}>
                    {t("trips.detail.version", { defaultValue: "Phiên bản bản ghi" })}
                  </span>
                  <span className={`${styles.fieldValue} ${styles.monoText}`}>
                    {trip.version !== null && trip.version !== undefined
                      ? `v${trip.version}`
                      : "—"}
                  </span>
                </div>

                <div className={`${styles.fieldItem} ${styles.fieldItemFull}`}>
                  <span className={styles.fieldLabel}>
                    {t("trips.fields.name", { defaultValue: "Tên chuyến" })}
                  </span>
                  <span className={styles.fieldValue}>{displayName}</span>
                </div>

                <div className={styles.fieldItem}>
                  <span className={styles.fieldLabel}>
                    {t("trips.fields.truckNumber", { defaultValue: "Xe tải" })}
                  </span>
                  <span className={styles.fieldValue}>
                    <span>{truckLabel}</span>
                    {trip.truckId ? (
                      <Button
                        type="link"
                        size="small"
                        icon={<ExportOutlined />}
                        onClick={goToTruck}
                        style={{ padding: 0, height: "auto" }}
                      >
                        {t("trips.detail.openVehicle", {
                          defaultValue: "Mở hồ sơ xe",
                        })}
                      </Button>
                    ) : null}
                  </span>
                </div>

                <div className={styles.fieldItem}>
                  <span className={styles.fieldLabel}>
                    {t("trips.fields.createdAt", {
                      defaultValue: "Thời điểm tạo",
                    })}
                  </span>
                  <span
                    className={
                      trip.createdAt
                        ? styles.fieldValue
                        : `${styles.fieldValue} ${styles.fieldValueMuted}`
                    }
                  >
                    {displayDateTime(trip.createdAt)}
                  </span>
                </div>

                <div className={`${styles.fieldItem} ${styles.fieldItemFull}`}>
                  <span className={styles.fieldLabel}>
                    {t("trips.detail.recordId", { defaultValue: "Mã định danh (UUID)" })}
                  </span>
                  <span className={`${styles.fieldValue} ${styles.monoText}`}>
                    <span>{tripId || "—"}</span>
                    {tripId ? (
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
                    ) : null}
                  </span>
                </div>
              </div>
            </div>
          </section>
        </div>

        <div className={styles.columnStack}>
          <section
            className={styles.sectionCard}
            data-testid="trip-milestones-card"
          >
            <div className={styles.sectionHeader}>
              <div className={styles.sectionHeading}>
                <h3 className={styles.sectionTitle}>
                  <CalendarOutlined
                    className={styles.sectionTitleIcon}
                    aria-hidden="true"
                  />
                  <span>
                    {t("trips.detail.timeline", {
                      defaultValue: "Mốc thời gian hành trình",
                    })}
                  </span>
                </h3>
                <span className={styles.sectionDesc}>
                  {t("trips.detail.timelineDesc", {
                    defaultValue:
                      "Tiến trình các thời điểm vận hành chính của chuyến xe",
                  })}
                </span>
              </div>
            </div>

            <div className={styles.sectionBody}>
              <ol className={styles.milestoneList}>
                {milestones.map((item) => {
                  const hasTime = Boolean(item.time);
                  const dotClass = item.danger
                    ? `${styles.milestoneDot} ${styles.milestoneDotDanger}`
                    : hasTime
                      ? `${styles.milestoneDot} ${styles.milestoneDotDone}`
                      : styles.milestoneDot;

                  return (
                    <li className={styles.milestoneItem} key={item.key}>
                      <span className={dotClass} aria-hidden="true">
                        {item.danger ? (
                          <CloseOutlined />
                        ) : hasTime ? (
                          <CheckOutlined />
                        ) : (
                          <ClockCircleOutlined />
                        )}
                      </span>
                      <div className={styles.milestoneBody}>
                        <span className={styles.milestoneTitle}>
                          {item.label}
                          {item.warning ? (
                            <Tag
                              color="warning"
                              style={{ marginLeft: 8, fontSize: 11 }}
                            >
                              {t("trips.fields.inconsistent", {
                                defaultValue: "Không nhất quán",
                              })}
                            </Tag>
                          ) : null}
                        </span>
                        {hasTime ? (
                          <span className={styles.milestoneTime}>
                            {displayDateTime(item.time)}
                          </span>
                        ) : (
                          <span className={styles.milestonePending}>
                            {t("trips.detail.milestones.pending", {
                              defaultValue: "Chưa ghi nhận",
                            })}
                          </span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
