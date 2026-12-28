/** Hồ sơ xe: vì sao bị chặn, thông tin xe, vị trí, chuyến đang chạy và giấy tờ. */
import { EditOutlined, EnvironmentOutlined } from "@ant-design/icons";
import { useCan, useShow } from "@refinedev/core";
import { Card, Col, Flex, Row, Skeleton } from "antd";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";

import { getResourceCapabilities } from "@/components/crud/resourceCapabilities";
import { TruckMap } from "@/components/map/TruckMap";
import { TruckActivity, TruckAlerts, TruckInfo, TruckPapersList } from "@/components/trucks/TruckSections";
import { ForbiddenState, QueryErrorState } from "@/components/ui/ErrorStates";
import { LinkButton } from "@/components/ui/LinkButton";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusTag } from "@/components/ui/StatusTag";
import { recordPath, routes } from "@/constants/routes";
import { useTruckPapers } from "@/hooks/trucks/useTruckPapers";
import { useTruckTrips } from "@/hooks/trucks/useTruckTrips";
import { ApiHttpError } from "@/lib/httpError";
import type { ApiError } from "@/types/api.types";
import type { Truck } from "@/types/trucks/truck.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { statusTone } from "@/utils/status/statusTone";
import { buildTmsUrl } from "@/utils/tms-flow/navigation";
import { truckModel, truckPlate, truckStatusLabel } from "@/utils/trucks/truckDisplay";

export const TruckShow = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { queryResult } = useShow<Truck, ApiError>({ resource: "trucks" });
  const { error } = queryResult;
  const truck = queryResult.data?.data;
  const trips = useTruckTrips(truck?.id);
  const papers = useTruckPapers(truck?.id);
  const canEdit = useCan({ action: "edit", resource: "trucks" }).data?.can === true && getResourceCapabilities("trucks").edit;
  const canOpenMap = useCan({ action: "list", resource: "loads" }).data?.can === true;

  if (error instanceof ApiHttpError && error.statusCode === 403) return <ForbiddenState />;
  if (queryResult.isError) {
    return (
      <QueryErrorState
        description={apiErrorText(error, t, t("crud.loadError"))}
        onRetry={() => void queryResult.refetch()}
        retrying={queryResult.isFetching}
      />
    );
  }
  if (!truck) {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 8 }} />
      </Card>
    );
  }

  const list = routes.resources.trucks.list;
  return (
    <main className="resource-list-page" data-testid="truck-show-page">
      <PageHeader
        breadcrumb={[
          t("navigation.zones.fleet"),
          <Link key="trucks" to={list}>{t("navigation.items.trucks")}</Link>,
          truckPlate(truck),
        ]}
        extra={
          <Flex gap={8} wrap>
            {canOpenMap ? (
              <LinkButton icon={<EnvironmentOutlined />} to={buildTmsUrl("liveTracking", { truckId: truck.id })}>
                {t("trucks.viewOnMap")}
              </LinkButton>
            ) : null}
            {canEdit ? (
              <LinkButton icon={<EditOutlined />} to={recordPath(routes.resources.trucks.edit, truck.id)} type="primary">
                {t("trucks.edit")}
              </LinkButton>
            ) : null}
          </Flex>
        }
        onBack={() => navigate(list)}
        showTitle
        summary={truckModel(truck)}
        tag={<StatusTag label={truckStatusLabel(truck.status, t)} tone={statusTone(truck.status, "trucks")} />}
        title={truckPlate(truck)}
      />
      <TruckAlerts papers={papers.papers} truck={truck} />
      <Row gutter={[16, 16]}>
        <Col lg={14} xs={24}>
          <Flex gap={16} vertical>
            <Card styles={{ body: { padding: 0 } }} title={t("trucks.mapTitle")}>
              <TruckMap height={340} trip={trips.current} truck={truck} />
            </Card>
            {papers.canList ? (
              <Card title={t("trucks.papers.title")}>
                <TruckPapersList papers={papers} />
              </Card>
            ) : null}
          </Flex>
        </Col>
        <Col lg={10} xs={24}>
          <Flex gap={16} vertical>
            <Card title={t("trucks.info.title")}>
              <TruckInfo truck={truck} />
            </Card>
            <Card title={t("trucks.activity.title")}>
              <TruckActivity trips={trips} truck={truck} />
            </Card>
          </Flex>
        </Col>
      </Row>
    </main>
  );
};
