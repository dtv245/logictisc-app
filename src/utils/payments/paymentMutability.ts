import { isStatus } from "@/utils/status/statusMatch";

/** Backend chỉ cho sửa mô tả/số tham chiếu và hủy khi thanh toán còn PENDING (409 với trạng thái khác). */
export const isPaymentEditable = (record: unknown): boolean =>
  typeof record === "object" && record !== null && isStatus((record as { status?: unknown }).status, "PENDING");
