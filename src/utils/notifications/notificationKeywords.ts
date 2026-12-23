/** Suy ra nhóm và mức độ của thông báo từ từ khóa (tạm thời, đến khi backend gửi severity/eventType). */
import type { TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";
import type {
  NotificationCategory,
  NotificationRecord,
  NotificationSeverity,
} from "@/types/notifications/notificationTriage.types";

const CRITICAL_KEYWORDS = [
  "khẩn cấp",
  "nghiêm trọng",
  "quá hạn",
  "trễ hạn",
  "chậm trễ",
  "tai nạn",
  "sự cố",
  "hỏng xe",
  "vi phạm",
  "bị chặn",
  "thất bại",
  "lỗi",
  "critical",
  "urgent",
  "emergency",
  "overdue",
  "delayed",
  "delay",
  "late",
  "accident",
  "incident",
  "breakdown",
  "violation",
  "hos_violation",
  "defect",
  "blocking",
  "failed",
  "error",
  "exception",
  "rejected",
];

const HIGH_KEYWORDS = [
  "cảnh báo",
  "rủi ro",
  "sắp đến hạn",
  "chưa phân công",
  "chưa gán",
  "thiếu xe",
  "thiếu tài xế",
  "chờ duyệt",
  "cần duyệt",
  "bảo trì",
  "đối soát",
  "chênh lệch",
  "thiếu chứng từ",
  "vấn đề",
  "warning",
  "at risk",
  "at-risk",
  "due soon",
  "unassigned",
  "pending approval",
  "needs attention",
  "action required",
  "maintenance",
  "reconciliation",
  "discrepancy",
  "missing",
  "issue",
  "problem",
];

const MEDIUM_KEYWORDS = [
  "đề xuất",
  "điều phối",
  "phân công",
  "cập nhật",
  "hóa đơn",
  "thanh toán",
  "quyết toán",
  "bảng lương",
  "chứng từ",
  "tài liệu",
  "chuyến đi",
  "yêu cầu",
  "suggestion",
  "dispatch",
  "assigned",
  "invoice",
  "payment",
  "settlement",
  "payroll",
  "document",
  "pod",
  "trip",
  "schedule",
  "request",
];

export const includesAny = (haystack: string, needles: readonly string[]): boolean =>
  needles.some((needle) => haystack.includes(needle));

export const detectCategory = (
  record: NotificationRecord,
  combinedText: string,
): NotificationCategory => {
  const entityType = (record.entityType ?? record.type ?? "").toLowerCase();
  if (
    record.decisionId ||
    record.sessionId ||
    entityType.includes("ai") ||
    entityType.includes("decision") ||
    includesAny(combinedText, [
      "đề xuất ai",
      "duyệt ai",
      "ai dispatch",
      "decision",
      "suggestion",
      "movement plan",
      "chờ duyệt",
    ])
  ) {
    return "ai_dispatch";
  }

  if (
    record.invoiceId ||
    entityType.includes("invoice") ||
    entityType.includes("payment") ||
    includesAny(combinedText, [
      "hóa đơn",
      "thanh toán",
      "công nợ",
      "invoice",
      "payment",
      "billing",
    ])
  ) {
    return "billing";
  }

  if (
    record.settlementId ||
    entityType.includes("settlement") ||
    entityType.includes("payroll") ||
    includesAny(combinedText, [
      "quyết toán",
      "bảng lương",
      "phiếu lương",
      "đối soát",
      "settlement",
      "payroll",
      "payslip",
      "reconciliation",
    ])
  ) {
    return "settlement";
  }

  if (
    entityType.includes("document") ||
    includesAny(combinedText, [
      "chứng từ",
      "tài liệu",
      " vận đơn ",
      "pod",
      "bol",
      "document",
    ])
  ) {
    return "document";
  }

  if (
    record.truckId ||
    entityType.includes("truck") ||
    entityType.includes("vehicle") ||
    includesAny(combinedText, [
      "vị trí xe",
      "theo dõi xe",
      "gps",
      "bảo trì",
      "phương tiện",
      "hos",
      "dvir",
      "tracking",
      "maintenance",
      "vehicle",
    ])
  ) {
    return "fleet_tracking";
  }

  if (
    includesAny(combinedText, [
      "chưa phân công",
      "chưa gán",
      "thiếu xe",
      "thiếu tài xế",
      "unassigned",
    ])
  ) {
    return "load_unassigned";
  }

  if (
    includesAny(combinedText, [
      "quá hạn",
      "trễ",
      "chậm",
      "rủi ro",
      "sự cố",
      "khẩn",
      "delayed",
      "delay",
      "overdue",
      "late",
      "at risk",
      "at-risk",
      "exception",
      "urgent",
    ])
  ) {
    return "load_risk";
  }

  return "operations";
};

export const deriveSeverity = (
  record: NotificationRecord,
  combinedText: string,
  category: NotificationCategory,
  linkedShipment: TmsShipmentView | undefined,
): NotificationSeverity => {
  const rawSeverity = (record.severity ?? record.priority ?? "")
    .toString()
    .trim()
    .toLowerCase();

  if (
    ["critical", "urgent", "emergency", "p0", "p1", "error", "danger"].includes(
      rawSeverity,
    )
  ) {
    return "critical";
  }
  if (["high", "warning", "warn", "p2", "at_risk"].includes(rawSeverity)) {
    return "high";
  }
  if (["medium", "normal", "action", "p3"].includes(rawSeverity)) {
    return "medium";
  }
  if (["low", "info", "informational", "p4"].includes(rawSeverity)) {
    return "info";
  }

  if (
    includesAny(combinedText, CRITICAL_KEYWORDS) ||
    category === "load_risk" ||
    linkedShipment?.risk === "delayed"
  ) {
    return "critical";
  }

  if (
    includesAny(combinedText, HIGH_KEYWORDS) ||
    category === "load_unassigned" ||
    category === "ai_dispatch" ||
    linkedShipment?.risk === "at_risk"
  ) {
    return "high";
  }

  if (
    includesAny(combinedText, MEDIUM_KEYWORDS) ||
    !record.isRead ||
    (linkedShipment && !linkedShipment.assignedTruckId)
  ) {
    return "medium";
  }

  return "info";
};

export const describeLoadIssue = (shipment: TmsShipmentView): string => {
  const lane = `${shipment.originCity} → ${shipment.destinationCity}`;
  if (shipment.risk === "delayed") {
    return `Lô #${shipment.number} (${lane}) đang quá hạn giao hàng — cần xử lý điều phối ngay`;
  }
  if (shipment.risk === "at_risk") {
    return `Lô #${shipment.number} (${lane}) có rủi ro trễ hạn trong khung cảnh báo`;
  }
  if (!shipment.assignedTruckId) {
    return `Lô #${shipment.number} (${lane}) chưa được phân công xe và tài xế`;
  }
  return `Lô #${shipment.number} · ${shipment.customerName} (${lane})`;
};
