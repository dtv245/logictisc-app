/** Nhãn của bản ghi trong ô chọn quan hệ (`EntityPicker`): người dùng không phải đọc id. */
import type { RelationRecord } from "@/types/crud/resourceForm.types";

/** Tài xế: "Trần Văn Bình (binh@congty.vn)". */
export const driverLabel = ({ email, firstName, id, lastName }: RelationRecord): string => {
  const name = [firstName, lastName].filter(Boolean).join(" ");
  if (!name) return String(email ?? id ?? "");
  return email ? `${name} (${email})` : name;
};

/** Đơn hàng và chuyến: "#1043 · Hà Nội – Hải Phòng". */
export const numberedLabel = ({ id, name, number }: RelationRecord): string =>
  [number ? `#${number}` : undefined, name].filter(Boolean).join(" · ") || String(id ?? "");
