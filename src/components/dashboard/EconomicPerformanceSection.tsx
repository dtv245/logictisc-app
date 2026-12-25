import React from "react";
import { Button, Dropdown, Select, Tooltip, type MenuProps, message } from "antd";
import { ChevronDown, Download, FileSpreadsheet, Printer, TrendingUp } from "lucide-react";
import { useTranslation } from "react-i18next";

import { EconomicCorridorsCard } from "@/components/dashboard/economic/EconomicCorridorsCard";
import { EconomicKpiCards, type LiveLoadCounts } from "@/components/dashboard/economic/EconomicKpiCards";
import { EconomicTrendChart } from "@/components/dashboard/economic/EconomicTrendChart";
import { TopDriversTable } from "@/components/dashboard/economic/TopDriversTable";
import { useEconomicOverview, type EconomicPeriodPreset } from "@/hooks/dashboard/useEconomicOverview";
import { useCurrentTenant } from "@/hooks/useCurrentTenant";
import { useExecutiveReportData } from "@/hooks/dashboard/useExecutiveReportData";
import { exportExecutiveReportXlsx } from "@/utils/dashboard/executiveReportXlsx";
import {
  exportCorridorsCsv,
  exportDriversLeaderboardCsv,
  exportEconomicOverviewCsv,
  triggerDashboardPrint,
} from "@/utils/dashboard/exportDashboardReport";
import "./EconomicPerformanceSection.scss";

export interface EconomicPerformanceSectionProps {
  className?: string;
  /** Live load counts from the dispatch queue; null while unknown. */
  loads: LiveLoadCounts;
}

/**
 * Economic overview of the operations dashboard. Every figure comes from the
 * backend reports (see useEconomicOverview); amounts are VND.
 */
export const EconomicPerformanceSection: React.FC<EconomicPerformanceSectionProps> = ({ className = "", loads }) => {
  const { t } = useTranslation();
  const [periodPreset, setPeriodPreset] = React.useState<EconomicPeriodPreset>("6m");
  const overview = useEconomicOverview(periodPreset);
  const { tenant } = useCurrentTenant();
  const { series, summary, corridors, drivers, period } = overview;
  const executiveReport = useExecutiveReportData(period.from, period.to);

  const exportMenuItems: MenuProps["items"] = [
    {
      key: "executive_xlsx",
      icon: <FileSpreadsheet size={15} color="#15803d" />,
      label: "Tải XLSX: 01. Tổng quan điều hành",
      disabled: executiveReport.isLoading || executiveReport.isForbidden,
      onClick: () => {
        exportExecutiveReportXlsx({
          ...executiveReport.data,
          companyName: tenant?.tenantName ?? "LogisticsX",
        });
        message.success(t("notifications.toasts.exportedExecutiveXlsx"));
      },
    },
    {
      key: "economic_csv",
      icon: <FileSpreadsheet size={15} color="#16a34a" />,
      label: "Xuất Excel/CSV: Doanh thu & Đúng hạn theo tháng",
      disabled: overview.financial.isForbidden && overview.otd.isForbidden,
      onClick: () => {
        exportEconomicOverviewCsv(series, `${period.from}_${period.to}`, summary);
        message.success(t("notifications.toasts.exportedEconomicCsv"));
      },
    },
    {
      key: "drivers_csv",
      icon: <FileSpreadsheet size={15} color="#2563eb" />,
      label: "Xuất Excel/CSV: Bảng xếp hạng tài xế",
      disabled: drivers.length === 0,
      onClick: () => {
        exportDriversLeaderboardCsv(drivers);
        message.success(t("notifications.toasts.exportedDriversCsv"));
      },
    },
    {
      key: "corridors_csv",
      icon: <FileSpreadsheet size={15} color="#d97706" />,
      label: "Xuất Excel/CSV: Tuyến vận chuyển trọng điểm",
      disabled: corridors.length === 0,
      onClick: () => {
        exportCorridorsCsv(corridors);
        message.success(t("notifications.toasts.exportedCorridorsCsv"));
      },
    },
    { type: "divider" },
    {
      key: "print_pdf",
      icon: <Printer size={15} color="#7c3aed" />,
      label: "In / Lưu PDF Báo cáo Quản trị (A4)",
      onClick: () => {
        message.info(t("notifications.toasts.preparingDashboardPrint"));
        setTimeout(triggerDashboardPrint, 150);
      },
    },
  ];

  return (
    <section className={`ops-economic-section ${className}`} aria-label="Tổng quan Kinh tế & Tăng trưởng Vận hành">
      <div className="ops-economic-section__header">
        <div className="ops-economic-section__title-group">
          <div className="ops-econ-icon-badge" aria-hidden="true">
            <TrendingUp size={20} />
          </div>
          <div>
            <h2>Tổng quan Kinh tế & Biểu đồ Tăng trưởng Vận hành</h2>
            <p>
              Doanh thu, lợi nhuận, giao đúng hạn và xếp hạng tài xế ({period.from} → {period.to})
            </p>
          </div>
        </div>

        <div className="ops-economic-section__controls">
          <Select aria-label="Khoảng thời gian báo cáo" value={periodPreset} onChange={setPeriodPreset} options={[
            { value: "30d", label: "30 ngày" },
            { value: "3m", label: "3 tháng" },
            { value: "6m", label: "6 tháng" },
            { value: "ytd", label: "Năm nay" },
          ]} />
          {periodPreset === "30d" && <Tooltip title="Nguồn tài chính hiện tổng hợp theo tháng lịch; kỳ 30 ngày hiển thị các tháng giao với khoảng ngày này."><span className="ops-economic-section__period-note">Theo tháng</span></Tooltip>}
          <Dropdown menu={{ items: exportMenuItems }} placement="bottomRight" arrow>
            <Button className="ops-btn-export" icon={<Download size={14} />}>
              <span>Xuất báo cáo</span>
              <ChevronDown size={13} />
            </Button>
          </Dropdown>
        </div>
      </div>

      <EconomicKpiCards summary={summary} financial={overview.financial} otd={overview.otd} loads={loads} periodPreset={periodPreset} />

      <div className="ops-economic-section__charts-grid">
        <EconomicTrendChart series={series} financial={overview.financial} otd={overview.otd} />
        <EconomicCorridorsCard corridors={corridors} state={overview.lanes} />
      </div>

      <TopDriversTable drivers={drivers} state={overview.ranking} isSample={overview.driversAreSample} />
    </section>
  );
};

export default EconomicPerformanceSection;
