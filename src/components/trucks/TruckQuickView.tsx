/** Ngăn xem nhanh một xe: vì sao bị chặn, vị trí, thông tin xe, chuyến đang chạy và giấy tờ. */
import { useCan } from "@refinedev/core";
import { Flex, Typography } from "antd";
import { useTranslation } from "react-i18next";

import { getResourceCapabilities } from "@/components/crud/resourceCapabilities";
import { TruckMap } from "@/components/map/TruckMap";
import { TruckActivity, TruckAlerts, TruckInfo, TruckPapersList } from "@/components/trucks/TruckSections";
import { AsyncStateView } from "@/components/ui/AsyncState";
import { ForbiddenState } from "@/components/ui/ErrorStates";
import { LinkButton } from "@/components/ui/LinkButton";
import { QuickViewDrawer } from "@/components/ui/QuickViewDrawer";
import { StatusTag } from "@/components/ui/StatusTag";
import { recordPath, routes } from "@/constants/routes";
import { useTruckPapers } from "@/hooks/trucks/useTruckPapers";
import { useTruckTrips } from "@/hooks/trucks/useTruckTrips";
import { useQuickViewRecord } from "@/hooks/crud/useQuickViewRecord";
import type { Truck } from "@/types/trucks/truck.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { resolveAsyncState } from "@/utils/http/asyncStateModel";
import { statusTone } from "@/utils/status/statusTone";
import { truckPlate, truckStatusLabel } from "@/utils/trucks/truckDisplay";

const Content = ({ truck }: { truck: Truck }) => {
  const { t } = useTranslation();
  const trips = useTruckTrips(truck.id);
  const papers = useTruckPapers(truck.id);
  return (
    <Flex gap={24} vertical>
      <TruckAlerts papers={papers.papers} truck={truck} />
      <div className="quick-view-drawer__bleed">
        <TruckMap height={200} trip={trips.current} truck={truck} />
      </div>
      <TruckInfo title={t("trucks.info.title")} truck={truck} />
      <TruckActivity title={t("trucks.activity.title")} trips={trips} truck={truck} />
      {papers.canList ? (
        <section>
          <Typography.Title level={5}>{t("trucks.papers.title")}</Typography.Title>
          <TruckPapersList papers={papers} />
        </section>
      ) : null}
    </Flex>
  );
};

interface TruckQuickViewProps {
  /** Xe đang xem; bỏ trống là ngăn đóng. */
  id?: string;
  onClose: () => void;
}

export const TruckQuickView = ({ id, onClose }: TruckQuickViewProps) => {
  const { t } = useTranslation();
  const { isForbidden, query, record: truck, shownId } = useQuickViewRecord<Truck>("trucks", id);
  const canEdit = useCan({ action: "edit", resource: "trucks" }).data?.can === true && getResourceCapabilities("trucks").edit;

  return (
    <QuickViewDrawer
      footer={
        truck && shownId ? (
          <>
            {canEdit ? <LinkButton to={recordPath(routes.resources.trucks.edit, shownId)}>{t("trucks.edit")}</LinkButton> : null}
            <LinkButton to={recordPath(routes.resources.trucks.show, shownId)} type="primary">{t("trucks.open")}</LinkButton>
          </>
        ) : null
      }
      onClose={onClose}
      open={Boolean(id)}
      tag={truck ? <StatusTag label={truckStatusLabel(truck.status, t)} tone={statusTone(truck.status, "trucks")} /> : null}
      title={truck ? truckPlate(truck) : t("trucks.info.title")}
    >
      {isForbidden ? (
        <ForbiddenState />
      ) : (
        <AsyncStateView
          errorDescription={query.error ? apiErrorText(query.error, t, t("crud.loadError")) : undefined}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
          state={resolveAsyncState<Truck>({
            data: truck,
            error: query.error,
            isEmpty: () => false,
            isLoading: query.isLoading,
          })}
        >
          {(loaded) => <Content truck={loaded} />}
        </AsyncStateView>
      )}
    </QuickViewDrawer>
  );
};
