/** Dữ liệu của màn Kết nối Lark. Backend chưa có API; hình dạng đề xuất ghi ở TIEN-DO.md. */
import type { NotificationEventType, NotificationSeverity } from "@/types/notifications/notifications.types";

/** Loại thông báo bot gửi được: các loại backend đã có và các loại trong bản thiết kế. */
export type LarkBotKind =
  | NotificationEventType
  | "DISPATCH_PROPOSAL_READY"
  | "DRIVING_LIMIT_NEAR"
  | "INVOICE_OVERDUE"
  | "LOAD_DELIVERED"
  | "LOAD_WITHOUT_TRUCK"
  | "PAYMENT_UNMATCHED"
  | "POD_MISSING"
  | "TRUCK_DOCUMENT_EXPIRED"
  | "TRUCK_SIGNAL_LOST";

export type LarkBotChannel = "group" | "person";

export interface LarkBotRule {
  kind: LarkBotKind;
  severity: NotificationSeverity;
  toGroup: boolean;
  toPerson: boolean;
  /** Tin lương và báo cáo không bao giờ gửi vào nhóm. */
  isGroupLocked?: boolean;
}

export type LarkSendWindow = "ANYTIME" | "DIGEST" | "SHIFT" | "WORK_HOURS";

export interface LarkConflict {
  id: string;
  /** Tên bản ghi, ví dụ tên tài xế hoặc số đơn. */
  record: string;
  field: string;
  appValue: string;
  larkValue: string;
}

export interface LarkBaseTable {
  key: "drivers" | "loads";
  conflicts: readonly LarkConflict[];
  lastSyncedAt?: string;
  rows: number;
}

export interface LarkEmployee {
  id: string;
  name: string;
  /** Chức danh trong hồ sơ nhân viên. */
  title: string;
  isLinked: boolean;
}

export interface LarkPerson {
  id: string;
  name: string;
  email?: string;
}

export interface LarkSettings {
  base: { environment: "live" | "test"; tables: readonly LarkBaseTable[] };
  bot: {
    groupName?: string;
    isEnabled: boolean;
    rules: readonly LarkBotRule[];
    windows: Readonly<Record<NotificationSeverity, LarkSendWindow>>;
  };
  employees: readonly LarkEmployee[];
  signIn: { appName: string; callbackUrl: string; isAutomatic: boolean; isEnabled: boolean; maskedAppId: string };
}

export type LarkCheckPart = "base" | "bot" | "callback" | "credentials" | "permissions";

export interface LarkCheck {
  part: LarkCheckPart;
  isOk: boolean;
  /** Câu báo của Lark khi hỏng. */
  detail?: string;
}
