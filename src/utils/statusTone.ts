/**
 * Tra tông màu của một trạng thái theo cặp (đối tượng, giá trị).
 *
 * Cùng một chữ có thể khác nghĩa: `ACTIVE` của chuyến là đã phát lệnh (xanh dương), của khách
 * hàng là đang hoạt động (xanh lá). Bảng riêng của đối tượng được tra trước, sau đó tới bảng chung.
 *
 * Giá trị lạ rơi về `neutral` chứ không ném lỗi: nhiều trạng thái ở backend là cột `text` tự do,
 * ô đó vẫn phải hiện ra, chỉ là không tô màu. Backend thêm trạng thái mới thì thêm vào đây trước.
 */
import type { StatusTone } from "@/types/status.types";

type ToneTable = Readonly<Record<string, StatusTone>>;

/** Đúng các giá trị ở `GET /api/meta/enums` và các enum trạng thái của backend, khoá chữ thường. */
export const subjectStatusTones = {
  loads: {
    draft: "neutral",
    open: "warning",
    pending: "warning",
    assigned: "processing",
    dispatched: "processing",
    picked_up: "moving",
    in_transit: "moving",
    delivered: "success",
    completed: "success",
    cancelled: "neutral",
  },
  trips: {
    draft: "neutral",
    planned: "warning",
    active: "processing",
    dispatched: "processing",
    in_progress: "moving",
    in_transit: "moving",
    completed: "success",
    cancelled: "neutral",
  },
  trucks: {
    available: "success",
    active: "processing",
    on_trip: "processing",
    in_use: "processing",
    maintenance: "warning",
    out_of_service: "neutral",
    inactive: "neutral",
  },
  drivers: {
    active: "success",
    available: "success",
    on_trip: "processing",
    off_duty: "neutral",
    on_leave: "warning",
    suspended: "error",
    inactive: "neutral",
    terminated: "neutral",
  },
  invoices: {
    draft: "neutral",
    pending_approval: "warning",
    approved: "processing",
    rejected: "error",
    issued: "processing",
    sent: "processing",
    partially_paid: "moving",
    paid: "success",
    cancelled: "neutral",
  },
  /** Dùng chung cho quyết toán và bảng lương. */
  payroll: {
    draft: "neutral",
    calculated: "processing",
    validation_required: "urgent",
    in_review: "warning",
    approved: "processing",
    locked: "processing",
    payment_scheduled: "moving",
    paid: "success",
    cancelled: "neutral",
  },
  /** Việc trả tiền cho từng tài xế và từng lần gửi lệnh trả. */
  payouts: {
    calculated: "neutral",
    pending: "neutral",
    no_payment_required: "neutral",
    scheduled: "processing",
    submitted: "processing",
    processing: "moving",
    payment_pending: "moving",
    paid: "success",
    succeeded: "success",
    retry_scheduled: "warning",
    validation_required: "urgent",
    reconciliation_required: "urgent",
    failed: "error",
    payment_failed: "error",
  },
  /** Hạn của giấy tờ. */
  expiry: {
    valid: "success",
    expiring_soon: "warning",
    expired: "error",
  },
  /** Vi phạm giao thông và tai nạn trong hồ sơ tài xế. */
  incidents: {
    open: "urgent",
    reported: "urgent",
    under_review: "warning",
    disputed: "warning",
    resolved: "success",
    closed: "success",
    cancelled: "neutral",
  },
  /** Điểm dừng của chuyến. */
  stops: {
    pending: "neutral",
    en_route: "moving",
    arrived: "warning",
    service_started: "processing",
    service_completed: "processing",
    departed: "success",
  },
} as const satisfies Record<string, ToneTable>;

export type StatusSubject = keyof typeof subjectStatusTones;

/**
 * Bảng chung cho đối tượng chưa có bảng riêng. Khoá là chữ **thường**; `statusTone` tự chuẩn hoá
 * trước khi tra. Đỏ chỉ dành cho trễ, quá hạn, sự cố và thất bại: đã hủy là xám.
 *
 * Mọi khoá ở đây đều phải có bản dịch trong `forms.options.*` — có test kiểm
 * điều đó, vì tô màu cho một giá trị không dịch được thì ô đó vẫn hiện enum thô.
 */
export const statusTones: ToneTable = {
  // success — đã đạt đích
  active: "success",
  available: "success",
  feasible: "success",
  completed: "success",
  delivered: "success",
  loaded: "success",
  paid: "success",
  succeeded: "success",
  approved: "success",
  verified: "success",
  posted: "success",
  certified: "success",
  safe: "success",
  closed: "success",

  // processing — đang trong luồng
  assigned: "processing",
  dispatched: "processing",
  issued: "processing",
  processing: "processing",
  invoiced: "processing",
  calculated: "processing",
  in_review: "processing",
  locked: "processing",
  payment_scheduled: "processing",
  submitted: "processing",
  reviewed: "processing",
  minor: "processing",

  // moving — hàng đang trên đường
  in_transit: "moving",
  picked_up: "moving",

  // warning — đang chờ hoặc đang bị chặn
  maintenance: "warning",
  on_leave: "warning",
  partially_paid: "warning",
  pending: "warning",
  refunded: "warning",
  suspended: "warning",
  pending_approval: "warning",
  validation_required: "warning",
  defect_found: "warning",
  under_review: "warning",
  moderate: "warning",

  // error — sự cố hoặc thất bại
  failed: "error",
  out_of_service: "error",
  rejected: "error",
  infeasible: "error",
  severe: "error",
  serious: "error",
  fatal: "error",

  // neutral — chưa bắt đầu, đã hủy hoặc không hoạt động
  archived: "neutral",
  cancelled: "neutral",
  deleted: "neutral",
  draft: "neutral",
  empty: "neutral",
  inactive: "neutral",
  planned: "neutral",
  reversed: "neutral",
  terminated: "neutral",
  voided: "neutral",
};

const hasTones = (subject: string | undefined): subject is StatusSubject =>
  subject !== undefined && Object.hasOwn(subjectStatusTones, subject);

/**
 * Tông của một trạng thái. Luôn trả về một tông.
 *
 * Không phân biệt hoa thường: enum của backend là `UPPER_SNAKE_CASE`, còn dữ liệu cũ và form dùng
 * chữ thường. `subject` nhận cả tên resource bất kỳ; tên không có bảng riêng thì dùng bảng chung.
 */
export const statusTone = (value: unknown, subject?: StatusSubject | (string & {})): StatusTone => {
  if (typeof value !== "string") return "neutral";

  const key = value.trim().toLowerCase();
  const own: ToneTable = hasTones(subject) ? subjectStatusTones[subject] : {};
  if (Object.hasOwn(own, key)) return own[key];
  return Object.hasOwn(statusTones, key) ? statusTones[key] : "neutral";
};
