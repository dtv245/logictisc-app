/** Các ô của danh sách phiếu thu. */
import { useCan, useOne } from "@refinedev/core";
import { Link } from "react-router-dom";

import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { recordPath, routes } from "@/constants/routes";
import { useCustomerFormat } from "@/hooks/customers/useCustomerFormat";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import { useQuickViewParam } from "@/hooks/crud/useQuickViewParam";
import type { ApiError } from "@/types/api.types";
import type { Invoice } from "@/types/invoices/invoice.types";
import type { Payment } from "@/types/payments/payments.types";

interface PaymentCellProps {
  payment: Payment;
}

export const PaymentDateCell = ({ payment: { id, recordedAt } }: PaymentCellProps) => {
  const { viewLink } = useQuickViewParam();
  const { instantTime } = useCustomerFormat();
  return <Link className="table-number-link" {...viewLink(id)}>{instantTime(recordedAt)}</Link>;
};

/** Phiếu thu của backend chỉ giữ hóa đơn, nên tên khách đọc từ hóa đơn đó. */
export const PaymentCustomerCell = ({ payment: { invoiceId } }: PaymentCellProps) => {
  const canShow = useCan({ action: "show", resource: "invoices" }).data?.can === true;
  const { data } = useOne<Invoice, ApiError>({
    errorNotification: false,
    id: invoiceId,
    queryOptions: { enabled: canShow && Boolean(invoiceId), retry: false },
    resource: "invoices",
  });
  return <>{data?.data.customerName?.trim() || "—"}</>;
};

export const PaymentInvoiceCell = ({ payment: { invoiceId, invoiceNumber } }: PaymentCellProps) =>
  invoiceId && invoiceNumber ? (
    <Link className="table-number-link" to={recordPath(routes.resources.invoices.show, invoiceId)}>{invoiceNumber}</Link>
  ) : <>—</>;

export const PaymentAmountCell = ({ payment: { amountAmount, amountCurrency } }: PaymentCellProps) => {
  const { amount } = useLoadFormat();
  return <>{amount(Number(amountAmount), amountCurrency)}</>;
};

/** Tiền mặt không có mã giao dịch, khi đó diễn giải lên dòng đầu. */
export const PaymentReferenceCell = ({ payment }: PaymentCellProps) => {
  const reference = payment.referenceNumber?.trim();
  const description = payment.description?.trim();
  return <TwoLineCell main={reference || description || "—"} sub={reference ? description : undefined} />;
};
