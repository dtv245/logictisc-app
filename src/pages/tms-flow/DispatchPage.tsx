/** Điều phối: xếp xe cho đơn đang chờ và xem lại các đề xuất trước đây. */
import { EnvironmentOutlined, PlusOutlined } from "@ant-design/icons";
import { useCan } from "@refinedev/core";
import { Tabs } from "antd";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

import { DispatchBoard } from "@/components/tms-flow/DispatchBoard";
import { DispatchHistory } from "@/components/tms-flow/DispatchHistory";
import { LinkButton } from "@/components/ui/LinkButton";
import { PageHeader } from "@/components/ui/PageHeader";
import { routes } from "@/constants/routes";
import { useDispatchPermissions } from "@/hooks/tms-flow/useDispatchSuggestion";
import { useRunningTripCount } from "@/hooks/trips/useRunningTripCount";

const TITLE_ID = "dispatch-title";

const HeaderActions = () => {
  const { t } = useTranslation();
  const running = useRunningTripCount();
  const canCreate = useCan({ action: "create", resource: "loads" }).data?.can === true;
  return (
    <>
      <LinkButton icon={<EnvironmentOutlined />} to={routes.tmsFlow.liveTracking}>
        {running ? t("dispatchBoard.tracking", { count: running }) : t("dispatchBoard.trackingNone")}
      </LinkButton>
      {canCreate ? (
        <LinkButton icon={<PlusOutlined />} to={routes.resources.loads.create}>{t("loadList.create")}</LinkButton>
      ) : null}
    </>
  );
};

export function DispatchPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const { canView } = useDispatchPermissions();
  const tab = canView && params.get("tab") === "history" ? "history" : "assign";

  return (
    <main aria-labelledby={TITLE_ID} className="resource-list-page">
      <PageHeader
        breadcrumb={[t("navigation.zones.operations"), t("dispatchBoard.title")]}
        extra={<HeaderActions />}
        id={TITLE_ID}
        showTitle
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
    </main>
  );
}
