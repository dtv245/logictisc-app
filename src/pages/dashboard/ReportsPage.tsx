/** Báo cáo: tháng này lời lỗ ra sao. API báo cáo tính theo tháng nên trang chỉ có kỳ tháng. */
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";

import { RefreshButton } from "@/components/crud/RefreshButton";
import { BusinessTab } from "@/components/dashboard/BusinessTab";
import { ExportButton } from "@/components/dashboard/ExportButton";
import { PageHeader } from "@/components/ui/PageHeader";
import { useBusinessReports } from "@/hooks/dashboard/useBusinessReports";
import { profitableLanes } from "@/utils/dashboard/reports";

import "./Overview.scss";

const SHOWN_LANES = 5;
const REPORT_QUERIES = { queryKey: ["reports"], type: "active" } as const;

export function ReportsPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const isFetching = useIsFetching(REPORT_QUERIES) > 0;
  const today = dayjs().startOf("day");
  const reports = useBusinessReports(today.valueOf());
  const lanes = profitableLanes(reports.lanes.data, SHOWN_LANES);

  return (
    <div className="resource-list-page overview-page">
      <PageHeader
        extra={
          <RefreshButton
            isFetching={isFetching}
            onClick={() => void queryClient.refetchQueries(REPORT_QUERIES)}
          />
        }
        primary={<ExportButton lanes={lanes} reports={reports} />}
        summary={t("overview.business.monthYear", { month: today.month() + 1, year: today.year() })}
        title={t("navigation.items.reports")}
      />
      <BusinessTab lanes={lanes} now={today.valueOf()} reports={reports} />
    </div>
  );
}
