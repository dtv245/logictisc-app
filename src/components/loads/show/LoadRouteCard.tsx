/** Bản đồ, giờ lấy, giờ giao và giờ dự kiến đến do backend tính. */
import { Card, Flex, Typography } from "antd";
import { useTranslation } from "react-i18next";

import { LoadRoute } from "@/components/loads/LoadRoute";
import { StatusTag } from "@/components/ui/StatusTag";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import type { LoadJourney } from "@/hooks/loads/useLoadJourney";
import type { Load } from "@/types/loads/load.types";
import { shipmentForTrip } from "@/utils/loads/loadShipmentView";

interface LoadRouteCardProps {
  journey: LoadJourney;
  load: Load;
}

const LoadEta = ({ eta }: { eta: LoadJourney["eta"] }) => {
  const { t } = useTranslation();
  const { dayTime } = useLoadFormat();
  const view = eta.data;
  if (eta.isError) return <Typography.Text type="secondary">{t("loadDetail.eta.error")}</Typography.Text>;
  if (!view?.available) return null;

  const late = view.deliveryLateMinutes;
  return (
    <Flex data-testid="load-delivery-eta" gap={4} vertical>
      {view.pickupEta && view.pickupEtaSource !== "ACTUAL" ? (
        <span>{t("loadDetail.route.pickupEta", { time: dayTime(view.pickupEta) })}</span>
      ) : null}
      {view.deliveryEta ? (
        <Flex align="center" gap={8} wrap>
          <Typography.Text strong>{t("loadDetail.route.deliveryEta", { time: dayTime(view.deliveryEta) })}</Typography.Text>
          {late == null ? null : (
            <StatusTag
              label={late > 0 ? t("loadDetail.eta.late", { minutes: late }) : t("loadDetail.eta.onTime")}
              tone={late > 0 ? "error" : "success"}
            />
          )}
        </Flex>
      ) : null}
      {view.limitations.length > 0 ? (
        <Typography.Text style={{ fontSize: 12 }} type="secondary">
          {view.limitations.map((code) => t(`loadDetail.eta.limitations.${code}`, { defaultValue: code })).join(" · ")}
        </Typography.Text>
      ) : null}
    </Flex>
  );
};

export function LoadRouteCard({ journey, load }: LoadRouteCardProps) {
  const { t } = useTranslation();
  const km = useLoadFormat().distance(load);
  return (
    <Card
      className="load-route-card"
      extra={km ? <Typography.Text type="secondary">{km} km</Typography.Text> : null}
      title={t(load.deliveredAt ? "loadDetail.route.done" : "loadDetail.route.title")}
    >
      <LoadRoute
        load={load}
        mapHeight={230}
        shipment={shipmentForTrip(load, journey.trip)}
        truckId={load.deliveredAt ? null : journey.trip?.truckId}
      >
        <LoadEta eta={journey.eta} />
      </LoadRoute>
    </Card>
  );
}
