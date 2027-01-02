/** Chi tiết chuyến xe: tiến độ và việc kế tiếp, bản đồ, điểm dừng, hàng, xe, tài xế và số liệu. */
import { useCan, useShow } from "@refinedev/core";
import { Alert, Card, Col, Flex, Row, Skeleton } from "antd";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate, useParams } from "react-router-dom";

import { getResourceCapabilities } from "@/components/crud/resourceCapabilities";
import { TripCargoCard } from "@/components/trips/show/TripCargoCard";
import { TripDetailHeader } from "@/components/trips/show/TripDetailHeader";
import { TripFiguresCard } from "@/components/trips/show/TripFiguresCard";
import { TripNextStepCard } from "@/components/trips/show/TripNextStepCard";
import { TripRouteMapPanel } from "@/components/trips/show/TripRouteMapPanel";
import { TripStopsTimeline } from "@/components/trips/show/TripStopsTimeline";
import { TripVehicleCard } from "@/components/trips/show/TripVehicleCard";
import { ForbiddenState, QueryErrorState } from "@/components/ui/ErrorStates";
import { routes } from "@/constants/routes";
import { useTripDetail } from "@/hooks/trips/useTripDetail";
import { ApiHttpError } from "@/lib/httpError";
import type { ApiError } from "@/types/api.types";
import type { Trip } from "@/types/trips/trip.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { drawerLocationState } from "@/utils/router/backgroundLocation";
import { isStatus } from "@/utils/status/statusMatch";
import { isClosedTripStatus } from "@/utils/trips/tripDisplay";

export const TripShow = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { id } = useParams();
  const { queryResult } = useShow<Trip, ApiError>({ ...(id ? { id } : {}), resource: "trips" });
  const { error } = queryResult;
  const trip = queryResult.data?.data;
  const detail = useTripDetail(trip);
  const canEditTrips = useCan({ action: "edit", resource: "trips" }).data?.can === true;
  const canCreateInvoices =
    useCan({ action: "create", resource: "invoices" }).data?.can === true
    && getResourceCapabilities("invoices").create;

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
  if (queryResult.isLoading || !trip) {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 8 }} />
      </Card>
    );
  }

  const isOpen = !isClosedTripStatus(trip.status);

  return (
    <main className="resource-list-page" data-testid="trip-show-page">
      <TripDetailHeader
        canEdit={canEditTrips && isOpen && getResourceCapabilities("trips").edit}
        isRefreshing={queryResult.isFetching}
        loadCount={detail.loadCount}
        onNavigate={(path) =>
          navigate(path, path.startsWith("/trips/edit/") ? { state: drawerLocationState(location) } : undefined)
        }
        onRefresh={() => void queryResult.refetch()}
        stops={detail.stops}
        trip={trip}
      />

      {trip.completedAt && !isStatus(trip.status, "completed") ? (
        <Alert message={t("tripDetail.inconsistent")} showIcon type="warning" />
      ) : null}

      <TripNextStepCard
        detail={detail}
        onCreateInvoice={
          canCreateInvoices ? () => navigate(routes.resources.invoices.create) : undefined
        }
        trip={trip}
      />

      <Row gutter={[16, 16]}>
        <Col xl={16} xs={24}>
          <Flex gap={16} vertical>
            <Card styles={{ body: { padding: 0 } }} title={t("tripDetail.map")}>
              <TripRouteMapPanel compact mapHeight={340} trip={trip} />
            </Card>
            <TripStopsTimeline
              loads={detail.loads}
              onTripMutated={() => void queryResult.refetch()}
              tripId={String(trip.id)}
              tripStatus={trip.status}
              tripVersion={trip.version ?? 0}
            />
            <TripCargoCard detail={detail} />
          </Flex>
        </Col>
        <Col xl={8} xs={24}>
          <Flex gap={16} vertical>
            <TripVehicleCard canManageDrivers={canEditTrips && isOpen} detail={detail} trip={trip} />
            <TripFiguresCard detail={detail} trip={trip} />
          </Flex>
        </Col>
      </Row>
    </main>
  );
};
