/** Hóa đơn đã phát hành chưa, đã quá hạn trả chưa. */
import type { Invoice } from "@/types/invoices/invoice.types";
import { isStatus } from "@/utils/statusMatch";

/** Các trạng thái backend tính là doanh thu (`InvoiceStatus.countsAsRevenue`). */
const ISSUED = ["ISSUED", "SENT", "PARTIALLY_PAID", "PAID"] as const;

export const isInvoiceIssued = ({ status }: Pick<Invoice, "status">): boolean =>
  ISSUED.some((value) => isStatus(status, value));

/** `today` là ngày dạng `YYYY-MM-DD`; đến đúng hạn vẫn chưa tính là quá hạn. */
export const isInvoiceOverdue = (invoice: Pick<Invoice, "dueDate" | "status">, today: string): boolean =>
  Boolean(invoice.dueDate) && isInvoiceIssued(invoice) && !isStatus(invoice.status, "PAID")
  && String(invoice.dueDate).slice(0, 10) < today;
