/** Màn Lợi nhuận: lãi theo đơn, theo xe và theo tuyến, ngăn bên phải nói vì sao một đơn lỗ. */
import { useCan, useList } from "@refinedev/core";
import { Skeleton, Typography } from "antd";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";

import { RefreshButton } from "@/components/crud/RefreshButton";
import { ResourceStatusTabs } from "@/components/crud/ResourceStatusTabs";
import { ProfitDrawer } from "@/components/profitability/ProfitDrawer";
import { ProfitStats } from "@/components/profitability/ProfitStats";
import { ProfitTable } from "@/components/profitability/ProfitTable";
import { ForbiddenState } from "@/components/ui/ErrorStates";
import { PageHeader } from "@/components/ui/PageHeader";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { DEFAULT_LIST_PAGE_SIZE } from "@/constants/pagination";
import { recordPath, routes } from "@/constants/routes";
import { useLaneProfit, useLoadProfit, useTruckProfit } from "@/hooks/profitability/useProfitReports";
import { useQuickViewParam } from "@/hooks/crud/useQuickViewParam";
import type { Load } from "@/types/loads/load.types";
import { placeName } from "@/utils/loads/loadListRow";
import { normalizePage, normalizePageSize } from "@/utils/http/querySerializer";

const TITLE_ID = "profit-title";
const TABS = ["trucks", "lanes"] as const;

/** Tuyến của các đơn trong trang. Báo cáo chỉ có số đơn, còn danh sách đơn xếp cùng thứ tự nên đọc đúng trang đó. */
const useLoadPlaces = (page: number, pageSize: number, isOpen: boolean) => {
  const canList = useCan({ action: "list", resource: "loads" }).data?.can === true;
  const { data } = useList<Load>({
    errorNotification: false,
    pagination: { current: page, pageSize },
    queryOptions: { enabled: canList && isOpen, retry: false },
    resource: "loads",
  });
  return useMemo(() => new Map(data?.data.map((load) => [load.id, load])), [data]);
};

const ProfitabilityReport = () => {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const { closeView, openView, viewId, viewLink } = useQuickViewParam();
  const tab = TABS.find((name) => name === params.get("tab")) ?? "loads";
  const page = normalizePage(Number(params.get("current") ?? 1));
  const pageSize = normalizePageSize(Number(params.get("pageSize") ?? DEFAULT_LIST_PAGE_SIZE));

  const lanes = useLaneProfit();
  const trucks = useTruckProfit(tab === "trucks");
  const loads = useLoadProfit({ page, pageSize });
  const places = useLoadPlaces(page, pageSize, tab === "loads");
  const report = { lanes, loads, trucks }[tab];

  const routeOf = (from: string | null | undefined, to: string | null | undefined) =>
    t("profit.route", { from: from || t("profit.noPlace"), to: to || t("profit.noPlace") });
  const loadRoute = (id: string) => {
    const load = places.get(id);
    return load && routeOf(placeName(load.originAddressCity), placeName(load.destinationAddressCity));
  };
  const countText = (count: number) => t("profit.loadCount", { count });

  return (
    <main aria-labelledby={TITLE_ID} className="resource-list-page">
      <PageHeader
        breadcrumb={[t("navigation.zones.finance"), t("profit.title")]}
        id={TITLE_ID}
        showTitle
        summary={t("profit.scope")}
        title={t("profit.title")}
      />
      <ProfitStats lanes={lanes} />
      <div className="resource-list-card">
        <ResourceStatusTabs
          allLabel={t("profit.tabs.loads")}
          counts={{
            ...(loads.total === undefined ? {} : { all: loads.total }),
            ...(trucks.rows ? { trucks: trucks.rows.length } : {}),
            ...(lanes.rows ? { lanes: lanes.rows.length } : {}),
          }}
          extra={
            <>
              <Typography.Text className="resource-list-tabs__note" type="secondary">{t("profit.unit")}</Typography.Text>
              <RefreshButton isFetching={report.isFetching} onClick={report.refetch} />
            </>
          }
          label={t("profit.tabsLabel")}
          labelOf={(name) => t(`profit.tabs.${name}`)}
          onChange={(name) => setParams(name ? { tab: name } : {})}
          statuses={TABS}
          value={tab === "loads" ? undefined : tab}
        />
        {tab === "loads" ? (
          <ProfitTable
            emptyText={t("profit.empty.loads")}
            nameOf={({ key, number }) => (
              <TwoLineCell main={<Link className="table-number-link" {...viewLink(key)}>{number ?? "—"}</Link>} sub={loadRoute(key)} />
            )}
            nameTitle={t("profit.columns.load")}
            onRowClick={({ key }) => openView(key)}
            pagination={{
              current: page,
              onChange: (nextPage, nextSize) =>
                setParams({ current: String(nextSize === pageSize ? nextPage : 1), pageSize: String(nextSize) }),
              pageSize,
              total: loads.total ?? 0,
            }}
            report={loads}
            totalLabel={(count) => t("profit.totals.loads", { count })}
          />
        ) : null}
        {tab === "trucks" ? (
          <ProfitTable
            emptyText={t("profit.empty.trucks")}
            nameOf={({ loadCount, name, truckId }) =>
              truckId ? (
                <TwoLineCell
                  main={<Link className="table-number-link" to={recordPath(routes.resources.trucks.show, truckId)}>{name ?? "—"}</Link>}
                  sub={countText(loadCount)}
                />
              ) : (
                <TwoLineCell main={t("profit.noTruck")} sub={countText(loadCount)} />
              )}
            nameTitle={t("profit.columns.truck")}
            report={trucks}
            totalLabel={(count) => t("profit.totals.trucks", { count })}
          />
        ) : null}
        {tab === "lanes" ? (
          <ProfitTable
            emptyText={t("profit.empty.lanes")}
            nameOf={({ from, loadCount, to }) => <TwoLineCell main={routeOf(from, to)} sub={countText(loadCount)} />}
            nameTitle={t("profit.columns.lane")}
            report={lanes}
            totalLabel={(count) => t("profit.totals.lanes", { count })}
          />
        ) : null}
      </div>
      <ProfitDrawer id={viewId} onClose={closeView} rows={loads.rows ?? []} />
    </main>
  );
};

export function ProfitabilityPage() {
  const access = useCan({ action: "PROFITABILITY_VIEW", resource: "profitability" });
  if (access.isLoading) return <Skeleton active />;
  return access.data?.can === true ? <ProfitabilityReport /> : <ForbiddenState />;
}
