import React, { useCallback, useMemo } from "react";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useDashboardData } from "@/hooks/dashboard/useDashboardData";
import { usePriorityShipments } from "@/hooks/dashboard/usePriorityShipments";
import { useTmsLoads, useTmsTrucks } from "@/hooks/tms-flow/useTmsQueries";
import { countTmsRiskQueue, summarizeTmsLoads } from "@/utils/tms-flow/status";
import { toNetworkVehicles } from "@/utils/tms-flow/map";
import { describeTmsError } from "@/utils/tms-flow/presentation";
import { DEFAULT_CURRENCY, INITIAL_DASHBOARD_FILTERS } from "@/constants/dashboard";
import type { DashboardFilters } from "@/types/dashboard/dashboard.types";
import type { KpiItemProps } from "@/types/dashboard/primitives.types";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { KpiStrip } from "@/components/dashboard/KpiStrip";
import { OperationsBrief } from "@/components/dashboard/OperationsBrief";
import { NetworkMiniMap } from "@/components/dashboard/NetworkMiniMap";
import { DispatchTimeline } from "@/components/dashboard/DispatchTimeline";
import { PriorityShipmentCard } from "@/components/dashboard/PriorityShipmentCard";
import { EconomicPerformanceSection } from "@/components/dashboard/EconomicPerformanceSection";
import type { DriverTimelineRow } from "@/types/dashboard/operations-panels.types";
import "./OperationsDashboardView.scss";

const DEMO_BRIEF_DATA = {
  summary:
    "Hệ thống AI Dispatch đã tối ưu 18 lộ trình hôm nay, giảm 14% thời gian chờ tại cảng và tiết kiệm ~$3,200 chi phí nhiên liệu.",
  confidenceScore: 96,
  agentCount: 4,
  updatedAtLabel: "Vừa cập nhật",
  causes: [
    { label: "Tắc nghẽn tại Cảng Cát Lái & nút giao An Phú", count: 8, share: 0.42 },
    { label: "Chờ kiểm hóa và xếp dỡ kho trung chuyển", count: 5, share: 0.28 },
    { label: "Ảnh hưởng thời tiết mưa lớn tuyến Miền Trung", count: 3, share: 0.18 },
    { label: "Khách hàng dời khung giờ giao nhận đột xuất", count: 2, share: 0.12 },
  ],
  actions: [
    {
      id: "act-1",
      title: "Điều chuyển tuyến tránh Vành Đai 3",
      hint: "Tiết kiệm 45 phút cho các xe hướng Cát Lái",
      kind: "reroute" as const,
    },
    {
      id: "act-2",
      title: "Gán xe 51D-492.30 tiếp nhận đơn gấp",
      hint: "Đáp ứng SLA giao trong 2 giờ tại KCN VSIP",
      kind: "reassign" as const,
    },
    {
      id: "act-3",
      title: "Gửi thông báo ETA cập nhật cho khách hàng",
      hint: "Tự động thông báo qua Zalo/Lark webhook",
      kind: "notify" as const,
    },
  ],
};

