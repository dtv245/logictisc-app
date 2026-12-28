import type {
  ExecutiveReportWorkbookData,
  MetricDto,
  ReportCompleteness,
} from "@/types/dashboard/executiveReport.types";
import { downloadXlsx, type CellValue, type SheetRow } from "@/utils/export/xlsx";

const metricValue = (metric?: MetricDto | null): CellValue =>
  metric?.availability === "AVAILABLE" || metric?.availability === "PARTIAL"
    ? metric.value ?? null
    : null;

const metricStatus = (metric?: MetricDto | null): string =>
  metric?.availability ?? "NO_DATA";

const metricReason = (metric?: MetricDto | null): string => metric?.reason ?? "";

const metricRows = (label: string, metric?: MetricDto | null): SheetRow[] => [
  [label, metricValue(metric), metric?.unit ?? "", metricStatus(metric), metric?.basis ?? "", metricReason(metric)],
];

const completenessRows = (title: string, completeness?: ReportCompleteness | null): SheetRow[] => {
  if (!completeness) return [[title, "Không có metadata đối soát từ backend"]];
  const rows: SheetRow[] = [[title, ""]];
  Object.entries(completeness.sourceRowCounts ?? {}).forEach(([source, count]) => rows.push(["Số dòng nguồn", source, count]));
  (completeness.unavailableMetrics ?? []).forEach((item) => rows.push(["Chỉ tiêu chưa khả dụng", item]));
  (completeness.limitations ?? []).forEach((item) => rows.push(["Giới hạn dữ liệu", item]));
  return rows;
};

