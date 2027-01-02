/** Điều phối: xếp xe cho đơn đang chờ và xem lại các đề xuất trước đây. */
import { useCan } from "@refinedev/core";
import { Tabs } from "antd";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLocation, useSearchParams } from "react-router-dom";

import { DispatchBoard } from "@/components/tms-flow/DispatchBoard";
import { DispatchHistory } from "@/components/tms-flow/DispatchHistory";
import { DispatchTabs } from "@/components/tms-flow/DispatchTabs";
import { LinkButton } from "@/components/ui/LinkButton";
import { PageHeader } from "@/components/ui/PageHeader";
import { routes } from "@/constants/routes";
import { useDispatchPermissions } from "@/hooks/tms-flow/useDispatchSuggestion";
import { drawerLocationState } from "@/utils/router/backgroundLocation";

const CreateLoadButton = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const canCreate = useCan({ action: "create", resource: "loads" }).data?.can === true;
  return canCreate ? (
    <LinkButton
      icon={<Plus aria-hidden size={16} />}
      state={drawerLocationState(location)}
      to={routes.resources.loads.create}
    >
      {t("loadList.create")}
    </LinkButton>
  ) : null;
};

export function DispatchPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const { canView } = useDispatchPermissions();
  const tab = canView && params.get("tab") === "history" ? "history" : "assign";

  return (
    <div className="resource-list-page">
      <PageHeader
        primary={<CreateLoadButton />}
        tabs={<DispatchTabs />}
        title={t("dispatchBoard.title")}
      />
      <Tabs
        activeKey={tab}
        className="dispatch-tabs"
        destroyOnHidden
        items={[
          { key: "assign", label: t("dispatchBoard.tabs.assign"), children: <DispatchBoard /> },
          ...(canView ? [{ key: "history", label: t("dispatchBoard.tabs.history"), children: <DispatchHistory /> }] : []),
        ]}
        onChange={(key) => setParams(key === "history" ? { tab: "history" } : {})}
      />
    </div>
  );
}
