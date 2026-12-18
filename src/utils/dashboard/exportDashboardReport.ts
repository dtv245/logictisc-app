import dayjs from "dayjs";

import type {
  CorridorRow,
  DriverRow,
  EconomicPeriodRow,
  EconomicSummary,
} from "@/utils/dashboard/economicOverview";

/**
 * Escapes a single CSV cell value according to RFC 4180.
 * Wraps values with double quotes if they contain commas, double quotes, or newlines.
 */
export function formatCsvCell(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Converts headers and row matrix into an RFC 4180 CSV string with UTF-8 BOM.
 */
export function buildCsvContent(headers: string[], rows: (string | number | undefined | null)[][]): string {
  const headerLine = headers.map(formatCsvCell).join(",");
  const rowLines = rows.map((row) => row.map(formatCsvCell).join(","));
  return [headerLine, ...rowLines].join("\r\n");
}

/**
 * Downloads a CSV string in the browser with UTF-8 Byte Order Mark (\uFEFF)
 * ensuring full compatibility with Microsoft Excel for Vietnamese characters.
 */
export function downloadCsvFile(filename: string, csvContent: string): void {
  const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Generates formatted timestamp string for filenames: YYYYMMDD_HHmm
 */
export function getReportTimestamp(): string {
  return dayjs().format("YYYYMMDD_HHmm");
}

const percentCell = (value: number | null) => (value === null ? "" : `${value}%`);
const moneyCell = (value: number | null) => (value === null ? "" : Math.round(value));

/**
 * Export the monthly revenue, cost and on-time series to Excel/CSV.
 * Money amounts are VND and are written unchanged; a value the backend did not
 * provide is left blank, never written as 0.
 */
export function exportEconomicOverviewCsv(
  series: EconomicPeriodRow[],
  periodLabel: string,
  summary?: EconomicSummary,
): void {
  const timestamp = getReportTimestamp();

  const headers = [
    "Kỳ / Thời gian",
    "Doanh thu (₫)",
    "Chi phí vận hành (₫)",
    "Lợi nhuận ròng (₫)",
    "Lô hàng đúng hạn",
    "Lô hàng đến hạn",
    "Tỷ lệ đúng giờ OTD (%)",
    "Tăng trưởng doanh thu (%)",
  ];

  const rows = series.map((item) => [
    item.label,
    moneyCell(item.revenue),
    moneyCell(item.operatingCost),
    moneyCell(item.netProfit),
    item.onTimeLoads,
    item.eligibleLoads,
    percentCell(item.otdPercent),
    percentCell(item.growthRate),
  ]);

  if (summary) {
    rows.push([
      "TỔNG CỘNG",
      moneyCell(summary.totalRevenue),
      moneyCell(summary.totalCost),
      moneyCell(summary.netProfit),
      summary.onTimeLoads,
      summary.eligibleLoads,
      percentCell(summary.otdPercent),
      percentCell(summary.growthRate),
    ]);
  }

  const csv = buildCsvContent(headers, rows);
  const safeRange = periodLabel.replace(/[^a-zA-Z0-9]/g, "_");
  downloadCsvFile(`Bao_Cao_Kinh_Te_Doanh_Thu_TMS_${safeRange}_${timestamp}.csv`, csv);
}

/**
 * Export the driver ranking (`/reports/drivers/ranking`) to Excel/CSV.
 */
export function exportDriversLeaderboardCsv(drivers: DriverRow[]): void {
  const timestamp = getReportTimestamp();

  const headers = [
    "Thứ hạng",
    "Mã tài xế",
    "Họ và tên tài xế",
    "Lô hàng hoàn thành",
    "Doanh thu đóng góp (₫)",
    "Tỷ lệ đúng giờ (%)",
    "Điểm xếp hạng (0-100)",
    "Số sự cố",
  ];

  const rows = drivers.map((d) => [
    d.rank,
    d.id,
    d.name,
    d.completedLoads,
    Math.round(d.revenue),
    `${d.onTimePercent}%`,
    d.score,
    d.exceptionsCount,
  ]);

  const csv = buildCsvContent(headers, rows);
  downloadCsvFile(`Bang_Xep_Hang_Top_Tai_Xe_TMS_${timestamp}.csv`, csv);
}

/**
 * Export the top corridors (`/reports/profitability/by-lane`) to Excel/CSV.
 */
export function exportCorridorsCsv(corridors: CorridorRow[]): void {
  const timestamp = getReportTimestamp();

  const headers = [
    "Tuyến vận chuyển",
    "Số lô hàng",
    "Doanh thu tạo ra (₫)",
    "Biên lợi nhuận (%)",
    "Tỷ trọng so với tuyến dẫn đầu (%)",
  ];

  const rows = corridors.map((c) => [
    c.name,
    c.loadCount,
    Math.round(c.revenue),
    percentCell(c.marginPercent),
    `${(c.share * 100).toFixed(0)}%`,
  ]);

  const csv = buildCsvContent(headers, rows);
  downloadCsvFile(`Bao_Cao_Tuyen_Van_Chuyen_Trong_Diem_TMS_${timestamp}.csv`, csv);
}

/**
 * Triggers the browser window print dialog for PDF generation.
 */
export function triggerDashboardPrint(): void {
  window.print();
}
