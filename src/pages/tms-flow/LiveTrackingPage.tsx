/** Bản đồ xe: xe nào ở đâu, xe nào trễ, xe nào rảnh. */
import { useCan } from "@refinedev/core";
import { Alert } from "antd";
import { useTranslation } from "react-i18next";

import { FleetBoard } from "@/components/tms-flow/FleetBoard";
import { LinkButton } from "@/components/ui/LinkButton";
import { PageHeader } from "@/components/ui/PageHeader";
import { routes } from "@/constants/routes";
import { useFleet } from "@/hooks/tms-flow/useFleet";
import { useFleetFormat } from "@/hooks/tms-flow/useFleetFormat";

const TITLE_ID = "fleet-map-title";

export function LiveTrackingPage() {
  const { t } = useTranslation();
  const { clock } = useFleetFormat();
  const access = useCan({ action: "list", resource: "trucks" }).data;
  const fleet = useFleet({ enabled: access?.can === true });
  const isForbidden = access?.can === false;

  return (
    <main aria-labelledby={TITLE_ID} className="resource-list-page">
      <PageHeader
        breadcrumb={[t("navigation.zones.operations"), t("fleetMap.title")]}
        extra={<LinkButton to={routes.tmsFlow.dispatch} type="primary">{t("fleetMap.dispatch")}</LinkButton>}
        id={TITLE_ID}
        showTitle
        summary={
          fleet.loadedAt && !isForbidden
            ? t("fleetMap.summary", { count: fleet.vehicles.length, time: clock(new Date(fleet.loadedAt).toISOString()) })
            : undefined
        }
        title={t("fleetMap.title")}
      />
      {isForbidden ? (
        <Alert message={t("fleetMap.list.forbidden")} showIcon type="info" />
      ) : (
        <FleetBoard fleet={fleet} />
      )}
    </main>
  );
}
