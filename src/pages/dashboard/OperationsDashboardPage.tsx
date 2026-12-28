/** Tổng quan: bây giờ phải làm gì trước, và tháng này kinh doanh ra sao. */
import { PlusOutlined, ReloadOutlined } from "@ant-design/icons";
import { useCan } from "@refinedev/core";
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import { Alert, Button, Tabs } from "antd";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

import { BusinessTab } from "@/components/dashboard/BusinessTab";
import { OperationsTab } from "@/components/dashboard/OperationsTab";
import { PhoneTasks } from "@/components/dashboard/PhoneTasks";
import { LinkButton } from "@/components/ui/LinkButton";
import { PageHeader } from "@/components/ui/PageHeader";
import { routes } from "@/constants/routes";
import { useOperationsToday } from "@/hooks/dashboard/useOperationsToday";
import { useOverviewFormat } from "@/hooks/dashboard/useOverviewFormat";
import { useLarkShell } from "@/hooks/lark/useLarkShell";
import { useNarrowScreen } from "@/hooks/ui/useNarrowScreen";

import "./Overview.scss";

const TITLE_ID = "overview-title";

const Overview = () => {
  const { t } = useTranslation();
  const { dayOf, time } = useOverviewFormat();
  const queryClient = useQueryClient();
  const isFetching = useIsFetching({ type: "active" }) > 0;
  const [search, setSearch] = useSearchParams();
  const canCreate = useCan({ action: "create", resource: "loads" }).data?.can === true;
  const canSeeBusiness = useCan({ action: "FINANCIAL_VIEW", resource: "reports" }).data?.can === true;
  const data = useOperationsToday();
  const { isStale, loadedAt, now, urgentCount } = data;

  const operations = <OperationsTab data={data} />;
  const activeKey = canSeeBusiness && search.get("tab") === "business" ? "business" : "operations";
  const openTab = (key: string) =>
    setSearch((previous) => {
      const next = new URLSearchParams(previous);
      if (key === "business") next.set("tab", key);
      else next.delete("tab");
      return next;
    }, { replace: true });

  return (
    <main aria-labelledby={TITLE_ID} className="resource-list-page overview-page">
      <PageHeader
        extra={
          <>
            <Button
              icon={<ReloadOutlined />}
              loading={isFetching && loadedAt > 0}
              onClick={() => void queryClient.refetchQueries({ type: "active" })}
            >
              {t("overview.reload")}
            </Button>
            {canCreate ? (
              <LinkButton icon={<PlusOutlined />} to={routes.resources.loads.create}>{t("overview.create")}</LinkButton>
            ) : null}
            <LinkButton to={routes.tmsFlow.dispatch} type="primary">
              {urgentCount > 0 ? t("overview.dispatchUrgent", { count: urgentCount }) : t("overview.dispatch")}
            </LinkButton>
          </>
        }
        id={TITLE_ID}
        showTitle
        summary={loadedAt ? t("overview.loadedAt", { day: dayOf(now), time: time(loadedAt) }) : dayOf(now)}
        title={t("overview.title")}
      />
      {isStale ? <Alert message={t("overview.stale", { time: time(loadedAt) })} showIcon type="warning" /> : null}
      {canSeeBusiness ? (
        <Tabs
          activeKey={activeKey}
          destroyOnHidden
          items={[
            { children: operations, key: "operations", label: t("overview.tabs.operations") },
            {
              children: <BusinessTab now={dayjs(now).startOf("day").valueOf()} />,
              key: "business",
              label: t("overview.tabs.business", { month: dayjs(now).month() + 1 }),
            },
          ]}
          onChange={openTab}
        />
      ) : operations}
    </main>
  );
};

/** Mở trong Lark trên điện thoại thì chỉ còn bốn con số và danh sách việc. */
export function OperationsDashboardPage() {
  const isPhone = useNarrowScreen();
  return useLarkShell() && isPhone ? <PhoneTasks /> : <Overview />;
}