const DEMO_TIMELINE_DRIVERS: DriverTimelineRow[] = [
  {
    driverId: "drv-1",
    driverName: "Nguyễn Văn Thành",
    vehiclePlate: "29C-882.14",
    statusTag: { text: "Đang chạy", tone: "positive" },
    blocks: [
      { id: "b1", driverId: "drv-1", label: "Lái xe HCM → ĐN", kind: "active", startAt: "06:30", endAt: "11:45" },
      { id: "b2", driverId: "drv-1", label: "Nghỉ trưa", kind: "scheduled", startAt: "11:45", endAt: "12:45" },
      { id: "b3", driverId: "drv-1", label: "Lái xe chặng 2", kind: "active", startAt: "12:45", endAt: "17:30" },
    ],
  },
  {
    driverId: "drv-2",
    driverName: "Trần Quốc Huy",
    vehiclePlate: "51D-492.30",
    statusTag: { text: "Sẵn sàng", tone: "ai" },
    blocks: [
      { id: "b4", driverId: "drv-2", label: "Xếp hàng Kho A", kind: "scheduled", startAt: "07:00", endAt: "09:30" },
      { id: "b5", driverId: "drv-2", label: "Giao KCN VSIP", kind: "ai-suggested", startAt: "10:00", endAt: "14:15" },
      { id: "b6", driverId: "drv-2", label: "Chờ lệnh mới", kind: "scheduled", startAt: "14:30", endAt: "18:00" },
    ],
  },
  {
    driverId: "drv-3",
    driverName: "Lê Hoàng Nam",
    vehiclePlate: "43C-319.85",
    statusTag: { text: "Bốc dỡ", tone: "warning" },
    blocks: [
      { id: "b7", driverId: "drv-3", label: "Vận chuyển", kind: "scheduled", startAt: "06:00", endAt: "10:30" },
      { id: "b8", driverId: "drv-3", label: "Dỡ hàng Depot", kind: "delayed", startAt: "10:30", endAt: "13:30", delayMinutes: 20 },
      { id: "b9", driverId: "drv-3", label: "Về bãi xe", kind: "scheduled", startAt: "14:00", endAt: "16:45" },
    ],
  },
  {
    driverId: "drv-4",
    driverName: "Phạm Minh Tuấn",
    vehiclePlate: "60C-721.09",
    statusTag: { text: "Sẵn sàng", tone: "positive" },
    blocks: [
      { id: "b10", driverId: "drv-4", label: "Tuyến nội đô", kind: "active", startAt: "08:00", endAt: "12:00" },
      { id: "b11", driverId: "drv-4", label: "Nghỉ ca", kind: "scheduled", startAt: "12:00", endAt: "13:30" },
      { id: "b12", driverId: "drv-4", label: "Giao hàng chặng 2", kind: "scheduled", startAt: "13:30", endAt: "17:30" },
    ],
  },
  {
    driverId: "drv-5",
    driverName: "Vũ Đình Khoa",
    vehiclePlate: "14C-605.42",
    statusTag: { text: "Bảo dưỡng", tone: "negative" },
    blocks: [
      { id: "b13", driverId: "drv-5", label: "Kiểm tra định kỳ", kind: "scheduled", startAt: "07:30", endAt: "11:30" },
      { id: "b14", driverId: "drv-5", label: "Bảo dưỡng máy", kind: "overrun", startAt: "13:00", endAt: "17:00" },
    ],
  },
];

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
  const { otd, exceptions, refetchAll } = dashboardData;
  // Priority panel has a real load source; the other panels stay unavailable.
  const priorityShipments = usePriorityShipments();
  // Dispatch and the operations KPIs must read the same load queue so a load
  // counted as at risk on Dispatch is counted here too.
  const loads = useTmsLoads();
  const trucks = useTmsTrucks();
  const networkVehicles = useMemo(
    () => toNetworkVehicles(trucks.data?.items ?? []),
    [trucks.data?.items],
  );
  const onRoadCount = useMemo(
    () => networkVehicles.filter((vehicle) => vehicle.status === "moving").length,
    [networkVehicles],
  );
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
  const economicLoadCounts = useMemo(
    () => ({
      total: loads.data?.collection.totalItems ?? null,
      delivered: loads.data ? loads.data.shipments.filter((shipment) => shipment.status === "delivered").length : null,
      inTransit: loadSummary?.inTransit ?? null,
    }),
    [loads.data, loadSummary],
  );

  // KPI chỉ dùng field có trong response hiện tại; thiếu field không được thay bằng số mẫu.
  const kpiItems: KpiItemProps[] = useMemo(() => {
    const otdValue = typeof otd.data?.otdPercentage === "number" && Number.isFinite(otd.data.otdPercentage)
      ? Math.round(otd.data.otdPercentage)
      : null;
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
      },
      {
        label: t("dashboard.opsView.kpi.onTime"),
        value: otdValue,
        context: t("dashboard.opsView.kpi.periodContext"),
        state: getKpiState(otd.isLoading, otd.error, otdValue),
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
      },
      {
        label: t("dashboard.opsView.kpi.exceptions"),
        value: exceptionsCount,
        context: t("dashboard.opsView.kpi.exceptionsContext"),
        state: getKpiState(exceptions.isLoading, exceptions.error, exceptionsCount),
      },
    ];
  }, [otd, exceptions, loadSummary, loads.isLoading, loads.error, t]);

  const retryAll = useCallback(() => {
    void loads.refetch();
    refetchAll();
  }, [loads, refetchAll]);

  const handleSelectShipment = useCallback(
    (shipmentId: string) => {
      navigate(`/tms/shipments/${shipmentId}`);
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
      <div className="ops-grid-area-economic">
        <EconomicPerformanceSection loads={economicLoadCounts} />
      </div>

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

      {/* 5. Context: operational analysis beside the network map. */}
      <div className="ops-grid-area-brief">
        <OperationsBrief
          summary={DEMO_BRIEF_DATA.summary}
          confidenceScore={DEMO_BRIEF_DATA.confidenceScore}
          agentCount={DEMO_BRIEF_DATA.agentCount}
          updatedAtLabel={DEMO_BRIEF_DATA.updatedAtLabel}
          causes={DEMO_BRIEF_DATA.causes}
          actions={DEMO_BRIEF_DATA.actions}
        />
      </div>

      <div className="ops-grid-area-map">
        <NetworkMiniMap
          error={!trucks.data && trucks.error ? describeTmsError(trucks.error) : undefined}
          isLoading={trucks.isLoading}
          onRetry={handleTrucksRetry}
          onRoadCount={onRoadCount}
          vehicles={networkVehicles}
        />
      </div>

      {/* 6. Schedule: finish with driver availability and dispatch blocks. */}
      <div className="ops-grid-area-timeline">
        <DispatchTimeline
          totalDriversCount={42}
          shownDriversCount={5}
          drivers={DEMO_TIMELINE_DRIVERS}
        />
      </div>
    </div>
  );
};

export default OperationsDashboardView;
