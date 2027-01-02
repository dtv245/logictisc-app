/**
 * Tóm tắt đơn bên phải form: tuyến trên bản đồ, quãng đường, giờ dự kiến đến và các điều kiện để xếp xe.
 * Chỉ đọc giá trị của form; cự ly và cước do phần cước điền theo báo giá máy chủ.
 */
import { CheckCircleFilled, CloseCircleFilled, MinusCircleOutlined } from "@ant-design/icons";
import { Button, Card, Descriptions, Flex, Form, Typography, theme, type DescriptionsProps, type FormInstance } from "antd";
import { useEffect, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { TmsFlowMap } from "@/components/map/TmsFlowMap";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import { useShipmentRoute } from "@/hooks/tms-flow/useShipmentRoute";
import type { LoadGoodsRow } from "@/types/loads/loadItems.types";
import { formatDurationMinutes } from "@/utils/formatters/duration";
import { readCoordinate } from "@/utils/forms/coordinateFields";
import { goodsTotals } from "@/utils/loads/loadGoods";
import { loadReadiness, type ReadinessCheck } from "@/utils/loads/loadReadiness";
import { estimateDeliveryAt, type DateInput } from "@/utils/loads/loadSchedule";
import { coordinatesDiffer } from "@/utils/geo/routeEstimate";

interface LoadSummaryPanelProps {
  form: FormInstance;
  isEdit?: boolean;
  onReadyChange?: (isReady: boolean) => void;
  renderActions?: (isReady: boolean) => ReactNode;
}

const Check = ({ check }: { check: ReadinessCheck }) => {
  const { t } = useTranslation();
  const { token } = theme.useToken();
  const isDone = check.missing.length === 0;
  const text = isDone
    ? t(`loadForm.ready.done.${check.key}`)
    : check.rows?.length
      ? t("loadForm.ready.missingWeightOf", { rows: check.rows.join(", ") })
      : check.key === "route"
        ? t("loadForm.ready.missingRoute", { parts: check.missing.map((part) => t(`loadForm.ready.missing.${part}`)).join(", ") })
        : check.missing.map((part) => t(`loadForm.ready.missing.${part}`)).join(". ");
  return (
    <Flex align="flex-start" component="li" data-ready={isDone} data-testid={`load-ready-${check.key}`} gap={8}>
      {isDone ? (
        <CheckCircleFilled aria-hidden style={{ color: token.colorSuccess, marginTop: 4 }} />
      ) : check.isStarted ? (
        <CloseCircleFilled aria-hidden style={{ color: token.colorError, marginTop: 4 }} />
      ) : (
        <MinusCircleOutlined aria-hidden style={{ color: token.colorTextTertiary, marginTop: 4 }} />
      )}
      <Typography.Text {...(isDone ? {} : { type: check.isStarted ? "danger" as const : "secondary" as const })}>{text}</Typography.Text>
    </Flex>
  );
};

export function LoadSummaryPanel({ form, isEdit = false, onReadyChange, renderActions }: LoadSummaryPanelProps) {
  const { i18n, t } = useTranslation();
  const { dayTime, money, number } = useLoadFormat();
  // Đọc cả ô không hiển thị (tọa độ, báo giá) để tóm tắt luôn khớp với dữ liệu sẽ gửi.
  const values = (Form.useWatch([], { form, preserve: true }) ?? {}) as Record<string, unknown>;

  const origin = readCoordinate(values, "originLocation");
  const destination = readCoordinate(values, "destinationLocation");
  const shipment = origin && destination && coordinatesDiffer(origin, destination)
    ? {
        id: "draft",
        originCity: String(values.originAddressCity ?? ""),
        destinationCity: String(values.destinationAddressCity ?? ""),
        originAddress: String(values.originAddressLine1 ?? ""),
        destinationAddress: String(values.destinationAddressLine1 ?? ""),
        originLatitude: origin.latitude,
        originLongitude: origin.longitude,
        destinationLatitude: destination.latitude,
        destinationLongitude: destination.longitude,
      }
    : null;
  const route = useShipmentRoute(shipment);
  const durationMinutes = route.durationSeconds === null ? null : Math.round(route.durationSeconds / 60);
  const arrival = estimateDeliveryAt(values.requestedPickupDate as DateInput, durationMinutes)?.toISOString();
  const checks = loadReadiness(values, durationMinutes);
  const isReady = checks.every(({ missing }) => missing.length === 0);
  useEffect(() => {
    onReadyChange?.(isReady);
  }, [isReady, onReadyChange]);
  const goods = isEdit
    ? { packages: 0, weightKg: Number(values.weightKg) || null, volumeM3: Number(values.volumeM3) || null }
    : goodsTotals(values.items as LoadGoodsRow[] | undefined);
  const distanceKm = Number(values.distanceKm);
  const cost = Number(values.deliveryCostAmount);

  const facts: { key: string; value: ReactNode }[] = [
    { key: "distance", value: distanceKm > 0 ? `${number(distanceKm, 1)} km` : null },
    { key: "duration", value: durationMinutes === null ? null : formatDurationMinutes(durationMinutes, i18n.language) },
    { key: "arrival", value: arrival ? dayTime(arrival) : null },
    { key: "packages", value: goods.packages > 0 ? number(goods.packages) : null },
    { key: "weight", value: goods.weightKg ? `${number(goods.weightKg, 2)} kg` : null },
    { key: "volume", value: goods.volumeM3 ? `${number(goods.volumeM3, 3)} m³` : null },
    { key: "price", value: cost > 0 ? money(cost, String(values.deliveryCostCurrency ?? "VND")) : null },
  ];
  const items: DescriptionsProps["items"] = facts
    .filter(({ value }) => value !== null)
    .map(({ key, value }) => ({ key, label: t(`loadForm.summary.${key}`), children: value }));

  return (
    <Card
      aria-label={t("loadForm.summary.title")}
      className="load-route-card"
      data-testid="load-summary"
      title={t("loadForm.summary.title")}
    >
      {shipment ? (
        <TmsFlowMap
          compact
          distanceMeters={route.distanceMeters}
          durationSeconds={route.durationSeconds}
          isFallbackStraightLine={route.isFallbackStraightLine}
          isRouteError={route.isError}
          isRouteLoading={route.isLoading}
          mapHeight={180}
          routeCoordinates={route.routeCoordinates}
          selectedLoad={shipment}
        />
      ) : (
        <Typography.Text style={{ paddingTop: 24 }} type="secondary">{t("loadForm.summary.noRoute")}</Typography.Text>
      )}
      {items.length > 0 ? <Descriptions column={1} items={items} size="small" /> : null}
      {arrival && !isEdit ? (
        <Button
          onClick={() => {
            form.setFieldValue("requestedDeliveryDate", arrival);
            void form.validateFields(["requestedDeliveryDate"]).catch(() => undefined);
          }}
          size="small"
          style={{ alignSelf: "flex-start", paddingInline: 0 }}
          type="link"
        >
          {t("loadForm.summary.useArrival")}
        </Button>
      ) : null}
      {isEdit ? null : (
        <Flex gap={8} vertical>
          <Typography.Text strong>{t("loadForm.ready.title")}</Typography.Text>
          <Flex className="plain-list" component="ul" gap={8} vertical>
            {checks.map((check) => <Check check={check} key={check.key} />)}
          </Flex>
        </Flex>
      )}
      {renderActions?.(isReady)}
    </Card>
  );
}
