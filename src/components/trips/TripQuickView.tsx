/** Ngăn xem nhanh một chuyến: bản đồ, điểm kế tiếp với giờ dự kiến, xe, tài xế và quãng đường. */
import { ShowButton } from "@refinedev/antd";
import { useCan } from "@refinedev/core";
import { Button, Flex } from "antd";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";

import { ResourceDeleteButton } from "@/components/crud/ResourceDeleteButton";
import { getResourceCapabilities } from "@/components/crud/resourceCapabilities";
import { TripQuickViewContent } from "@/components/trips/TripQuickViewContent";
import { AsyncStateView } from "@/components/ui/AsyncState";
import { ForbiddenState } from "@/components/ui/ErrorStates";
import { QuickViewDrawer } from "@/components/ui/QuickViewDrawer";
import { StatusTag } from "@/components/ui/StatusTag";
import { routes } from "@/constants/routes";
import { useTripSituation } from "@/hooks/trips/useTripSituation";
import { useQuickViewRecord } from "@/hooks/crud/useQuickViewRecord";
import type { Trip } from "@/types/trips/trip.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { resolveAsyncState } from "@/utils/http/asyncStateModel";
import { drawerLocationState } from "@/utils/router/backgroundLocation";
import { statusTone } from "@/utils/status/statusTone";
import { getTripStatusLabel, isClosedTripStatus } from "@/utils/trips/tripDisplay";

interface TripQuickViewProps {
  /** Chuyến đang xem; bỏ trống là ngăn đóng. */
  id?: string;
  onClose: () => void;
}

export const TripQuickView = ({ id, onClose }: TripQuickViewProps) => {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { isForbidden, query, record: trip, shownId } = useQuickViewRecord<Trip>("trips", id);
  const situation = useTripSituation(id ? trip : undefined);
  const capabilities = getResourceCapabilities("trips");
  const { data: editAccess } = useCan({ action: "edit", resource: "trips" });
  const canEdit =
    capabilities.edit && editAccess?.can === true && !isClosedTripStatus(trip?.status);

  return (
    <QuickViewDrawer
      footer={
        trip && shownId ? (
          <>
            {capabilities.delete ? (
              <ResourceDeleteButton
                icon={null}
                onSuccess={onClose}
                record={trip}
                resource="trips"
                style={{ marginInlineEnd: "auto" }}
              />
            ) : null}
            {canEdit ? (
              <Button
                onClick={() =>
                  navigate(routes.resources.trips.edit.replace(":id", encodeURIComponent(shownId)), {
                    state: drawerLocationState(location),
                  })
                }
              >
                {t("actions.edit")}
              </Button>
            ) : null}
            <ShowButton icon={null} recordItemId={shownId} resource="trips" type="primary">
              {t("crud.openFullPage")}
            </ShowButton>
          </>
        ) : null
      }
      onClose={onClose}
      open={Boolean(id)}
      tag={
        trip ? (
          <Flex gap={4} wrap>
            <StatusTag
              label={getTripStatusLabel(trip.status, t)}
              tone={statusTone(trip.status, "trips")}
            />
            {situation.lateMinutes === null ? null : (
              <StatusTag
                label={t("tripList.late", { minutes: situation.lateMinutes })}
                tone="error"
              />
            )}
          </Flex>
        ) : null
      }
      title={trip ? t("tripList.quickView.title", { number: trip.number }) : t("crud.viewTitle", { resource: t("resources.trips") })}
    >
      {isForbidden ? (
        <ForbiddenState />
      ) : (
        <AsyncStateView
          errorDescription={query.error ? apiErrorText(query.error, t, t("crud.loadError")) : undefined}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
          state={resolveAsyncState<Trip>({
            data: trip,
            error: query.error,
            isEmpty: () => false,
            isLoading: query.isLoading,
          })}
        >
          {(loaded) => <TripQuickViewContent situation={situation} trip={loaded} />}
        </AsyncStateView>
      )}
    </QuickViewDrawer>
  );
};
