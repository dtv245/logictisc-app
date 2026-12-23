/**
 * Phân tích mức độ quan trọng (severity) của thông báo và xác định màn hình +
 * lô hàng / đối tượng nghiệp vụ đang gặp vấn đề cần giải quyết khi người dùng ấn vào.
 */

import type { StatusTone } from "@/types/status.types";
import { loadShowPath, routes } from "@/constants/routes";
import { buildTmsUrl } from "@/utils/tms-flow/navigation";
import type {
  NotificationCategory,
  NotificationRecord,
  NotificationSeverity,
  NotificationSeverityCounts,
  NotificationTriageContext,
  TriagedNotification,
} from "@/types/notifications/notificationTriage.types";
import {
  deriveSeverity,
  describeLoadIssue,
  detectCategory,
  includesAny,
} from "@/utils/notifications/notificationKeywords";
import {
  extractUuid,
  matchShipmentForNotification,
} from "@/utils/notifications/notificationShipmentMatch";

export const severityMeta: Record<
  NotificationSeverity,
  { label: string; tone: StatusTone; rank: number }
> = {
  critical: { label: "Khẩn cấp", tone: "error", rank: 0 },
  high: { label: "Quan trọng", tone: "warning", rank: 1 },
  medium: { label: "Cần xử lý", tone: "processing", rank: 2 },
  info: { label: "Thông tin", tone: "neutral", rank: 3 },
};

export const categoryMeta: Record<NotificationCategory, string> = {
  load_risk: "Rủi ro lô hàng",
  load_unassigned: "Chưa phân công xe",
  ai_dispatch: "Đề xuất AI",
  fleet_tracking: "Đội xe & Vị trí",
  billing: "Hóa đơn & Thanh toán",
  settlement: "Quyết toán & Lương",
  document: "Chứng từ vận hành",
  operations: "Điều phối vận hành",
};

