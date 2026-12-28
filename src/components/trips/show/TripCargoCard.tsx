/** Hàng trên xe: mỗi đơn chiếm phần thùng theo khối lượng, đơn giao trước nằm gần cửa. */
import { Alert, Card, Empty, Flex, Skeleton, theme, Typography } from "antd";
import { useTranslation } from "react-i18next";

import { StatusTag } from "@/components/ui/StatusTag";
import type { TripDetailState } from "@/hooks/trips/useTripDetail";
import type { StatusTone } from "@/types/status.types";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { statusColors } from "@/utils/status/statusPalette";
import { arrangeTripCargo } from "@/utils/trips/tripCargo";

import styles from "./TripShowPage.module.css";

const SEGMENT_TONES: readonly StatusTone[] = ["processing", "moving", "suggestion", "success"];

interface TripCargoCardProps {
  detail: Pick<TripDetailState, "loadCount" | "loads" | "loadsError" | "loadsLoading" | "stops" | "truck">;
}

export const TripCargoCard = ({ detail }: TripCargoCardProps) => {
  const { i18n, t } = useTranslation();
  const { token } = theme.useToken();
  const locale = toIntlLocale(i18n.language);
  const kg = (value: number) => `${value.toLocaleString(locale, { maximumFractionDigits: 0 })} kg`;

  const { segments, totalKg } = arrangeTripCargo(detail.loads, detail.stops);
  const capacityKg = detail.truck?.vehicleCapacity ?? 0;
  const overKg = capacityKg > 0 ? totalKg - capacityKg : 0;
  const fullKg = Math.max(capacityKg, totalKg);
  const share = (value: number) => `${(value / fullKg) * 100}%`;
  const nearestDoor = segments.at(-1);

  const body = () => {
    if (detail.loadsLoading) return <Skeleton active paragraph={{ rows: 2 }} title={false} />;
    if (detail.loadsError) {
      return <Alert message={t("tripDetail.cargo.loadsError")} showIcon type="warning" />;
    }
    if (segments.length === 0) {
      return (
        <Empty
          description={t(detail.loadCount === 0 ? "tripDetail.cargo.noLoads" : "tripDetail.cargo.noWeight")}
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      );
    }
    return (
      <Flex gap={8} vertical>
        <div className={styles.cargoBed}>
          {segments.map((segment, index) => {
            const colors = statusColors(SEGMENT_TONES[index % SEGMENT_TONES.length], token);
            return (
              <div
                className={styles.cargoSegment}
                key={segment.loadId}
                style={{ background: colors.background, color: colors.text, width: share(segment.weightKg) }}
                title={`${segment.number}: ${kg(segment.weightKg)}`}
              >
                <strong>{segment.number}</strong>
                <span>{kg(segment.weightKg)}</span>
              </div>
            );
          })}
          {capacityKg > totalKg ? (
            <div
              className={styles.cargoSegment}
              style={{ color: token.colorTextSecondary, width: share(capacityKg - totalKg) }}
            >
              <span>{t("tripDetail.cargo.free")}</span>
              <span>{kg(capacityKg - totalKg)}</span>
            </div>
          ) : null}
        </div>
        <Flex gap={8} justify="space-between">
          <Typography.Text type="secondary">{t("tripDetail.cargo.cab")}</Typography.Text>
          {segments.length > 1 && nearestDoor ? (
            <Typography.Text type="secondary">
              {t("tripDetail.cargo.order", { number: nearestDoor.number })}
            </Typography.Text>
          ) : null}
          <Typography.Text type="secondary">{t("tripDetail.cargo.door")}</Typography.Text>
        </Flex>
      </Flex>
    );
  };

  return (
    <Card
      extra={
        overKg > 0 ? (
          <StatusTag label={t("tripDetail.cargo.overweight", { weight: kg(overKg) })} tone="error" />
        ) : null
      }
      title={t("tripDetail.cargo.title")}
    >
      {body()}
    </Card>
  );
};
