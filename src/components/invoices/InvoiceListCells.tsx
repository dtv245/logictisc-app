/** Các ô của danh sách hóa đơn. */
import { useCan } from "@refinedev/core";
import { Typography } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { getResourceCapabilities } from "@/components/crud/resourceCapabilities";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { recordPath, recordPaymentPath, routes } from "@/constants/routes";
import { useCustomerFormat } from "@/hooks/customers/useCustomerFormat";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import { useQuickViewParam } from "@/hooks/crud/useQuickViewParam";
import type { Invoice } from "@/types/invoices/invoice.types";
import { isLegacyDraftInvoice } from "@/utils/invoices/invoiceMutability";
import { invoiceKindLabel, isInvoiceCollectible } from "@/utils/invoices/invoiceStatus";

interface InvoiceCellProps {
  invoice: Invoice;
}

/** Chữ của Typography mặc định lớn hơn chữ trong bảng. */
const Muted = ({ children }: { children: ReactNode }) => (
  <Typography.Text style={{ fontSize: "inherit" }} type="secondary">{children}</Typography.Text>
);

export const InvoiceNumberCell = ({ invoice }: InvoiceCellProps) => {
  const { t } = useTranslation();
  const { viewLink } = useQuickViewParam();
  return (
    <TwoLineCell
      main={<Link className="table-number-link" {...viewLink(invoice.id)}>{invoice.number}</Link>}
      sub={invoiceKindLabel(invoice, t)}
    />
  );
};

export const InvoiceCustomerCell = ({ invoice: { customerName, sentToEmail } }: InvoiceCellProps) => (
  <TwoLineCell main={customerName?.trim() || "—"} sub={sentToEmail?.trim()} />
);

export const InvoiceSentCell = ({ invoice: { sentAt } }: InvoiceCellProps) => {
  const { t } = useTranslation();
  const { dayTime } = useLoadFormat();
  return sentAt ? dayTime(sentAt) : <Muted>{t("invoices.notSent")}</Muted>;
};

export const InvoiceDueCell = ({ invoice: { dueDate } }: InvoiceCellProps) => {
  const { t } = useTranslation();
  const { date } = useCustomerFormat();
  return dueDate ? date(dueDate) : <Muted>{t("invoices.noDueDate")}</Muted>;
};

export const InvoiceAmountCell = ({ amount, currency }: { amount?: number | null; currency?: string | null }) => {
  const { amount: format } = useLoadFormat();
  return amount == null ? "—" : format(amount, currency);
};

export const InvoiceSubtotalCell = ({ invoice }: InvoiceCellProps) => {
  const { t } = useTranslation();
  const { amount: format } = useLoadFormat();
  const subtotal = invoice.subtotalAmount == null ? "—" : format(invoice.subtotalAmount, invoice.subtotalCurrency);
  const tax = invoice.taxTotalAmount != null && invoice.taxTotalAmount > 0
    ? `${t("invoices.columns.tax")}: ${format(invoice.taxTotalAmount, invoice.taxTotalCurrency)}`
    : null;
  return <TwoLineCell main={subtotal} sub={tax} />;
};

/** Một việc nên làm tiếp: nháp thì sửa, còn nợ thì ghi tiền về, còn lại thì xem. */
export const InvoiceActionCell = ({ invoice }: InvoiceCellProps) => {
  const { t } = useTranslation();
  const { viewLink } = useQuickViewParam();
  const canEdit = useCan({ action: "edit", resource: "invoices" }).data?.can === true && getResourceCapabilities("invoices").edit;
  const canRecord = useCan({ action: "create", resource: "payments" }).data?.can === true && getResourceCapabilities("payments").create;
  if (canEdit && isLegacyDraftInvoice(invoice)) {
    return <Link to={recordPath(routes.resources.invoices.edit, invoice.id)}>{t("invoices.actions.continue")}</Link>;
  }
  if (canRecord && isInvoiceCollectible(invoice)) {
    return <Link to={recordPaymentPath(invoice.id)}>{t("invoices.actions.recordShort")}</Link>;
  }
  return <Link {...viewLink(invoice.id)}>{t("invoices.actions.view")}</Link>;
};
