/**
 * Chỉ số chính của Load. Chỉ hiển thị số backend trả về (đổi đơn vị hiển thị km/kg/m³);
 * thiếu dữ liệu thì "—". Số chuyến lấy từ GET /api/trips?loadId= (dùng chung cache với tab Điều phối).
 */
import { useCan } from "@refinedev/core";
import { Card, Col, Row, Statistic, Tooltip } from "antd";
import { useTranslation } from "react-i18next";

import { useTripCandidatesForLoad } from "@/hooks/tms-flow/useTripsForLoad";
import type { Load } from "@/types/loads/load.types";
import { financialAmount } from "@/utils/formatters/financialDisplay";
import { cubicFeetToCubicMeters, lbsToKg, milesToKm } from "@/utils/loads/loadUnits";

const DASH = "—";
const num = (value: number, digits: number, locale: string) =>
  value.toLocaleString(locale, { maximumFractionDigits: digits });

export function LoadMetrics({ load }: { load: Load }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language?.startsWith("en") ? "en-US" : "vi-VN";
  const canReadTrips = useCan({ resource: "trips", action: "list" }).data?.can === true;
  const trips = useTripCandidatesForLoad(String(load.id), { enabled: canReadTrips });

  const metrics = [
    { key: "distance", title: t("loadShow.metrics.distance"),
      value: load.distance > 0 ? `${num(milesToKm(load.distance), 1, locale)} km` : DASH },
    { key: "weight", title: t("loadShow.metrics.weight"),
      value: load.weightLbs != null ? `${num(lbsToKg(load.weightLbs), 2, locale)} kg` : DASH },
    { key: "volume", title: t("loadShow.metrics.volume"),
      value: load.volumeCuft != null ? `${num(cubicFeetToCubicMeters(load.volumeCuft), 3, locale)} m³` : DASH },
    { key: "cost", title: t("loadShow.metrics.cost"),
      value: load.deliveryCostAmount != null ? financialAmount(load.deliveryCostAmount, load.deliveryCostCurrency, locale) : DASH },
    { key: "trips", title: <Tooltip title={t("loadShow.metrics.tripsHint")}>{t("loadShow.metrics.trips")}</Tooltip>,
      value: canReadTrips && !trips.isLoading && !trips.isError ? String(trips.trips.length) : DASH,
      loading: canReadTrips && trips.isLoading },
  ];

  return (
    <Row gutter={[16, 16]} style={{ marginBottom: 16 }} data-testid="load-metrics">
      {metrics.map((metric) => (
        <Col key={metric.key} flex="1 1 180px">
          <Card size="small">
            <Statistic title={metric.title} value={metric.value} loading={metric.loading} data-testid={`load-metric-${metric.key}`} />
          </Card>
        </Col>
      ))}
    </Row>
  );
}
