/** Các đơn đã giao của khách mà chưa vào hóa đơn, cùng đơn đang chọn dù đơn đó không còn trong danh sách. */
import { useOne } from "@refinedev/core";
import { useMemo } from "react";

import { ACTIVITY_LIMIT, useCustomerRecords } from "@/hooks/customers/useCustomerActivity";
import type { ApiError } from "@/types/api.types";
import type { Invoice } from "@/types/invoices/invoice.types";
import type { Load } from "@/types/loads/load.types";
import { loadsToInvoice } from "@/utils/customers/customerActivity";
import { isStatus } from "@/utils/status/statusMatch";

interface Selection {
  customerId?: string;
  /** Hóa đơn đang sửa: không tự báo là đơn đã có bản nháp. */
  invoiceId?: string;
  loadId?: string;
}

export const useInvoiceableLoads = ({ customerId, invoiceId, loadId }: Selection) => {
  const loads = useCustomerRecords<Load>("loads", customerId);
  const invoices = useCustomerRecords<Invoice>("invoices", customerId);
  const selected = useOne<Load, ApiError>({
    errorNotification: false,
    id: loadId ?? "",
    queryOptions: { enabled: Boolean(loadId), retry: false },
    resource: "loads",
  }).data?.data;

  const rows = useMemo(() => {
    const waiting = loadsToInvoice(loads.items ?? [], invoices.items ?? []);
    return selected && selected.id === loadId && !waiting.some(({ id }) => id === loadId) ? [selected, ...waiting] : waiting;
  }, [invoices.items, loadId, loads.items, selected]);
  const drafts = useMemo(
    () => new Map(
      (invoices.items ?? [])
        .filter((invoice) => invoice.loadId && invoice.id !== invoiceId && isStatus(invoice.status, "DRAFT"))
        .map((invoice) => [invoice.loadId, invoice]),
    ),
    [invoiceId, invoices.items],
  );

  return {
    drafts,
    error: loads.error ?? invoices.error,
    // Chưa chọn khách thì chưa có gì để tải.
    isLoading: Boolean(customerId) && (loads.isLoading || invoices.isLoading),
    isPartial: loads.total > ACTIVITY_LIMIT,
    refetch: () => {
      loads.refetch();
      invoices.refetch();
    },
    rows,
    selected: rows.find(({ id }) => id === loadId),
  };
};

export type InvoiceableLoads = ReturnType<typeof useInvoiceableLoads>;
