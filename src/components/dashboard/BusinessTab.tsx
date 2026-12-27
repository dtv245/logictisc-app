/** Tab "Kinh doanh": tháng này lời lỗ ra sao. Chỉ dựng khi người dùng được xem báo cáo tài chính. */
import dayjs from "dayjs";

import { BusinessKpis } from "@/components/dashboard/BusinessKpis";
import { ExportButton } from "@/components/dashboard/ExportButton";
import { CostCard, CustomerCard, ReceivablesCard } from "@/components/dashboard/MoneyCards";
import { DriverRankingCard, LanesCard } from "@/components/dashboard/RankingCards";
import { OnTimeCard, RevenueCard } from "@/components/dashboard/TrendCards";
import { useBusinessReports } from "@/hooks/dashboard/useBusinessReports";
import { profitableLanes } from "@/utils/dashboard/reports";

const SHOWN_LANES = 5;

export const BusinessTab = ({ now }: { now: number }) => {
  const reports = useBusinessReports(now);
  const { trend } = reports;
  const lanes = profitableLanes(reports.lanes.data, SHOWN_LANES);
  const today = dayjs(now);

  return (
    <div className="overview-grid">
      <div className="overview-toolbar"><ExportButton lanes={lanes} reports={reports} /></div>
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
