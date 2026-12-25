/** Thẻ "Thông tin chuyến xe": số chuyến, tên, xe, thời điểm tạo và mã định danh có nút sao chép. */
import { CheckOutlined, CopyOutlined, ExportOutlined, FileTextOutlined } from "@ant-design/icons";
import { Button, Tooltip } from "antd";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";

import type { Trip } from "@/types/trips/trip.types";
import { formatDateTime } from "@/utils/formatters/dateTime";
import { formatTripTitle } from "@/utils/trips/tripDisplay";

import styles from "./TripShowPage.module.css";

export interface TripInfoCardProps {
  trip: Trip;
  truckLabel: string;
  onOpenTruck: () => void;
}

export const TripInfoCard = ({ trip, truckLabel, onOpenTruck }: TripInfoCardProps) => {
  const { t } = useTranslation();
  const [copiedId, setCopiedId] = useState(false);
  const tripId = trip.id ? String(trip.id) : "";
  const numberLabel =
    trip.number !== undefined && trip.number !== null ? `#${trip.number}` : "—";
  const displayName = formatTripTitle(
    trip,
    t("resources.trips", { defaultValue: "Chuyến đi" }),
  );

  const handleCopyId = useCallback(() => {
    if (!tripId) return;
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(tripId);
    }
    setCopiedId(true);
    window.setTimeout(() => setCopiedId(false), 1800);
  }, [tripId]);

  return (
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
                  onClick={onOpenTruck}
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
              {formatDateTime(trip.createdAt)}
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
  );
};
