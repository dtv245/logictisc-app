import type { OpenNotificationParams } from "@refinedev/core";
import type { TFunction } from "i18next";

/** Backend trả `VERSION_CONFLICT`; mã sau là tên cũ còn dùng ở vài API. */
export const VERSION_CONFLICT_CODES: readonly string[] = [
  "VERSION_CONFLICT",
  "CONCURRENT_MODIFICATION_CONFLICT",
];

/** Trả về true khi lỗi là xung đột phiên bản sửa trùng (409) đã được `useResourceEditContract` hiển thị tại trang. */
export const isVersionConflictError = (error?: { code?: string; statusCode?: number } | null): boolean =>
  error?.statusCode === 409 && VERSION_CONFLICT_CODES.includes(error.code ?? "");

const readText = (value: unknown): string | undefined => {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

/** Rút tên gọi ngắn gọn của bản ghi (biển số, tên khách, số đơn...) cho câu thông báo thành công (L-13). */
export const extractRecordLabel = (
  resource: string,
  record?: Record<string, unknown> | null,
): string | undefined => {
  if (!record) return undefined;
  if (resource === "trucks") {
    return readText(record.licensePlate) ?? readText(record.code) ?? readText(record.name);
  }
  if (resource === "drivers" || resource === "employees") {
    const full = readText(record.fullName);
    if (full) return full;
    const joined = [readText(record.firstName), readText(record.lastName)].filter(Boolean).join(" ").trim();
    return joined || readText(record.name) || readText(record.employeeCode);
  }
  if (resource === "loads" || resource === "trips") {
    return readText(record.number) ?? readText(record.name) ?? readText(record.code);
  }
  if (resource === "invoices") {
    return readText(record.invoiceNumber) ?? readText(record.number) ?? readText(record.code);
  }
  if (resource === "payments") {
    return readText(record.receiptNumber) ?? readText(record.referenceNumber) ?? readText(record.number);
  }
  return readText(record.name) ?? readText(record.code) ?? readText(record.number) ?? readText(record.title);
};

interface CrudSuccessNotificationOptions {
  action: "create" | "update";
  key?: string;
  record?: Record<string, unknown> | null;
  resource: string;
  resourceLabel?: string;
  t: TFunction;
}

/**
 * Tạo thông báo thành công một câu có tên việc và tên bản ghi (ví dụ "Đã thêm xe 51C-123.45"),
 * không lặp thêm dòng phụ "Thao tác thành công" (L-13).
 */
export const crudSuccessNotification = ({
  action,
  key,
  record,
  resource,
  resourceLabel,
  t,
}: CrudSuccessNotificationOptions): OpenNotificationParams => {
  const fallbackName = resourceLabel?.trim() || t(`notifications.resourceNames.${resource}`, { defaultValue: resource });
  const noun = t(`notifications.crud.resources.${resource}`, { defaultValue: fallbackName });
  const name = extractRecordLabel(resource, record);
  const messageKey =
    action === "create"
      ? name
        ? "notifications.crud.createdNamed"
        : "notifications.crud.created"
      : name
        ? "notifications.crud.updatedNamed"
        : "notifications.crud.updated";

  return {
    key: key ?? `${action}-${resource}`,
    message: t(messageKey, { name, resource: noun }),
    type: "success",
  };
};
