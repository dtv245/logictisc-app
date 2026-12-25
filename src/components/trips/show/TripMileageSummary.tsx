import { CompassOutlined, InfoCircleOutlined } from "@ant-design/icons";
import { Tag, Tooltip } from "antd";
import { useTranslation } from "react-i18next";

import { formatTripDistanceKm } from "@/utils/trips/tripDisplay";

import styles from "./TripShowPage.module.css";

export interface TripMileageSummaryProps {
  plannedDistanceMiles?: number | null;
  actualDistanceMiles?: number | null;
  loadedMiles?: number | null;
  emptyMiles?: number | null;
  legacyTotalDistance?: number | null;
}

const formatKmMetric = (
  miles: number | null | undefined,
  locale: string,
  unavailableLabel: string,
): { value: string; isAvailable: boolean } => {
  if (miles === null || miles === undefined || !Number.isFinite(Number(miles))) {
    return { value: unavailableLabel, isAvailable: false };
  }
  return {
    value: formatTripDistanceKm(Number(miles), locale),
    isAvailable: true,
  };
};

export const TripMileageSummary = ({
  plannedDistanceMiles,
  actualDistanceMiles,
  loadedMiles,
  emptyMiles,
  legacyTotalDistance,
}: TripMileageSummaryProps) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language?.startsWith("en") ? "en-US" : "vi-VN";
  const unavailableText = t("trips.mileage.unavailable", "Chưa có dữ liệu");

  const planned = formatKmMetric(plannedDistanceMiles, locale, unavailableText);
  const actual = formatKmMetric(actualDistanceMiles, locale, unavailableText);
  const loaded = formatKmMetric(loadedMiles, locale, unavailableText);
  const empty = formatKmMetric(emptyMiles, locale, unavailableText);

  const loadedNum = loaded.isAvailable ? Number(loadedMiles) : null;
  const emptyNum = empty.isAvailable ? Number(emptyMiles) : null;
  const combinedMiles =
    loadedNum !== null && emptyNum !== null ? loadedNum + emptyNum : null;
  const loadedPercent =
    combinedMiles !== null && combinedMiles > 0 && loadedNum !== null
      ? Math.round((loadedNum / combinedMiles) * 1000) / 10
      : null;
  const emptyPercent =
    loadedPercent !== null ? Math.round((100 - loadedPercent) * 10) / 10 : null;

  const hasLegacyDistance =
    legacyTotalDistance !== null &&
    legacyTotalDistance !== undefined &&
    Number.isFinite(Number(legacyTotalDistance));

  return (
    <section
      className={styles.sectionCard}
      data-testid="trip-mileage-summary"
    >
      <div className={styles.sectionHeader}>
        <div className={styles.sectionHeading}>
          <h3 className={styles.sectionTitle}>
            <CompassOutlined className={styles.sectionTitleIcon} aria-hidden="true" />
            <span>{t("trips.mileage.title", "Phân tích quãng đường")}</span>
          </h3>
          <span className={styles.sectionDesc}>
            {t("trips.mileage.subtitle", {
              defaultValue:
                "So sánh quãng đường dự kiến, thực tế và tỷ lệ chạy có tải / chạy rỗng",
            })}
          </span>
        </div>
      </div>

      <div className={styles.sectionBody}>
        <div className={styles.mileageGrid}>
          <div className={styles.mileageMetricBox} data-testid="mileage-planned">
            <span className={styles.mileageMetricLabel}>
              {t("trips.mileage.plannedDistance", "Quãng đường dự kiến")}
              <Tooltip
                title={t("trips.mileage.plannedHint", {
                  defaultValue: "Quãng đường lập kế hoạch ban đầu",
                })}
              >
                <InfoCircleOutlined style={{ fontSize: 12, color: "#64748b" }} />
              </Tooltip>
            </span>
            <span
              className={
                planned.isAvailable
                  ? styles.mileageMetricValue
                  : styles.mileageMetricValueMuted
              }
            >
              {planned.value}
            </span>
            <span className={styles.mileageMetricHint}>
              {t("trips.mileage.plannedHint", {
                defaultValue: "Quãng đường lập kế hoạch ban đầu",
              })}
            </span>
          </div>

          <div className={styles.mileageMetricBox} data-testid="mileage-actual">
            <span className={styles.mileageMetricLabel}>
              {t("trips.mileage.actualDistance", "Quãng đường thực tế")}
              <Tooltip
                title={t("trips.mileage.actualHint", {
                  defaultValue: "Tổng quãng đường xe đã vận hành",
                })}
              >
                <InfoCircleOutlined style={{ fontSize: 12, color: "#64748b" }} />
              </Tooltip>
            </span>
            <span
              className={
                actual.isAvailable
                  ? `${styles.mileageMetricValue} ${styles.mileageMetricValueBlue}`
                  : styles.mileageMetricValueMuted
              }
            >
              {actual.value}
            </span>
            <span className={styles.mileageMetricHint}>
              {t("trips.mileage.actualHint", {
                defaultValue: "Tổng quãng đường xe đã vận hành",
              })}
            </span>
          </div>

          <div className={styles.mileageMetricBox} data-testid="mileage-loaded">
            <span className={styles.mileageMetricLabel}>
              {t("trips.mileage.loadedMiles", "Quãng đường có tải")}
              <Tooltip
                title={t("trips.mileage.loadedHint", {
                  defaultValue: "Chặng di chuyển có chở hàng hóa",
                })}
              >
                <InfoCircleOutlined style={{ fontSize: 12, color: "#64748b" }} />
              </Tooltip>
            </span>
            <span
              className={
                loaded.isAvailable
                  ? `${styles.mileageMetricValue} ${styles.mileageMetricValueGreen}`
                  : styles.mileageMetricValueMuted
              }
            >
              {loaded.value}
            </span>
            <span className={styles.mileageMetricHint}>
              {t("trips.mileage.loadedHint", {
                defaultValue: "Chặng di chuyển có chở hàng hóa",
              })}
            </span>
          </div>

          <div className={styles.mileageMetricBox} data-testid="mileage-empty">
            <span className={styles.mileageMetricLabel}>
              {t("trips.mileage.emptyMiles", "Chạy rỗng (Deadhead)")}
              <Tooltip
                title={t("trips.mileage.emptyHint", {
                  defaultValue: "Chặng di chuyển không chở hàng",
                })}
              >
                <InfoCircleOutlined style={{ fontSize: 12, color: "#64748b" }} />
              </Tooltip>
            </span>
            <span
              className={
                empty.isAvailable
                  ? `${styles.mileageMetricValue} ${styles.mileageMetricValueAmber}`
                  : styles.mileageMetricValueMuted
              }
            >
              {empty.value}
            </span>
            <span className={styles.mileageMetricHint}>
              {t("trips.mileage.emptyHint", {
                defaultValue: "Chặng di chuyển không chở hàng",
              })}
            </span>
          </div>
        </div>

        {loadedPercent !== null && emptyPercent !== null ? (
          <div className={styles.ratioBarWrap}>
            <div className={styles.ratioHeader}>
              <span>
                {t("trips.mileage.utilizationLabel", {
                  defaultValue: "Tỷ lệ chạy có tải",
                })}
                : <strong style={{ color: "#15803d" }}>{loadedPercent}%</strong>
              </span>
              <span>
                {t("trips.mileage.emptyRatioLabel", {
                  defaultValue: "Tỷ lệ chạy rỗng",
                })}
                : <strong style={{ color: "#b45309" }}>{emptyPercent}%</strong>
              </span>
            </div>
            <div className={styles.ratioTrack} aria-hidden="true">
              <div
                className={styles.ratioLoaded}
                style={{ width: `${loadedPercent}%` }}
              />
            </div>
          </div>
        ) : null}

        {hasLegacyDistance ? (
          <div className={styles.legacyRow}>
            <span>
              {t("trips.mileage.legacyNote", "Tổng quãng đường ghi nhận trên chuyến")}
            </span>
            <Tag color="default" style={{ marginInlineEnd: 0, fontVariantNumeric: "tabular-nums" }}>
              {formatTripDistanceKm(Number(legacyTotalDistance), locale)}
            </Tag>
          </div>
        ) : null}
      </div>
    </section>
  );
};
