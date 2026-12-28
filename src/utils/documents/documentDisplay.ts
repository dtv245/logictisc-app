/** Cách hiện một tài liệu: loại, trạng thái, hồ sơ mà nó thuộc về và dung lượng. */
import type { TFunction } from "i18next";

import type { Document } from "@/types/documents/document.types";
import type { StatusTone } from "@/types/status.types";
import { isStatus } from "@/utils/status/statusMatch";
import { statusTone } from "@/utils/status/statusTone";

/** Backend so khớp đúng từng chữ, nên giấy vận tải giữ chữ in hoa như dữ liệu đã lưu. */
export const DOCUMENT_TYPES = [
  "proof_of_delivery", "BILL_OF_LADING", "inspection", "photo", "receipt", "driver_license", "signature", "other",
] as const;
export const DOCUMENT_STATUSES = ["active", "archived", "deleted"] as const;

/** Tên loại tài liệu; loại lạ thì trả lại đúng chữ backend gửi. */
export const documentTypeLabel = (type: string, t: TFunction): string => {
  const known = DOCUMENT_TYPES.find((value) => isStatus(type, value));
  return known ? t(`documents.types.${known}`) : type;
};

/** Giấy có hạn thì hạn quan trọng hơn trạng thái lưu. */
export const documentState = (
  { expiryStatus, status }: { expiryStatus?: Document["expiryStatus"]; status: string },
  t: TFunction,
): { label: string; tone: StatusTone } => {
  if (expiryStatus === "EXPIRED" || expiryStatus === "EXPIRING_SOON") {
    return { label: t(`documents.expiry.${expiryStatus}`), tone: statusTone(expiryStatus, "expiry") };
  }
  const known = DOCUMENT_STATUSES.find((value) => isStatus(status, value));
  return { label: known ? t(`documents.status.${known}`) : status, tone: statusTone(status) };
};

export interface DocumentOwner {
  id: string;
  resource: "drivers" | "loads" | "trucks";
}

/** Hồ sơ gốc của tệp. Tệp gắn nhiều hồ sơ thì theo `ownerType`. */
export const documentOwner = ({ employeeId, loadId, ownerType, truckId }: Document): DocumentOwner | null => {
  const owners: [type: string, resource: DocumentOwner["resource"], id: string | null | undefined][] = [
    ["load", "loads", loadId],
    ["truck", "trucks", truckId],
    ["employee", "drivers", employeeId],
  ];
  const [, resource, id] = owners.find(([type, , ownerId]) => ownerId && isStatus(ownerType, type))
    ?? owners.find(([, , ownerId]) => ownerId)
    ?? [];
  return resource && id ? { id, resource } : null;
};

/** Backend chưa cho biết POD đã xác nhận hay chưa, nên POD nào cũng được giữ. */
export const isDocumentDeletable = ({ type }: Pick<Document, "type">): boolean => !isStatus(type, "proof_of_delivery");

const KILOBYTE = 1024;

/** Dung lượng: "240 KB", "1,8 MB". */
export const fileSize = (bytes: number | null | undefined, locale: string): string => {
  if (bytes == null || !Number.isFinite(bytes) || bytes < 0) return "—";
  const [value, unit] = bytes < KILOBYTE
    ? [bytes, "B"]
    : bytes < KILOBYTE ** 2 ? [bytes / KILOBYTE, "KB"] : [bytes / KILOBYTE ** 2, "MB"];
  return `${value.toLocaleString(locale, { maximumFractionDigits: unit === "MB" ? 1 : 0 })} ${unit}`;
};

type FileKind = "image" | "other" | "pdf";

export const fileKind = ({ contentType, fileName }: Pick<Document, "contentType" | "fileName">): FileKind => {
  if (contentType?.includes("pdf") || /\.pdf$/i.test(fileName)) return "pdf";
  return contentType?.startsWith("image/") || /\.(gif|jpe?g|png|webp)$/i.test(fileName) ? "image" : "other";
};