export function triageNotification(
  notification: NotificationRecord,
  context: NotificationTriageContext,
): TriagedNotification {
  const combinedText = `${notification.title ?? ""} ${notification.message ?? ""}`
    .trim()
    .toLowerCase();
  const category = detectCategory(notification, combinedText);
  const { shipment: linkedShipment, explicitLoadId, explicitLoadNumber } =
    matchShipmentForNotification(
      notification,
      combinedText,
      context.shipments,
    );

  const linkedApproval =
    category === "ai_dispatch"
      ? linkedShipment
        ? context.approvals.find((a) => a.load?.id === linkedShipment.id)
        : undefined
      : linkedShipment
        ? context.approvals.find((a) => a.load?.id === linkedShipment.id)
        : undefined;

  const effectiveShipment = linkedApproval?.load ?? linkedShipment;
  const severity = deriveSeverity(
    notification,
    combinedText,
    category,
    effectiveShipment,
  );
  const meta = severityMeta[severity];

  if (notification.actionUrl?.trim()) {
    return {
      notification,
      severity,
      severityRank: meta.rank,
      severityLabel: meta.label,
      severityTone: meta.tone,
      category,
      categoryLabel: categoryMeta[category],
      targetHref: notification.actionUrl.trim(),
      screenLabel: "Màn hình xử lý sự cố",
      actionLabel: "Đi tới xử lý ngay",
      issueSummary: effectiveShipment
        ? describeLoadIssue(effectiveShipment)
        : notification.message,
      ...(effectiveShipment ? { linkedShipment: effectiveShipment } : {}),
      ...(linkedApproval ? { linkedApproval } : {}),
    };
  }

  if (category === "ai_dispatch") {
    const decisionId =
      notification.decisionId?.trim() || linkedApproval?.suggestion.decisionId;
    const targetHref = decisionId
      ? buildTmsUrl("approvals", { decisionId })
      : effectiveShipment
        ? buildTmsUrl("approvals", { shipmentId: effectiveShipment.id })
        : buildTmsUrl("approvals");
    return {
      notification,
      severity,
      severityRank: meta.rank,
      severityLabel: meta.label,
      severityTone: meta.tone,
      category,
      categoryLabel: categoryMeta[category],
      targetHref,
      ...(effectiveShipment
        ? {
            secondaryHref: loadShowPath(effectiveShipment.id, "ai"),
            secondaryLabel: `Chi tiết lô #${effectiveShipment.number}`,
          }
        : {}),
      screenLabel: effectiveShipment
        ? `Duyệt điều phối AI · Lô #${effectiveShipment.number}`
        : "Màn Duyệt điều phối AI",
      actionLabel: effectiveShipment
        ? `Duyệt đề xuất lô #${effectiveShipment.number}`
        : "Mở duyệt điều phối AI",
      issueSummary: effectiveShipment
        ? describeLoadIssue(effectiveShipment)
        : "Có đề xuất phân công xe từ AI đang chờ xem xét và phê duyệt",
      ...(effectiveShipment ? { linkedShipment: effectiveShipment } : {}),
      ...(linkedApproval ? { linkedApproval } : {}),
    };
  }

  if (category === "billing") {
    const invoiceUuid =
      notification.invoiceId?.trim() || extractUuid(`${notification.title} ${notification.message}`);
    const targetHref = invoiceUuid
      ? `/invoices/show/${encodeURIComponent(invoiceUuid)}`
      : routes.resources.invoices.list;
    return {
      notification,
      severity,
      severityRank: meta.rank,
      severityLabel: meta.label,
      severityTone: meta.tone,
      category,
      categoryLabel: categoryMeta[category],
      targetHref,
      screenLabel: "Màn Hóa đơn & Thanh toán",
      actionLabel: "Kiểm tra hóa đơn",
      issueSummary: "Kiểm tra trạng thái hóa đơn, công nợ và lịch sử thanh toán",
    };
  }

  if (category === "settlement") {
    const isReconciliation = includesAny(combinedText, [
      "đối soát",
      "chênh lệch",
      "reconciliation",
    ]);
    const isPayroll = includesAny(combinedText, ["bảng lương", "payroll"]);
    const settlementUuid =
      notification.settlementId?.trim() ||
      extractUuid(`${notification.title} ${notification.message}`);
    const targetHref = isReconciliation
      ? routes.payrollReconciliation
      : isPayroll
        ? routes.payroll
        : settlementUuid
          ? `/settlements/${encodeURIComponent(settlementUuid)}`
          : routes.resources.settlements.list;
    return {
      notification,
      severity,
      severityRank: meta.rank,
      severityLabel: meta.label,
      severityTone: meta.tone,
      category,
      categoryLabel: categoryMeta[category],
      targetHref,
      screenLabel: isReconciliation
        ? "Màn Đối soát bảng lương"
        : isPayroll
          ? "Màn Bảng lương"
          : "Màn Quyết toán tài xế",
      actionLabel: "Mở màn quyết toán",
      issueSummary: "Kiểm tra và xử lý quyết toán / đối soát chi phí vận hành",
    };
  }

  if (category === "fleet_tracking") {
    if (effectiveShipment) {
      return {
        notification,
        severity,
        severityRank: meta.rank,
        severityLabel: meta.label,
        severityTone: meta.tone,
        category,
        categoryLabel: categoryMeta[category],
        targetHref: `${routes.tmsFlow.dispatch}?shipment=${encodeURIComponent(effectiveShipment.id)}`,
        secondaryHref: buildTmsUrl("liveTracking", { shipmentId: effectiveShipment.id }),
        secondaryLabel: "Theo dõi xe trực tiếp",
        screenLabel: `Điều phối & Theo dõi xe · Lô #${effectiveShipment.number}`,
        actionLabel: `Xử lý lô #${effectiveShipment.number}`,
        issueSummary: describeLoadIssue(effectiveShipment),
        linkedShipment: effectiveShipment,
      };
    }
    return {
      notification,
      severity,
      severityRank: meta.rank,
      severityLabel: meta.label,
      severityTone: meta.tone,
      category,
      categoryLabel: categoryMeta[category],
      targetHref: buildTmsUrl("liveTracking"),
      screenLabel: "Màn Theo dõi xe trực tiếp",
      actionLabel: "Kiểm tra đội xe",
      issueSummary: "Kiểm tra vị trí phương tiện và trạng thái vận hành trên bản đồ",
    };
  }

  if (category === "document") {
    if (effectiveShipment) {
      return {
        notification,
        severity,
        severityRank: meta.rank,
        severityLabel: meta.label,
        severityTone: meta.tone,
        category,
        categoryLabel: categoryMeta[category],
        targetHref: loadShowPath(effectiveShipment.id, "documents"),
        secondaryHref: `${routes.tmsFlow.dispatch}?shipment=${encodeURIComponent(effectiveShipment.id)}`,
        secondaryLabel: "Mở trong Điều phối",
        screenLabel: `Chi tiết lô hàng #${effectiveShipment.number}`,
        actionLabel: `Xem lô #${effectiveShipment.number}`,
        issueSummary: describeLoadIssue(effectiveShipment),
        linkedShipment: effectiveShipment,
      };
    }
    return {
      notification,
      severity,
      severityRank: meta.rank,
      severityLabel: meta.label,
      severityTone: meta.tone,
      category,
      categoryLabel: categoryMeta[category],
      targetHref: routes.resources.documents.list,
      screenLabel: "Màn Chứng từ vận hành",
      actionLabel: "Kiểm tra chứng từ",
      issueSummary: "Kiểm tra hồ sơ, chứng từ giao nhận (POD/BOL) cần bổ sung",
    };
  }

  if (effectiveShipment) {
    const filterParam =
      effectiveShipment.risk !== "none" || category === "load_risk"
        ? "filter=at-risk&"
        : !effectiveShipment.assignedTruckId || category === "load_unassigned"
          ? "filter=unassigned&"
          : "";
    return {
      notification,
      severity,
      severityRank: meta.rank,
      severityLabel: meta.label,
      severityTone: meta.tone,
      category,
      categoryLabel: categoryMeta[category],
      targetHref: `${routes.tmsFlow.dispatch}?${filterParam}shipment=${encodeURIComponent(effectiveShipment.id)}`,
      secondaryHref: loadShowPath(effectiveShipment.id, "dispatch"),
      secondaryLabel: `Chi tiết lô #${effectiveShipment.number}`,
      screenLabel: `Màn Điều phối · Lô #${effectiveShipment.number} (${effectiveShipment.originCity} → ${effectiveShipment.destinationCity})`,
      actionLabel: `Giải quyết lô #${effectiveShipment.number}`,
      issueSummary: describeLoadIssue(effectiveShipment),
      linkedShipment: effectiveShipment,
      ...(linkedApproval ? { linkedApproval } : {}),
    };
  }

  if (explicitLoadId) {
    return {
      notification,
      severity,
      severityRank: meta.rank,
      severityLabel: meta.label,
      severityTone: meta.tone,
      category,
      categoryLabel: categoryMeta[category],
      targetHref: `${routes.tmsFlow.dispatch}?shipment=${encodeURIComponent(explicitLoadId)}`,
      secondaryHref: loadShowPath(explicitLoadId, "dispatch"),
      secondaryLabel: "Chi tiết lô hàng",
      screenLabel: "Màn Điều phối · Lô hàng cần xử lý",
      actionLabel: "Mở lô hàng đang gặp vấn đề",
      issueSummary: `Lô hàng (${explicitLoadId.slice(0, 8)}…) cần kiểm tra điều phối`,
    };
  }

  if (explicitLoadNumber !== undefined) {
    return {
      notification,
      severity,
      severityRank: meta.rank,
      severityLabel: meta.label,
      severityTone: meta.tone,
      category,
      categoryLabel: categoryMeta[category],
      targetHref: `${routes.tmsFlow.dispatch}?q=${encodeURIComponent(String(explicitLoadNumber))}`,
      screenLabel: `Màn Điều phối · Lô #${explicitLoadNumber}`,
      actionLabel: `Giải quyết lô #${explicitLoadNumber}`,
      issueSummary: `Lô hàng #${explicitLoadNumber} đang cần kiểm tra và điều phối`,
    };
  }

  const defaultFilter =
    category === "load_risk" || severity === "critical"
      ? "?filter=at-risk"
      : category === "load_unassigned"
        ? "?filter=unassigned"
        : "";

  return {
    notification,
    severity,
    severityRank: meta.rank,
    severityLabel: meta.label,
    severityTone: meta.tone,
    category,
    categoryLabel: categoryMeta[category],
    targetHref: `${routes.tmsFlow.dispatch}${defaultFilter}`,
    screenLabel:
      defaultFilter === "?filter=at-risk"
        ? "Màn Điều phối · Hàng đợi rủi ro"
        : defaultFilter === "?filter=unassigned"
          ? "Màn Điều phối · Chưa phân công"
          : "Màn Điều phối vận hành",
    actionLabel: "Mở điều phối giải quyết",
    issueSummary:
      defaultFilter === "?filter=at-risk"
        ? "Kiểm tra các lô hàng đang quá hạn hoặc có rủi ro trễ giờ giao"
        : defaultFilter === "?filter=unassigned"
          ? "Phân công xe và tài xế cho các lô hàng đang chờ"
          : "Mở bảng điều phối để kiểm tra và xử lý lô hàng",
  };
}

export function summarizeTriagedNotifications(
  items: readonly TriagedNotification[],
): NotificationSeverityCounts {
  return {
    all: items.length,
    unread: items.filter((item) => !item.notification.isRead).length,
    critical: items.filter((item) => item.severity === "critical").length,
    high: items.filter((item) => item.severity === "high").length,
    medium: items.filter((item) => item.severity === "medium").length,
    info: items.filter((item) => item.severity === "info").length,
  };
}
