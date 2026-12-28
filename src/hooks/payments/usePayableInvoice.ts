/** Hóa đơn sắp ghi tiền: khách, tiền đã ghi và còn ghi được bao nhiêu. */
import { useOne } from "@refinedev/core";

import { useInvoicePayments } from "@/hooks/invoices/useInvoiceRecords";
import type { ApiError } from "@/types/api.types";
import type { Customer } from "@/types/customers/customer.types";
import type { Invoice } from "@/types/invoices/invoice.types";
import { summarizePayments } from "@/utils/payments/paymentStatus";

export const usePayableInvoice = (invoiceId?: string) => {
  const invoiceQuery = useOne<Invoice, ApiError>({
    errorNotification: false,
    id: invoiceId ?? "",
    queryOptions: { enabled: Boolean(invoiceId), retry: false },
    resource: "invoices",
  });
  const invoice = invoiceId ? invoiceQuery.data?.data : undefined;
  const payments = useInvoicePayments(invoiceId);
  const customerId = invoice?.customerId ?? undefined;
  const customerQuery = useOne<Customer, ApiError>({
    errorNotification: false,
    id: customerId ?? "",
    queryOptions: { enabled: Boolean(customerId), retry: false },
    resource: "customers",
  });

  const isLoading = Boolean(invoiceId) && (invoiceQuery.isLoading || payments.isLoading);
  const isKnown = Boolean(invoice) && !isLoading && payments.canList && !payments.error;
  const { collected, outstanding, pending } = summarizePayments(invoice ?? {}, payments.items);
  return {
    collected,
    customer: customerId ? customerQuery.data?.data : undefined,
    error: invoiceQuery.error ?? payments.error,
    invoice,
    isLoading,
    /** Đã biết hóa đơn không gắn với khách nào có địa chỉ, để mở sẵn phần địa chỉ. */
    isCustomerSettled: Boolean(invoice) && (!customerId || !customerQuery.isLoading),
    pending,
    refetch: () => {
      void invoiceQuery.refetch();
      payments.refetch();
    },
    /** Phiếu chờ đối chiếu cũng giữ chỗ, đúng cách backend tính. `undefined` là chưa biết. */
    remaining: isKnown ? Math.max(0, outstanding - pending) : undefined,
  };
};

export type PayableInvoice = ReturnType<typeof usePayableInvoice>;
