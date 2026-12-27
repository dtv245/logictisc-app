/** Các khoản, phiếu thu và đơn hàng của một hóa đơn. */
import { useCan, useCustom, useList, useOne } from "@refinedev/core";

import type { ApiError } from "@/types/api.types";
import type { Invoice, InvoiceLineDetail } from "@/types/invoices/invoice.types";
import type { Load } from "@/types/loads/load.types";
import type { Payment } from "@/types/payments/payments.types";

/** Mức tối đa của một trang backend; một hóa đơn không có tới chừng này phiếu thu. */
const MAX_PAYMENTS = 100;
const NO_PAYMENTS: Payment[] = [];

export const useInvoiceLines = (invoiceId: string) => {
  const query = useCustom<InvoiceLineDetail[], ApiError>({
    errorNotification: false,
    method: "get",
    queryOptions: { retry: false },
    url: `/api/invoices/${encodeURIComponent(invoiceId)}/lines`,
  });
  return {
    error: query.error,
    isLoading: query.isLoading,
    items: query.data?.data,
    refetch: () => void query.refetch(),
  };
};

export const useInvoicePayments = (invoiceId?: string) => {
  const canList = useCan({ action: "list", resource: "payments" }).data?.can === true;
  const query = useList<Payment, ApiError>({
    errorNotification: false,
    filters: [{ field: "invoiceId", operator: "eq", value: invoiceId }],
    pagination: { current: 1, pageSize: MAX_PAYMENTS },
    queryOptions: { enabled: canList && Boolean(invoiceId), retry: false },
    resource: "payments",
    sorters: [{ field: "recordedAt", order: "asc" }],
  });
  return {
    canList,
    error: query.error,
    isLoading: canList && Boolean(invoiceId) && query.isLoading,
    items: query.data?.data ?? NO_PAYMENTS,
    refetch: () => void query.refetch(),
  };
};

/** Số của đơn hàng đi kèm; hóa đơn chỉ giữ id của đơn. */
export const useInvoiceLoadNumber = ({ loadId }: Invoice) => {
  const canShow = useCan({ action: "show", queryOptions: { enabled: Boolean(loadId) }, resource: "loads" }).data?.can === true;
  const { data } = useOne<Load, ApiError>({
    errorNotification: false,
    id: loadId ?? "",
    queryOptions: { enabled: canShow && Boolean(loadId), retry: false },
    resource: "loads",
  });
  return { canShow: canShow && Boolean(loadId), number: data?.data.number };
};
