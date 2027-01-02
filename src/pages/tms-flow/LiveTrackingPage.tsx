/** Tab Theo dõi của Điều phối: xe nào ở đâu, xe nào trễ, xe nào rảnh. */
import { useCan } from "@refinedev/core";
import { Alert } from "antd";
import { useTranslation } from "react-i18next";

import { FleetBoard } from "@/components/tms-flow/FleetBoard";

export function LiveTrackingPage() {
  const { t } = useTranslation();
  const access = useCan({ action: "list", resource: "trucks" }).data;
  if (access?.can === false) return <Alert message={t("fleetMap.list.forbidden")} showIcon type="info" />;
  return <FleetBoard isAllowed={access?.can === true} />;
}
