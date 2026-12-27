/** Bước 2 của Điều phối: lộ trình của đơn đang chọn và vị trí xe app đề xuất. */
import { Card, Empty, Flex, Typography } from "antd";
import { useTranslation } from "react-i18next";

import { LoadRoute } from "@/components/loads/LoadRoute";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import type { Load } from "@/types/loads/load.types";
import type { TmsAiSuggestion } from "@/types/tms-flow/tmsFlow.types";
import { milesToKm } from "@/utils/loads/loadUnits";
import { suggestionEta } from "@/utils/tms-flow/dispatchChecks";
import { toTmsShipment } from "@/utils/tms-flow/status";

export function DispatchRouteCard({ load, suggestion }: { load?: Load; suggestion?: TmsAiSuggestion }) {
  const { t } = useTranslation();
  const format = useLoadFormat();
  const km = load && format.distance(load);
  const eta = suggestion && suggestionEta(suggestion);
  const deadhead = suggestion?.metrics?.deadheadMiles;

  return (
    <Card
      className="dispatch-card load-route-card"
      data-testid="dispatch-route"
      extra={km ? <Typography.Text type="secondary">{km} km</Typography.Text> : null}
      title={t("dispatchBoard.route.title")}
    >
      {load ? (
        <LoadRoute key={load.id} load={load} mapHeight={270} shipment={toTmsShipment(load)} truckId={suggestion?.truckId}>
          {suggestion && (eta || deadhead != null) ? (
            <Flex gap={4} vertical>
              {eta ? <Typography.Text strong>{t("dispatchBoard.route.eta", { time: format.dayTime(eta) })}</Typography.Text> : null}
              {deadhead == null ? null : (
                <Typography.Text type="secondary">
                  {t("dispatchBoard.route.deadhead", { km: format.number(milesToKm(deadhead)) })}
                </Typography.Text>
              )}
            </Flex>
          ) : null}
        </LoadRoute>
      ) : (
        <Empty className="dispatch-empty" description={t("dispatchBoard.route.empty")} image={Empty.PRESENTED_IMAGE_SIMPLE} />
      )}
    </Card>
  );
}
