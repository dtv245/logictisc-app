/**
 * Chứa các kiểu dữ liệu thông báo trong ứng dụng và kết nối Telegram.
 */

// Backend lưu trường này dạng String tự do (không có enum Java); các giá trị là danh sách UI đưa ra, backend không kiểm tra.
export type TelegramChatType = "private" | "group" | "supergroup" | "channel";

// Backend lưu trường này dạng String tự do (không có enum Java); các giá trị là danh sách UI đưa ra, backend không kiểm tra.
export type TelegramChatRole =
  | "driver"
  | "dispatcher"
  | "manager"
  | "customer";

/** Mức gấp, trùng `NotificationSeverity` của backend. */
export type NotificationSeverity = "CRITICAL" | "HIGH" | "MEDIUM" | "INFO";

/** Nguồn sinh ra thông báo, trùng `NotificationEventType` của backend. */
export type NotificationEventType =
  | "GENERAL"
  | "DRIVER_DOCUMENT_EXPIRY"
  | "LOAD_OVERDUE"
  | "LOAD_DELIVERY_RISK"
  | "LOAD_EXCEPTION"
  | "INVOICE_DRAFT_PENDING"
  | "REPORT_READY"
  | "PAYROLL_REMINDER";

export type NotificationGroup = "operations" | "documents" | "finance";

/** Thông báo hiển thị cho người dùng trong ứng dụng. */
export interface Notification {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  createdDate: string;
  /** Để `string` vì backend có thể thêm giá trị mới; đọc qua `notificationSeverity`. */
  severity?: string;
  /** Để `string` vì backend có thể thêm giá trị mới; đọc qua `notificationEventType`. */
  eventType?: string;
}

/** Chat Telegram được liên kết để nhận thông báo vận hành. */
export interface TelegramChat {
  id: string;
  chatId: number;
  chatType: TelegramChatType;
  role?: TelegramChatRole | null;
  userId?: string | null;
  username?: string | null;
  firstName?: string | null;
  groupTitle?: string | null;
  notificationsEnabled: boolean;
  connectedAt: string;
  lastInteractionAt?: string | null;
}
