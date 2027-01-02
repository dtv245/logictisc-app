import type { ReactNode } from "react";

/** Tám tông đặt tên theo nghĩa, chung nhau sáu họ màu. Màu nằm ở `utils/status/statusPalette`. */
export type StatusTone =
  /** Đỏ: đã trễ, quá hạn, sự cố; phải xử lý ngay. */
  | "error"
  /** Đỏ: gấp, còn ít thời gian; xử lý trong ca. */
  | "urgent"
  /** Vàng: cần chú ý, còn thiếu, đang chờ người làm. */
  | "warning"
  /** Xanh dương: đã xếp, đang xử lý, thông tin. */
  | "processing"
  /** Xanh dương: hàng đang trên đường, tiền đang về. */
  | "moving"
  /** Xanh lá: xong, đạt, sẵn sàng. */
  | "success"
  /** Xanh chanh: app hoặc AI đề xuất, chưa có người duyệt. */
  | "suggestion"
  /** Xám: nháp, chưa bắt đầu, đã hủy, ngừng chạy. */
  | "neutral";

/** Trạng thái cần thêm biểu tượng bên cạnh chữ và màu. */
export interface StatusStyleConfig {
  tone: StatusTone;
  icon?: ReactNode;
}

export type StatusToneMap = Readonly<Record<string, StatusTone | StatusStyleConfig>>;

/** Một điều kiện đạt, cần chú ý hoặc không đạt. */
export type ConditionState = "fail" | "ok" | "warn";
