/** Tổng quan: bây giờ phải làm gì trước, và tháng này kinh doanh ra sao. */
import { useCan } from "@refinedev/core";
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import { Alert } from "antd";
import dayjs from "dayjs";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLocation, useSearchParams } from "react-router-dom";

import { RefreshButton } from "@/components/crud/RefreshButton";
import { BusinessTab } from "@/components/dashboard/BusinessTab";
import { OperationsTab } from "@/components/dashboard/OperationsTab";
import { PhoneTasks } from "@/components/dashboard/PhoneTasks";
import { LinkButton } from "@/components/ui/LinkButton";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageTabs } from "@/components/ui/PageTabs";
import { routes } from "@/constants/routes";
import { useOperationsToday } from "@/hooks/dashboard/useOperationsToday";
import { useOverviewFormat } from "@/hooks/dashboard/useOverviewFormat";
import { useLarkShell } from "@/hooks/lark/useLarkShell";
import { useNarrowScreen } from "@/hooks/ui/useNarrowScreen";
import { drawerLocationState } from "@/utils/router/backgroundLocation";

import "./Overview.scss";

const Overview = () => {
  const { t } = useTranslation();
  const { dayOf, time } = useOverviewFormat();
  const queryClient = useQueryClient();
  const location = useLocation();
  const isFetching = useIsFetching({ type: "active" }) > 0;
  const [search, setSearch] = useSearchParams();
  const canCreate = useCan({ action: "create", resource: "loads" }).data?.can === true;
  const canSeeBusiness = useCan({ action: "FINANCIAL_VIEW", resource: "reports" }).data?.can === true;
  const data = useOperationsToday();
  const { isStale, loadedAt, now, urgentCount } = data;

  const activeKey = canSeeBusiness && search.get("tab") === "business" ? "business" : "operations";
  const openTab = (key: string) =>
    setSearch((previous) => {
      const next = new URLSearchParams(previous);
      if (key === "business") next.set("tab", key);
      else next.delete("tab");
      return next;
    }, { replace: true });

  return (
    <div className="resource-list-page overview-page">
      <PageHeader
        extra={
          <>
            <RefreshButton
              isFetching={isFetching && loadedAt > 0}
              onClick={() => void queryClient.refetchQueries({ type: "active" })}
            />
            {canCreate ? (
              <LinkButton
                icon={<Plus aria-hidden size={16} />}
                state={drawerLocationState(location)}
                to={routes.resources.loads.create}
              >
                {t("overview.create")}
              </LinkButton>
            ) : null}
          </>
        }
        primary={
          <LinkButton to={routes.tmsFlow.dispatch} type="primary">
            {urgentCount > 0 ? t("overview.dispatchUrgent", { count: urgentCount }) : t("overview.dispatch")}
          </LinkButton>
        }
        summary={dayOf(now)}
        tabs={
          canSeeBusiness ? (
            <PageTabs
              activeKey={activeKey}
              items={[
                { key: "operations", label: t("overview.tabs.operations") },
                { key: "business", label: t("overview.tabs.business", { month: dayjs(now).month() + 1 }) },
              ]}
              label={t("overview.title")}
              onChange={openTab}
            />
          ) : null
        }
        title={t("overview.title")}
        updatedAt={loadedAt || undefined}
      />
      {isStale ? <Alert message={t("overview.stale", { time: time(loadedAt) })} showIcon type="warning" /> : null}
      {activeKey === "business" ? <BusinessTab now={dayjs(now).startOf("day").valueOf()} /> : <OperationsTab data={data} />}
    </div>
  );
};

/** Mở trong Lark trên điện thoại thì chỉ còn bốn con số và danh sách việc. */
export function OperationsDashboardPage() {
  const isPhone = useNarrowScreen();
  return useLarkShell() && isPhone ? <PhoneTasks /> : <Overview />;
}
