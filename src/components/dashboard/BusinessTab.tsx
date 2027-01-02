/** Các thẻ của trang Báo cáo: tháng này lời lỗ ra sao. Chỉ dựng khi người dùng được xem báo cáo tài chính. */
import dayjs from "dayjs";

import { BusinessKpis } from "@/components/dashboard/BusinessKpis";
import { CostCard, CustomerCard, ReceivablesCard } from "@/components/dashboard/MoneyCards";
import { DriverRankingCard, LanesCard } from "@/components/dashboard/RankingCards";
import { OnTimeCard, RevenueCard } from "@/components/dashboard/TrendCards";
import type { BusinessReports } from "@/hooks/dashboard/useBusinessReports";
import type { LaneRow } from "@/utils/dashboard/reports";

interface BusinessTabProps {
  lanes: readonly LaneRow[];
  now: number;
  reports: BusinessReports;
}

export const BusinessTab = ({ lanes, now, reports }: BusinessTabProps) => {
  const { trend } = reports;
  const today = dayjs(now);

  return (
    <div className="overview-grid">
      <BusinessKpis previousMonth={today.subtract(1, "month").month() + 1} reports={reports} />
      <RevenueCard now={now} points={trend.points} state={trend.financial} />
      <OnTimeCard points={trend.points} reports={reports} state={trend.onTime} />
      <CostCard report={reports.costs} />
      <CustomerCard report={reports.customers} />
      <ReceivablesCard report={reports.aging} />
      <LanesCard lanes={lanes} state={reports.lanes} />
      <DriverRankingCard month={today.month() + 1} ranking={reports.drivers} />
    </div>
  );
};
