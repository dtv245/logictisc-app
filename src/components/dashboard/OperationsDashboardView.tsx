import React, { useCallback, useMemo, useState } from "react";
import { Tabs } from "antd";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useDashboardData } from "@/hooks/dashboard/useDashboardData";
import { usePriorityShipments } from "@/hooks/dashboard/usePriorityShipments";
import { useTmsLoads, useTmsTrucks } from "@/hooks/tms-flow/useTmsQueries";
import { countTmsRiskQueue, summarizeTmsLoads } from "@/utils/tms-flow/status";
import { describeTmsError } from "@/utils/tms-flow/presentation";
import { DEFAULT_CURRENCY, INITIAL_DASHBOARD_FILTERS } from "@/constants/dashboard";
import { loadShowPath, routes } from "@/constants/routes";
import type { DashboardFilters } from "@/types/dashboard/dashboard.types";
import type { KpiItemProps } from "@/types/dashboard/primitives.types";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { KpiStrip } from "@/components/dashboard/KpiStrip";
import { OperationsBrief } from "@/components/dashboard/OperationsBrief";
import { FleetStatusCard } from "@/components/dashboard/FleetStatusCard";
import { DispatchTimeline } from "@/components/dashboard/DispatchTimeline";
import { PriorityShipmentCard } from "@/components/dashboard/PriorityShipmentCard";
import { EconomicPerformanceSection } from "@/components/dashboard/EconomicPerformanceSection";
import "./OperationsDashboardView.scss";

export interface OperationsDashboardViewProps {
  initialFilters?: Partial<DashboardFilters>;
  className?: string;
}

const getKpiState = (
  isLoading: boolean,
  error: unknown,
  value: number | null,
): KpiItemProps["state"] => {
  if (isLoading) return "loading";
  if (error) return "error";
  return value === null ? "unavailable" : "ready";
};