const buildSheets = (data: ExecutiveReportWorkbookData) => {
  const executive = data.executive.data;
  const revenue = data.revenue.data;
  const costs = data.costs.data;
  const receivables = data.receivables.data;

  const overview: SheetRow[] = [
    ["LOGISTICSX", "BÁO CÁO TỔNG QUAN ĐIỀU HÀNH"],
    ["Doanh nghiệp", data.companyName],
    ["Kỳ báo cáo", `${data.from} - ${data.to}`],
    ["Thời điểm xuất", data.exportedAt],
    [],
    ["CHỈ TIÊU ĐIỀU HÀNH", "GIÁ TRỊ", "ĐƠN VỊ", "TRẠNG THÁI", "CƠ SỞ", "LÝ DO / GHI CHÚ"],
    ...metricRows("Quy mô đội xe", executive?.fleetSize),
    ...metricRows("Khách hàng hoạt động", executive?.activeCustomers),
    ...metricRows("Tỷ lệ giao đúng hạn (OTD)", executive?.onTimeDeliveryPct),
    ...metricRows("Tỷ lệ xe có phát sinh chuyến", executive?.trucksWithLoadsPct),
    ...metricRows("Tỷ lệ km có hàng", executive?.loadedMilesPct),
    ...metricRows("Hiệu suất sử dụng đội xe", executive?.fleetUtilizationPct),
    ...metricRows("DIFOT", executive?.difotPct),
    ...metricRows("Tổng doanh thu ghi nhận", revenue?.totalRevenue),
    ...metricRows("Doanh thu gắn khách hàng", revenue?.attributedRevenue),
    ...metricRows("Doanh thu chưa gắn khách hàng", revenue?.unlinkedRevenue),
    ...metricRows("Chi phí được duyệt", costs?.totalCost),
    ...metricRows("Chi phí bảo dưỡng", costs?.maintenanceCost),
    ...metricRows("Công nợ phải thu", receivables?.outstandingTotal),
    ...metricRows("Công nợ quá hạn", receivables?.overdueTotal),
    ...metricRows("DSO", receivables?.dsoDays),
    [],
    ["LƯU Ý QUẢN TRỊ"],
    ["Giá trị trống không đồng nghĩa bằng 0. Xem cột trạng thái và lý do; chỉ tiêu PARTIAL/UNAVAILABLE không được diễn giải thành số liệu đầy đủ."],
    ["Lợi nhuận ròng không được suy diễn từ doanh thu trừ chi phí được duyệt khi dữ liệu chi phí/đối soát chưa đầy đủ."],
  ];

  const operations: SheetRow[] = [
    ["VẬN HÀNH", "GIÁ TRỊ", "ĐƠN VỊ", "TRẠNG THÁI", "CƠ SỞ", "LÝ DO"],
    ...metricRows("Quy mô đội xe", executive?.fleetSize),
    ...metricRows("Khách hàng hoạt động", executive?.activeCustomers),
    ...metricRows("Giao đúng hạn", executive?.onTimeDeliveryPct),
    ...metricRows("Xe có phát sinh chuyến", executive?.trucksWithLoadsPct),
    ...metricRows("Km có hàng", executive?.loadedMilesPct),
    ...metricRows("Hiệu suất sử dụng đội xe", executive?.fleetUtilizationPct),
    ...metricRows("DIFOT", executive?.difotPct),
    ...completenessRows("ĐỐI SOÁT NGUỒN VẬN HÀNH", executive?.completeness),
  ];

  const finance: SheetRow[] = [
    ["TÀI CHÍNH / DOANH THU", "GIÁ TRỊ", "ĐƠN VỊ", "TRẠNG THÁI", "CƠ SỞ", "LÝ DO"],
    ...metricRows("Tổng doanh thu", revenue?.totalRevenue),
    ...metricRows("Doanh thu gắn khách hàng", revenue?.attributedRevenue),
    ...metricRows("Doanh thu không gắn khách hàng", revenue?.unlinkedRevenue),
    ...metricRows("Tỷ trọng top 1 khách hàng", revenue?.top1Share),
    ...metricRows("Tỷ trọng top 3 khách hàng", revenue?.top3Share),
    ...metricRows("Tỷ trọng top 5 khách hàng", revenue?.top5Share),
    ...metricRows("HHI tập trung khách hàng", revenue?.hhi),
    ...metricRows("Tổng chi phí được duyệt", costs?.totalCost),
    ...metricRows("Chi phí bảo dưỡng", costs?.maintenanceCost),
    [],
    ["CƠ CẤU CHI PHÍ", "KỲ NÀY", "KỲ TRƯỚC", "TỶ TRỌNG", "SỐ DÒNG"],
    ...(costs?.categories ?? []).map((item) => [
      item.category ?? "",
      metricValue(item.currentTotal),
      metricValue(item.previousTotal),
      metricValue(item.shareOfTotal),
      item.currentRowCount ?? 0,
    ]),
    [],
    ["DOANH THU THEO KHÁCH HÀNG", "DOANH THU", "TỶ TRỌNG", "SỐ HÓA ĐƠN"],
    ...(revenue?.rows ?? []).map((item) => [
      item.customerName ?? item.customerId ?? "",
      metricValue(item.revenue),
      metricValue(item.shareOfRevenue),
      item.invoiceCount ?? 0,
    ]),
    ...completenessRows("ĐỐI SOÁT NGUỒN TÀI CHÍNH", costs?.completeness),
    ...completenessRows("ĐỐI SOÁT DOANH THU KHÁCH HÀNG", revenue?.completeness),
  ];

  const aging: SheetRow[] = [
    ["CÔNG NỢ PHẢI THU", "GIÁ TRỊ", "ĐƠN VỊ", "TRẠNG THÁI", "SỐ HÓA ĐƠN"],
    ...metricRows("Tổng phải thu còn lại", receivables?.outstandingTotal),
    ...metricRows("Tổng quá hạn", receivables?.overdueTotal),
    ...metricRows("DSO", receivables?.dsoDays),
    [],
    ["NHÓM TUỔI NỢ", "SỐ TIỀN", "TỶ TRỌNG", "SỐ HÓA ĐƠN"],
    ...(receivables?.buckets ?? []).map((item) => [
      item.id ?? "",
      metricValue(item.amount),
      metricValue(item.shareOfOutstanding),
      item.invoiceCount ?? 0,
    ]),
    [],
    ["CHẤT LƯỢNG DỮ LIỆU", "SỐ LƯỢNG"],
    ["Tổng hóa đơn trong báo cáo", receivables?.invoiceCount ?? null],
    ["Hóa đơn không có hạn thanh toán", receivables?.invoicesWithoutDueDate ?? null],
    ["Hóa đơn lệch trạng thái và thanh toán", receivables?.invoicesWithStatusPaymentMismatch ?? null],
    ["Trạng thái thanh toán chưa xác định", receivables?.unresolvedPaymentStatusCount ?? null],
    ["Hóa đơn thanh toán thừa", receivables?.overpaidInvoiceCount ?? null],
    ...completenessRows("ĐỐI SOÁT NGUỒN CÔNG NỢ", receivables?.completeness),
  ];

  const reconciliation: SheetRow[] = [
    ["HẠNG MỤC", "NGUỒN / TRẠNG THÁI", "LỖI / GIỚI HẠN"],
    ["Tổng quan điều hành", data.executive.data ? "Đã tải" : "Không có dữ liệu", data.executive.error ?? ""],
    ["Doanh thu khách hàng", data.revenue.data ? "Đã tải" : "Không có dữ liệu", data.revenue.error ?? ""],
    ["Chi phí theo danh mục", data.costs.data ? "Đã tải" : "Không có dữ liệu", data.costs.error ?? ""],
    ["Tuổi nợ phải thu", data.receivables.data ? "Đã tải" : "Không có dữ liệu", data.receivables.error ?? ""],
    ["Lợi nhuận ròng", "KHÔNG TÍNH", "Không suy diễn từ tổng doanh thu trừ chi phí được duyệt; cần đối soát đầy đủ nguồn chi phí và phân bổ."],
    ["Hiệu suất sử dụng đội xe", metricStatus(executive?.fleetUtilizationPct), metricReason(executive?.fleetUtilizationPct)],
    ["DIFOT", metricStatus(executive?.difotPct), metricReason(executive?.difotPct)],
    ["Ngày bắt đầu", data.from, ""],
    ["Ngày kết thúc", data.to, ""],
    ["Thời điểm xuất", data.exportedAt, ""],
  ];
  return [
    { name: "Tong quan", rows: overview },
    { name: "Van hanh", rows: operations },
    { name: "Tai chinh", rows: finance },
    { name: "Cong no", rows: aging },
    { name: "Doi soat", rows: reconciliation },
  ];
};

export function exportExecutiveReportXlsx(data: ExecutiveReportWorkbookData) {
  downloadXlsx(`LogisticsX_Bao_Cao_01_Tong_Quan_Dieu_Hanh_${data.from}_${data.to}.xlsx`, buildSheets(data));
}
