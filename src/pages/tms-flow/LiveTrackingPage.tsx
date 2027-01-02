/** Tab Theo dõi của Điều phối: xe nào ở đâu, xe nào trễ, xe nào rảnh. */
import { useCan } from "@refinedev/core";
import { Alert } from "antd";
import { useTranslation } from "react-i18next";

import { DispatchTabs } from "@/components/tms-flow/DispatchTabs";
import { FleetBoard } from "@/components/tms-flow/FleetBoard";
import { PageHeader } from "@/components/ui/PageHeader";
import { useFleet } from "@/hooks/tms-flow/useFleet";

export function LiveTrackingPage() {
  const { t } = useTranslation();
  const access = useCan({ action: "list", resource: "trucks" }).data;
  const fleet = useFleet({ enabled: access?.can === true });
  const isForbidden = access?.can === false;

  return (
    <div className="resource-list-page">
      <PageHeader
        summary={fleet.loadedAt && !isForbidden ? t("fleetMap.summary", { count: fleet.vehicles.length }) : undefined}
        tabs={<DispatchTabs />}
        title={t("dispatchBoard.title")}
        updatedAt={isForbidden ? undefined : fleet.loadedAt}
      />
      {isForbidden ? (
        <Alert message={t("fleetMap.list.forbidden")} showIcon type="info" />
      ) : (
        <FleetBoard fleet={fleet} />
      )}
    </div>
  );
}
