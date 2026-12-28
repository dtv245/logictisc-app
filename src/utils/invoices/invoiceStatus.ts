/** Hóa đơn đang ở bước nào, quá hạn trả mấy ngày và còn được ghi tiền về không. */
import type { TFunction } from "i18next";

import type { Invoice } from "@/types/invoices/invoice.types";
import { isStatus } from "@/utils/status/statusMatch";

/** Các bước của một hóa đơn, theo thứ tự. Backend còn ba trạng thái duyệt cũ nhưng không lập hóa đơn mới theo cách đó. */
export const INVOICE_STATUSES = ["DRAFT", "ISSUED", "SENT", "PARTIALLY_PAID", "PAID", "CANCELLED"] as const;
export const INVOICE_TYPES = ["CUSTOMER", "COMMERCIAL", "ADJUSTMENT", "FREIGHT"] as const;

/** Các trạng thái backend tính là doanh thu (`InvoiceStatus.countsAsRevenue`). */
const ISSUED = ["ISSUED", "SENT", "PARTIALLY_PAID", "PAID"] as const;
const DAY_MS = 86_400_000;

export const isInvoiceIssued = ({ status }: Pick<Invoice, "status">): boolean =>
  ISSUED.some((value) => isStatus(status, value));

/** `today` là ngày dạng `YYYY-MM-DD`. Đến đúng hạn, chưa phát hành hoặc đã thu đủ thì là 0. */
export const invoiceOverdueDays = ({ dueDate, status }: Pick<Invoice, "dueDate" | "status">, today: string): number => {
  if (!dueDate || !isInvoiceIssued({ status }) || isStatus(status, "PAID")) return 0;
  const days = (Date.parse(today) - Date.parse(dueDate.slice(0, 10))) / DAY_MS;
  return days > 0 ? days : 0;
};

export const isInvoiceOverdue = (invoice: Pick<Invoice, "dueDate" | "status">, today: string): boolean =>
  invoiceOverdueDays(invoice, today) > 0;

/** Cùng điều kiện với `POST /api/payments`: đã phát hành, chưa thu đủ và không phải hóa đơn giảm trừ. */
export const isInvoiceCollectible = ({ economicSign, invoicePurpose, status }: Invoice): boolean =>
  isInvoiceIssued({ status }) && !isStatus(status, "PAID") && (economicSign ?? 1) > 0 && !isStatus(invoicePurpose, "CREDIT");

export const invoiceStatusLabel = (status: string, t: TFunction): string =>
  t(`invoices.status.${status.toUpperCase()}`, { defaultValue: status });

/** Hóa đơn lập từ bảng cước ghi mục đích; hóa đơn nhập tay ghi loại. */
export const invoiceKindLabel = ({ invoicePurpose, type }: Pick<Invoice, "invoicePurpose" | "type">, t: TFunction): string =>
  invoicePurpose
    ? t(`invoices.purposes.${invoicePurpose.toUpperCase()}`, { defaultValue: invoicePurpose })
    : t(`invoices.types.${type.toUpperCase()}`, { defaultValue: type });
