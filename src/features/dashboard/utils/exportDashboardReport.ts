import dayjs from "dayjs";

export interface PeriodExportData {
  label: string;
  revenue: number;
  operatingCost: number;
  netProfit: number;
  tripsCount: number;
  inTransitCount?: number;
  otdPercent: number;
  growthRate: number;
}

export interface DriverRankExportData {
  id: string;
  rank: number;
  name: string;
  vehiclePlate: string;
  vehicleType: string;
  completedTrips: string;
  revenue: number;
  otdRate: string;
  rating: number;
  statusText: string;
}

export interface CorridorExportData {
  name: string;
  trips: string;
  revenue: number;
  otd: string;
  share: number;
}

export interface SummaryKpiExportData {
  totalRevenue: number;
  netProfit: number;
  totalLoads: number;
  deliveredLoads: number;
  inTransitLoads: number;
  averageOtd: number;
  profitMargin: string;
  growthRate: number;
}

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

/**
 * Export Economic & Revenue Growth Series to Excel/CSV
 */
export function exportEconomicOverviewCsv(
  series: PeriodExportData[],
  timeRangeLabel: string,
  currency: "VND" | "USD" = "VND",
  summary?: SummaryKpiExportData,
): void {
  const timestamp = getReportTimestamp();
  const rate = currency === "VND" ? 24800 : 1;
  const currLabel = currency === "VND" ? "₫" : "$";

  const headers = [
    "Kỳ / Thời gian",
    `Doanh thu (${currLabel})`,
    `Chi phí vận hành (${currLabel})`,
    `Lợi nhuận ròng (${currLabel})`,
    "Biên lợi nhuận (%)",
    "Số chuyến hoàn thành",
    "Xe đang vận hành",
    "Tỷ lệ đúng giờ OTD (%)",
    "Tốc độ tăng trưởng (%)",
  ];

  const rows = series.map((item) => {
    const rev = Math.round(item.revenue * rate);
    const cost = Math.round(item.operatingCost * rate);
    const profit = Math.round(item.netProfit * rate);
    const margin = rev > 0 ? ((profit / rev) * 100).toFixed(1) : "0.0";
    return [
      item.label,
      rev,
      cost,
      profit,
      `${margin}%`,
      item.tripsCount,
      item.inTransitCount ?? 0,
      `${item.otdPercent}%`,
      `${item.growthRate > 0 ? "+" : ""}${item.growthRate}%`,
    ];
  });

  // Append summary row if available
  if (summary) {
    const sumRev = Math.round(summary.totalRevenue * rate);
    const sumProfit = Math.round(summary.netProfit * rate);
    rows.push([
      "TỔNG CỘNG / TRUNG BÌNH KỲ",
      sumRev,
      Math.round((summary.totalRevenue - summary.netProfit) * rate),
      sumProfit,
      `${summary.profitMargin}%`,
      summary.totalLoads,
      summary.inTransitLoads,
      `${summary.averageOtd}%`,
      `+${summary.growthRate}%`,
    ]);
  }

  const csv = buildCsvContent(headers, rows);
  const safeRange = timeRangeLabel.replace(/[^a-zA-Z0-9]/g, "_");
  downloadCsvFile(`Bao_Cao_Kinh_Te_Doanh_Thu_TMS_${safeRange}_${timestamp}.csv`, csv);
}

/**
 * Export Driver Ranking & Performance Leaderboard to Excel/CSV
 */
export function exportDriversLeaderboardCsv(
  drivers: DriverRankExportData[],
  currency: "VND" | "USD" = "VND",
): void {
  const timestamp = getReportTimestamp();
  const rate = currency === "VND" ? 24800 : 1;
  const currLabel = currency === "VND" ? "₫" : "$";

  const headers = [
    "Thứ hạng",
    "Mã tài xế",
    "Họ và tên tài xế",
    "Biển số xe",
    "Dòng phương tiện",
    "Số chuyến hoàn thành",
    `Doanh thu đóng góp (${currLabel})`,
    "Tỷ lệ đúng giờ (OTD)",
    "Điểm đánh giá SLA (trên 5.0)",
    "Trạng thái vận hành",
  ];

  const rows = drivers.map((d) => [
    d.rank,
    d.id,
    d.name,
    d.vehiclePlate,
    d.vehicleType,
    d.completedTrips,
    Math.round(d.revenue * rate),
    d.otdRate,
    d.rating,
    d.statusText,
  ]);

  const csv = buildCsvContent(headers, rows);
  downloadCsvFile(`Bang_Xep_Hang_Top_Tai_Xe_TMS_${timestamp}.csv`, csv);
}

/**
 * Export Key Corridors to Excel/CSV
 */
export function exportCorridorsCsv(
  corridors: CorridorExportData[],
  currency: "VND" | "USD" = "VND",
): void {
  const timestamp = getReportTimestamp();
  const rate = currency === "VND" ? 24800 : 1;
  const currLabel = currency === "VND" ? "₫" : "$";

  const headers = [
    "Tuyến vận chuyển trọng điểm",
    "Sản lượng chuyến",
    `Doanh thu tạo ra (${currLabel})`,
    "Tỷ lệ đúng giờ (OTD)",
    "Tỷ trọng sản lượng tuyến (%)",
  ];

  const rows = corridors.map((c) => [
    c.name,
    c.trips,
    Math.round(c.revenue * rate),
    c.otd,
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
