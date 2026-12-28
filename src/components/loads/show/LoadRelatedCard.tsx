/** Hồ sơ liên quan: khách hàng và các chuyến xe chở đơn; gắn đơn vào chuyến hoặc gỡ ra tại đây. */
import { DisconnectOutlined, RobotOutlined } from "@ant-design/icons";
import { Alert, App, Button, Card, Flex, List, Popconfirm, Skeleton, Tooltip, Typography } from "antd";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { LoadAttachTrip } from "@/components/loads/show/LoadAttachTrip";
import { LinkButton } from "@/components/ui/LinkButton";
import { StatusTag } from "@/components/ui/StatusTag";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { routes } from "@/constants/routes";
import { useLoadCustomer } from "@/hooks/loads/useLoadCustomer";
import type { LoadJourney } from "@/hooks/loads/useLoadJourney";
import { useDispatchPermissions } from "@/hooks/tms-flow/useDispatchSuggestion";
import type { Load } from "@/types/loads/load.types";
import type { Trip } from "@/types/trips/trip.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { telHref } from "@/utils/formatters/phone";
import { statusTone } from "@/utils/status/statusTone";
import { buildTmsUrl } from "@/utils/tms-flow/navigation";
import { getTripStatusLabel } from "@/utils/trips/tripDisplay";

interface LoadRelatedCardProps {
  journey: LoadJourney;
  load: Load;
}

export function LoadRelatedCard({ journey, load }: LoadRelatedCardProps) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const customer = useLoadCustomer(load);
  const canSuggest = useDispatchPermissions().canView;
  const { driver, isDetachLocked, trip } = journey;

  const detach = async () => {
    try {
      await journey.detach();
      message.success(t("loadDetail.planning.detached"));
    } catch (error) {
      message.error(
        (error as { code?: string }).code === "VERSION_CONFLICT"
          ? t("loadDetail.planning.versionConflict")
          : apiErrorText(error, t, t("loadDetail.planning.actionError")),
      );
    }
  };

  const tripRow = (item: Trip) => (
    <List.Item key={item.id} data-testid="load-trip-row">
      <TwoLineCell
        main={<Link to={buildTmsUrl("tripShow", { tripId: item.id })}>{t("tripList.quickView.title", { number: item.number })}</Link>}
        sub={
          item.id === trip?.id
            ? [item.truckNumber, driver.main?.driverName].filter(Boolean).join(", ") || t("loadDetail.related.noVehicle")
            : item.name
        }
      />
      <StatusTag label={getTripStatusLabel(item.status, t)} tone={statusTone(item.status, "trips")} />
    </List.Item>
  );

  const note = (text: string) => (
    <List.Item>
      <Typography.Text type="secondary">{text}</Typography.Text>
    </List.Item>
  );
  const tripRows = () => {
    if (journey.isForbidden) {
      return note(t("loadDetail.related.tripsForbidden"));
    }
    if (journey.isLoading) return <Skeleton active paragraph={{ rows: 1 }} title={false} />;
    if (journey.isTripsError) {
      return (
        <Alert
          action={<Button onClick={journey.refresh} size="small">{t("actions.retry")}</Button>}
          message={t("loadDetail.related.tripsError")}
          showIcon
          type="error"
        />
      );
    }
    if (journey.trips.length === 0) {
      return note(t("loadDetail.related.noTrip"));
    }
    return journey.trips.map(tripRow);
  };

  return (
    <Card data-testid="load-related" id="load-related" title={t("loadDetail.related.title")}>
      <Flex gap={16} vertical>
        <List className="related-list" split>
          <List.Item>
            <TwoLineCell
              main={
                <Link to={routes.resources.customers.show.replace(":id", encodeURIComponent(load.customerId))}>
                  {load.customerName ?? customer.name ?? load.customerId}
                </Link>
              }
              sub={
                <>
                  {customer.contactName}
                  {customer.contactName && customer.phone ? ", " : null}
                  {customer.phone ? <Typography.Link href={telHref(customer.phone)}>{customer.phone}</Typography.Link> : null}
                  {customer.contactName || customer.phone ? null : t("loadDetail.related.customer")}
                </>
              }
            />
          </List.Item>
          {tripRows()}
        </List>
        {journey.canDetach ? (
          <Popconfirm
            cancelText={t("actions.cancel")}
            disabled={isDetachLocked}
            okButtonProps={{ danger: true }}
            okText={t("loadDetail.planning.detach")}
            onConfirm={detach}
            title={t("loadDetail.planning.detachConfirm")}
          >
            <Tooltip title={isDetachLocked ? t("loadDetail.planning.detachLocked") : undefined}>
              <Button
                data-testid="load-detach-trip"
                disabled={isDetachLocked}
                icon={<DisconnectOutlined />}
                loading={journey.isChanging}
                style={{ alignSelf: "flex-start" }}
              >
                {t("loadDetail.planning.detach")}
              </Button>
            </Tooltip>
          </Popconfirm>
        ) : null}
        {journey.canAttach ? <LoadAttachTrip loadId={load.id} onAttached={journey.refresh} /> : null}
        {journey.canAttach && canSuggest ? (
          <LinkButton
            icon={<RobotOutlined />}
            style={{ alignSelf: "flex-start" }}
            to={buildTmsUrl("dispatch", { shipmentId: load.id })}
          >
            {t("loadDetail.related.aiSuggestions")}
          </LinkButton>
        ) : null}
      </Flex>
    </Card>
  );
}
