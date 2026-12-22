import type {
  ExecutiveReportWorkbookData,
  MetricDto,
  ReportCompleteness,
} from "@/features/reports/types/executiveReport.types";

type CellValue = string | number | null | undefined;
type SheetRow = CellValue[];

const escapeXml = (value: string) => value
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;")
  .replace(/'/g, "&apos;");

const columnName = (index: number) => {
  let n = index + 1;
  let name = "";
  while (n > 0) {
    const remainder = (n - 1) % 26;
    name = String.fromCharCode(65 + remainder) + name;
    n = Math.floor((n - 1) / 26);
  }
  return name;
};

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

const sheetXml = (rows: SheetRow[]) => {
  const maxColumns = Math.max(1, ...rows.map((row) => row.length));
  const rowXml = rows.map((row, rowIndex) => {
    const cells = row.map((value, columnIndex) => {
      if (value === null || value === undefined || value === "") return "";
      const ref = `${columnName(columnIndex)}${rowIndex + 1}`;
      if (typeof value === "number" && Number.isFinite(value)) {
        return `<c r="${ref}" s="2"><v>${value}</v></c>`;
      }
      const text = escapeXml(String(value));
      return `<c r="${ref}" t="inlineStr" s="${rowIndex === 0 ? 1 : 0}"><is><t xml:space="preserve">${text}</t></is></c>`;
    }).join("");
    return `<row r="${rowIndex + 1}">${cells}</row>`;
  }).join("");
  const cols = Array.from({ length: maxColumns }, (_, i) =>
    `<col min="${i + 1}" max="${i + 1}" width="${i === 0 ? 34 : i === 1 ? 22 : 20}" customWidth="1"/>`,
  ).join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${cols}</cols><sheetData>${rowXml}</sheetData><autoFilter ref="A1:${columnName(maxColumns - 1)}${rows.length}"/></worksheet>`;
};

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    table[n] = c >>> 0;
  }
  return table;
})();

const crc32 = (bytes: Uint8Array) => {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
};

const zipStore = (entries: Array<{ name: string; content: string }>) => {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;
  const write16 = (view: DataView, at: number, value: number) => view.setUint16(at, value, true);
  const write32 = (view: DataView, at: number, value: number) => view.setUint32(at, value, true);

  entries.forEach(({ name, content }) => {
    const nameBytes = encoder.encode(name);
    const data = encoder.encode(content);
    const crc = crc32(data);
    const local = new Uint8Array(30 + nameBytes.length + data.length);
    const lv = new DataView(local.buffer);
    write32(lv, 0, 0x04034b50); write16(lv, 4, 20); write16(lv, 6, 0x0800);
    write16(lv, 8, 0); write16(lv, 10, 0); write16(lv, 12, 0);
    write32(lv, 14, crc); write32(lv, 18, data.length); write32(lv, 22, data.length);
    write16(lv, 26, nameBytes.length); write16(lv, 28, 0);
    local.set(nameBytes, 30); local.set(data, 30 + nameBytes.length);
    localParts.push(local);

    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    write32(cv, 0, 0x02014b50); write16(cv, 4, 20); write16(cv, 6, 20);
    write16(cv, 8, 0x0800); write16(cv, 10, 0); write16(cv, 12, 0); write16(cv, 14, 0);
    write32(cv, 16, crc); write32(cv, 20, data.length); write32(cv, 24, data.length);
    write16(cv, 28, nameBytes.length); write16(cv, 30, 0); write16(cv, 32, 0);
    write16(cv, 34, 0); write16(cv, 36, 0); write32(cv, 38, 0); write32(cv, 42, offset);
    central.set(nameBytes, 46);
    centralParts.push(central);
    offset += local.length;
  });

  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  write32(ev, 0, 0x06054b50); write16(ev, 4, 0); write16(ev, 6, 0);
  write16(ev, 8, entries.length); write16(ev, 10, entries.length);
  write32(ev, 12, centralSize); write32(ev, 16, offset); write16(ev, 20, 0);
  const size = offset + centralSize + end.length;
  const output = new Uint8Array(size);
  let cursor = 0;
  [...localParts, ...centralParts, end].forEach((part) => { output.set(part, cursor); cursor += part.length; });
  return output;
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
  const sheets = buildSheets(data);
  const sheetFiles = sheets.map((sheet, index) => ({
    name: sheet.name,
    path: `xl/worksheets/sheet${index + 1}.xml`,
    xml: sheetXml(sheet.rows),
  }));
  const workbookSheets = sheetFiles.map((sheet, index) =>
    `<sheet name="${sheet.name}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`,
  ).join("");
  const workbookRels = sheetFiles.map((_, index) =>
    `<Relationship Id="rId${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${index + 1}.xml"/>`,
  ).join("");
  const contentOverrides = sheetFiles.map((sheet) =>
    `<Override PartName="/${sheet.path}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
  ).join("");
  const entries = [
    { name: "[Content_Types].xml", content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${contentOverrides}</Types>` },
    { name: "_rels/.rels", content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { name: "xl/workbook.xml", content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${workbookSheets}</sheets></workbook>` },
    { name: "xl/_rels/workbook.xml.rels", content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${workbookRels}<Relationship Id="rId${sheetFiles.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
    { name: "xl/styles.xml", content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="3"><font><sz val="10"/><name val="Aptos"/></font><font><b/><sz val="12"/><color rgb="FFFFFFFF"/><name val="Aptos Display"/></font><font><sz val="10"/><name val="Aptos"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF16324F"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf xfId="0"/><xf xfId="0" fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf xfId="0" fontId="2" numFmtId="4" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>` },
    ...sheetFiles.map((sheet) => ({ name: sheet.path, content: sheet.xml })),
  ];
  const bytes = zipStore(entries);
  const blob = new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `LogisticsX_Bao_Cao_01_Tong_Quan_Dieu_Hanh_${data.from}_${data.to}.xlsx`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
