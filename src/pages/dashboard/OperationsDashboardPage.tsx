/** Tổng quan: bây giờ phải làm gì trước. */
import { useCan } from "@refinedev/core";
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import { Alert } from "antd";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Navigate, useLocation, useSearchParams } from "react-router-dom";

import { RefreshButton } from "@/components/crud/RefreshButton";
import { OperationsTab } from "@/components/dashboard/OperationsTab";
import { PhoneTasks } from "@/components/dashboard/PhoneTasks";
import { LinkButton } from "@/components/ui/LinkButton";
import { PageHeader } from "@/components/ui/PageHeader";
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
  const [search] = useSearchParams();
  const canCreate = useCan({ action: "create", resource: "loads" }).data?.can === true;
  const canSeeReports = useCan({ action: "FINANCIAL_VIEW", resource: "reports" }).data?.can === true;
  const data = useOperationsToday();
  const { isStale, loadedAt, now, urgentCount } = data;

  // Báo cáo từng là một tab của màn này.
  if (canSeeReports && search.get("tab") === "business") return <Navigate replace to={routes.reports} />;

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
        title={t("overview.title")}
        updatedAt={loadedAt || undefined}
      />
      {isStale ? <Alert message={t("overview.stale", { time: time(loadedAt) })} showIcon type="warning" /> : null}
      <OperationsTab data={data} />
    </div>
  );
};

/** Mở trong Lark trên điện thoại thì chỉ còn bốn con số và danh sách việc. */
export function OperationsDashboardPage() {
  const isPhone = useNarrowScreen();
  return useLarkShell() && isPhone ? <PhoneTasks /> : <Overview />;
}
