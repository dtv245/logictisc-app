import type { BaseRecord } from "@refinedev/core";

/** Tên dễ đọc nhất của một bản ghi, dùng trong câu xác nhận và nhãn nút. */
export const getRecordDisplayName = (record: BaseRecord): string => {
  const candidate =
    record.name ??
    record.legalName ??
    record.title ??
    record.number ??
    record.code ??
    record.licensePlate ??
    record.fileName ??
    record.id;

  return candidate !== undefined && candidate !== null ? String(candidate).trim() : "";
};
