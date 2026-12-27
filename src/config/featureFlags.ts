/**
 * Các màn đã dựng xong giao diện nhưng còn đợi API, bật bằng `featureFlags` của runtime config.
 * Không khai báo nghĩa là tắt: không có trong menu và địa chỉ của màn ra trang 404.
 */
export type ScreenFlag =
  /** Trang của tài xế mở bằng liên kết `/t/:token`. */
  | "driverTripLink"
  /** Cài đặt > Kết nối Lark. */
  | "larkSettings"
  /** Khung app gọn hơn khi mở bên trong Lark. */
  | "larkShell";
