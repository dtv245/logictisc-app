/**
 * Bốn mức và các loại thông báo (CM-02): biểu tượng, nhóm và màn xử lý của từng loại.
 * Chuông trên đầu trang và trang Thông báo cùng đọc bảng này.
 */
import {
  AlertOutlined,
  BarChartOutlined,
  BellOutlined,
  ClockCircleOutlined,
  FieldTimeOutlined,
  FileTextOutlined,
  IdcardOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import type { ReactNode } from "react";

import { driverProfileRoutes } from "@/constants/driverProfileRoutes";
import { routes } from "@/constants/routes";
import type {
  Notification,
  NotificationEventType,
  NotificationGroup,
  NotificationSeverity,
} from "@/types/notifications/notifications.types";
import type { StatusTone } from "@/types/status.types";

/** Từ gấp nhất tới nhẹ nhất. */
export const NOTIFICATION_SEVERITY_TONES: Readonly<Record<NotificationSeverity, StatusTone>> = {
  CRITICAL: "error",
  HIGH: "urgent",
  MEDIUM: "warning",
  INFO: "processing",
};
export const NOTIFICATION_SEVERITIES = Object.keys(NOTIFICATION_SEVERITY_TONES) as NotificationSeverity[];

export interface NotificationTarget {
  /** Mục menu của màn đích; người không được xem mục đó thì không có nút. */
  navKey: string;
  href: (notification: Notification) => string;
  labelKey: string;
}

interface NotificationKind {
  icon: ReactNode;
  group?: NotificationGroup;
  target?: NotificationTarget;
}

// Backend chưa trả mã bản ghi. Tin về đơn luôn mở đầu bằng "Lô <số>" nên lọc màn Điều phối theo số đó.
const dispatchHref =
  (filter?: string) =>
  ({ message }: Notification): string => {
    const params = new URLSearchParams(filter ? { filter } : {});
    const loadNumber = /^Lô (\d+)\b/u.exec(message)?.[1];
    if (loadNumber) params.set("q", loadNumber);
    const query = params.toString();
    return query ? `${routes.tmsFlow.dispatch}?${query}` : routes.tmsFlow.dispatch;
  };

const loadTarget = (filter?: string): NotificationTarget => ({
  navKey: "app:tms-dispatch",
  href: dispatchHref(filter),
  labelKey: "notifications.center.actions.viewLoad",
});

const draftInvoices = `${routes.resources.invoices.list}?${new URLSearchParams({
  "filters[0][field]": "status",
  "filters[0][operator]": "eq",
  "filters[0][value]": "DRAFT",
})}`;

export const NOTIFICATION_KINDS: Readonly<Record<NotificationEventType, NotificationKind>> = {
  LOAD_EXCEPTION: { icon: <AlertOutlined />, group: "operations", target: loadTarget() },
  LOAD_OVERDUE: { icon: <ClockCircleOutlined />, group: "operations", target: loadTarget("at-risk") },
  LOAD_DELIVERY_RISK: { icon: <FieldTimeOutlined />, group: "operations", target: loadTarget("at-risk") },
  DRIVER_DOCUMENT_EXPIRY: {
    icon: <IdcardOutlined />,
    group: "documents",
    target: {
      navKey: "app:driver-expiring",
      href: () => driverProfileRoutes.expiring,
      labelKey: "notifications.center.actions.viewDocuments",
    },
  },
  INVOICE_DRAFT_PENDING: {
    icon: <FileTextOutlined />,
    group: "finance",
    target: {
      navKey: "res:invoices",
      href: () => draftInvoices,
      labelKey: "notifications.center.actions.openInvoices",
    },
  },
  PAYROLL_REMINDER: {
    icon: <WalletOutlined />,
    group: "finance",
    target: {
      navKey: "app:payroll",
      href: () => routes.payroll,
      labelKey: "notifications.center.actions.viewPayroll",
    },
  },
  REPORT_READY: {
    icon: <BarChartOutlined />,
    target: {
      navKey: "app:profitability",
      href: () => routes.profitability,
      labelKey: "notifications.center.actions.openReport",
    },
  },
  GENERAL: { icon: <BellOutlined /> },
};

/** Mức lạ hoặc thiếu thì coi là chỉ để biết, giống mặc định của backend. */
export const notificationSeverity = ({ severity = "" }: Notification): NotificationSeverity =>
  Object.hasOwn(NOTIFICATION_SEVERITY_TONES, severity) ? (severity as NotificationSeverity) : "INFO";

/** Backend yêu cầu coi loại lạ như `GENERAL`. */
export const notificationEventType = ({ eventType = "" }: Notification): NotificationEventType =>
  Object.hasOwn(NOTIFICATION_KINDS, eventType) ? (eventType as NotificationEventType) : "GENERAL";