export const OperationsDashboardView: React.FC<OperationsDashboardViewProps> = ({
  initialFilters,
  className = "",
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("realtime");
  const filters: DashboardFilters = useMemo(
    () => {
      const today = dayjs();
      return {
        ...INITIAL_DASHBOARD_FILTERS,
        from: today.subtract(30, "day").format("YYYY-MM-DD"),
        to: today.format("YYYY-MM-DD"),
        currency: DEFAULT_CURRENCY,
        ...initialFilters,
      };
    },
    [initialFilters],
  );

  // Fetch real queries using existing useDashboardData
  const dashboardData = useDashboardData(filters, { enableFinancials: false });
  const { exceptions, refetchAll } = dashboardData;
  // Priority panel has a real load source; the other panels stay unavailable.
  const priorityShipments = usePriorityShipments();
  // Dispatch and the operations KPIs must read the same load queue so a load
  // counted as at risk on Dispatch is counted here too.
  const loads = useTmsLoads();
  const trucks = useTmsTrucks();
  const loadSummary = useMemo(
    () =>
      loads.data
        ? summarizeTmsLoads(
            loads.data.shipments,
            new Date(loads.data.generatedAt),
          )
        : null,
    [loads.data],
  );

  // Live counts for the economic overview; unknown stays null, never a sample number.
  // Delivered/in-transit can only be counted over the loads that were fetched, so when
  // the collection is truncated every figure uses that same sample and the card says so;
  // the server total is never mixed in (it would push unloaded rows into "other").
  const economicLoadCounts = useMemo(
    () => {
      if (!loads.data || !loadSummary) {
        return { total: null, delivered: null, inTransit: null, other: null };
      }
      const { shipments, collection } = loads.data;
      const truncated = collection.truncated === true;
      const total = truncated ? shipments.length : collection.totalItems;
      const delivered = shipments.filter((shipment) => shipment.status === "delivered").length;
      const inTransit = loadSummary.inTransit;
      return {
        total,
        delivered,
        inTransit,
        other: Math.max(0, total - delivered - inTransit),
        truncated,
        serverTotal: collection.totalItems,
      };
    },
    [loads.data, loadSummary],
  );

  // KPI chỉ dùng field có trong response hiện tại; thiếu field không được thay bằng số mẫu.
  const kpiItems: KpiItemProps[] = useMemo(() => {
    const exceptionsCount = typeof exceptions.data?.totalExceptions === "number" && Number.isFinite(exceptions.data.totalExceptions)
      ? exceptions.data.totalExceptions
      : null;

    const liveValue = (pick: (summary: NonNullable<typeof loadSummary>) => number) =>
      loadSummary ? pick(loadSummary) : null;
    const liveState = (value: number | null) =>
      getKpiState(loads.isLoading, loads.error, value);
    const inTransit = liveValue((summary) => summary.inTransit);
    const atRisk = liveValue(countTmsRiskQueue);
    const deliveredToday = liveValue((summary) => summary.deliveredToday);

    return [
      {
        label: t("dashboard.opsView.kpi.inTransit"),
        value: inTransit,
        state: liveState(inTransit),
      },
      {
        label: t("dashboard.opsView.kpi.atRisk"),
        value: atRisk,
        context: t("dashboard.opsView.kpi.atRiskContext"),
        state: liveState(atRisk),
        href: atRisk !== null && atRisk > 0 ? routes.resources.loads.list : undefined,
      },
      {
        label: t("dashboard.opsView.kpi.deliveredToday"),
        value: deliveredToday,
        state: liveState(deliveredToday),
      },
      {
        // Không có API/field xác nhận trạng thái "sẵn sàng gán"; giữ trạng thái
        // chưa có dữ liệu thay vì suy ra từ tổng số xe.
        label: t("dashboard.opsView.kpi.assignableVehicles"),
        value: null,
        state: "unavailable",
        href: routes.resources.trucks.list,
      },
      {
        label: t("dashboard.opsView.kpi.exceptions"),
        value: exceptionsCount,
        context: t("dashboard.opsView.kpi.exceptionsContext"),
        // Không có quyền reports:OPERATIONS_VIEW → "chưa có dữ liệu", không quay skeleton mãi.
        state: exceptions.isForbidden
          ? "unavailable"
          : getKpiState(exceptions.isLoading, exceptions.error, exceptionsCount),
        href: exceptionsCount !== null && exceptionsCount > 0 ? routes.resources.loads.list : undefined,
      },
    ];
  }, [exceptions, loadSummary, loads.isLoading, loads.error, t]);

  const retryAll = useCallback(() => {
    void loads.refetch();
    refetchAll();
  }, [loads, refetchAll]);

  const handleSelectShipment = useCallback(
    (shipmentId: string) => {
      navigate(loadShowPath(shipmentId));
    },
    [navigate],
  );

  const handleTrucksRetry = useCallback(() => {
    void trucks.refetch();
  }, [trucks]);

  return (
    <div className={`ops-dashboard-layout ${className}`}>
      {/* 1. Orientation: page title, date, search, and primary actions. */}
      <div className="ops-grid-area-header">
        <DashboardHeader />
      </div>

      {/* 2. Summary: current operating metrics before the actionable detail. */}
      <Tabs activeKey={activeTab} className="ops-dashboard-tabs" onChange={setActiveTab} items={[
        { key: "realtime", label: "Vận hành Realtime" },
        { key: "economics", label: "Phân tích Kinh tế & Hiệu suất" },
      ]} />
      {activeTab === "realtime" ? <>
      <div className="ops-grid-area-kpi">
        <KpiStrip items={kpiItems} onRetry={retryAll} />
        {loads.data ? (
          <p className="ops-kpi-scope">
            {loads.data.collection.truncated
              ? t("dashboard.opsView.kpi.loadScopeTruncated", {
                  shown: loads.data.collection.items.length,
                  total: loads.data.collection.totalItems,
                })
              : t("dashboard.opsView.kpi.loadScope", {
                  count: loads.data.shipments.length,
                })}
          </p>
        ) : null}
      </div>

      {/* 3. Economic & Performance Overview: Revenue, Trips, Top Drivers */}
      {/* 4. Action: highlight the load that should be handled first. */}
      <div className="ops-grid-area-priority">
        <PriorityShipmentCard
          error={priorityShipments.error}
          isLoading={priorityShipments.isLoading}
          isUnavailable={priorityShipments.isUnavailable}
          locale={priorityShipments.locale}
          onRetry={priorityShipments.retry}
          onSelectShipment={handleSelectShipment}
          shipments={priorityShipments.shipments}
        />
      </div>

      {/* 5. Context: operational analysis beside the fleet status card. */}
      <div className="ops-grid-area-brief">
        {/* No backend endpoint produces this analysis yet; the panel shows its empty state. */}
        <OperationsBrief />
      </div>

      <div className="ops-grid-area-map">
        <FleetStatusCard
          trucks={trucks.data?.items ?? []}
          shipments={loads.data?.shipments ?? []}
          isLoading={trucks.isLoading}
          error={!trucks.data && trucks.error ? describeTmsError(trucks.error) : undefined}
          onRetry={handleTrucksRetry}
        />
      </div>

      {/* 6. Schedule: finish with driver availability and dispatch blocks. */}
      <div className="ops-grid-area-timeline">
        {/* No backend endpoint returns a per-driver day schedule yet; empty state until it does. */}
        <DispatchTimeline />
      </div>
      </> : <div className="ops-grid-area-economic"><EconomicPerformanceSection loads={economicLoadCounts} /></div>}
    </div>
  );
};

export default OperationsDashboardView;
