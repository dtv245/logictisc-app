/** Tải số liệu đang xem của tab kinh doanh về máy. Bảng nào chưa có dữ liệu thì không bấm được. */
import { DownloadOutlined } from "@ant-design/icons";
import { Button, Dropdown, type MenuProps } from "antd";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";

import type { BusinessReports } from "@/hooks/dashboard/useBusinessReports";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import type { CardState } from "@/types/dashboard/overview.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { buildCsvContent, downloadCsvFile, type CsvCell } from "@/utils/export/csv";
import { exportExecutiveReportXlsx } from "@/utils/dashboard/executiveReportXlsx";
import { driverKm, grossProfit, type LaneRow } from "@/utils/dashboard/reports";

interface ExportButtonProps {
  lanes: readonly LaneRow[];
  reports: BusinessReports;
}

export const ExportButton = ({ lanes, reports }: ExportButtonProps) => {
  const { t } = useTranslation();
  const { tenant } = useCurrentTenant();
  const text = (key: string) => t(`overview.business.${key}`);
  const { from, to } = reports.period;
  const drivers = reports.drivers.data?.drivers ?? [];

  const save = (name: string, headers: string[], rows: CsvCell[][]) =>
    downloadCsvFile(`${name}_${from}_${to}.csv`, buildCsvContent(headers, rows));
  const block = <T,>({ data, error }: CardState & { data?: T }) => ({
    data: data ?? null,
    error: error ? apiErrorText(error, t, t("overview.loadError")) : null,
  });

  const items: MenuProps["items"] = [
    {
      disabled: [reports.executive, reports.customers, reports.costs, reports.aging].some(({ isLoading }) => isLoading),
      key: "workbook",
      label: t("overview.export.workbook"),
      onClick: () =>
        exportExecutiveReportXlsx({
          companyName: tenant?.tenantName ?? "",
          costs: block(reports.costs),
          executive: block(reports.executive),
          exportedAt: dayjs().format("YYYY-MM-DD HH:mm:ss"),
          from,
          receivables: block(reports.aging),
          revenue: block(reports.customers),
          to,
        }),
    },
    {
      disabled: Boolean(reports.trend.financial.error) || reports.trend.financial.isLoading,
      key: "trend",
      label: t("overview.export.trend"),
      onClick: () =>
        save(
          "doanh-thu-chi-phi",
          [text("monthColumn"), text("revenue"), text("cost"), text("profit"), `${text("onTime")} (%)`],
          reports.trend.points.map(({ cost, key, onTime, revenue }) => [
            key, revenue, cost, grossProfit(revenue, cost)?.amount, onTime,
          ]),
        ),
    },
    {
      disabled: lanes.length === 0,
      key: "lanes",
      label: t("overview.export.lanes"),
      onClick: () =>
        save(
          "tuyen-co-lai",
          [text("lane"), text("orders"), "km", text("revenue"), text("profitColumn"), `${text("margin")} (%)`],
          lanes.map(({ destination, km, loadCount, margin, origin, profit, revenue }) => [
            [origin, destination].map((place) => place ?? text("unknownPlace")).join(" - "),
            loadCount, km, revenue, profit, margin,
          ]),
        ),
    },
    {
      disabled: drivers.length === 0,
      key: "drivers",
      label: t("overview.export.drivers"),
      onClick: () =>
        save(
          "tai-xe",
          [t("overview.drivers.name"), text("score"), text("orders"), "km", `${text("onTime")} (%)`, text("revenue")],
          drivers.map((driver) => [
            driver.driverName, driver.score, driver.completedLoads, driverKm(driver), driver.onTimePercent, driver.revenue,
          ]),
        ),
    },
  ];

  return (
    <Dropdown menu={{ items }} trigger={["click"]}>
      <Button icon={<DownloadOutlined />}>{t("overview.export.button")}</Button>
    </Dropdown>
  );
};
