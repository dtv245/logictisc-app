/** Đơn, hóa đơn và công nợ của một khách. Phần nào người dùng không được xem thì không gọi API. */
import { useCan, useList } from "@refinedev/core";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { fetchCustomerBalance } from "@/api/customers/customers.api";
import { DEFAULT_CURRENCY } from "@/constants/currency";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import type { ApiError } from "@/types/api.types";
import type { Customer } from "@/types/customers/customer.types";
import type { Invoice } from "@/types/invoices/invoice.types";
import type { Load } from "@/types/loads/load.types";
import { summarizeCustomerLoads, uninvoicedLoads } from "@/utils/customers/customerActivity";

/** Mức tối đa của một trang backend. Khách có nhiều đơn hơn thì số liệu tính trên các đơn gần nhất. */
export const ACTIVITY_LIMIT = 100;

const NO_LOADS: Load[] = [];
const NO_INVOICES: Invoice[] = [];

/** Đơn hoặc hóa đơn gần nhất của một khách. */
export const useCustomerRecords = <T extends Invoice | Load>(resource: "invoices" | "loads", customerId?: string) => {
  const canList = useCan({ action: "list", resource }).data?.can === true;
  const query = useList<T, ApiError>({
    errorNotification: false,
    filters: [{ field: "customerId", operator: "eq", value: customerId }],
    pagination: { current: 1, pageSize: ACTIVITY_LIMIT },
    queryOptions: { enabled: canList && Boolean(customerId), retry: false },
    resource,
    sorters: [{ field: "number", order: "desc" }],
  });
  return {
    canList,
    error: query.error,
    isLoading: canList && query.isLoading,
    items: query.data?.data,
    refetch: () => void query.refetch(),
    total: query.data?.total ?? 0,
  };
};

const useCustomerBalance = (customerId: string | undefined, currency: string) => {
  const { tenant } = useCurrentTenant();
  const canView = useCan({ action: "FINANCIAL_VIEW", resource: "reports" }).data?.can === true;
  const query = useQuery({
    enabled: canView && Boolean(customerId),
    queryFn: ({ signal }) => fetchCustomerBalance(customerId ?? "", currency, signal),
    queryKey: ["customer-balance", tenant?.tenantKey, customerId, currency],
    retry: false,
  });
  return {
    canView,
    error: query.data ? null : query.error,
    isLoading: canView && query.isLoading,
    refetch: () => void query.refetch(),
    report: query.data,
  };
};

export const useCustomerActivity = (customer: Customer | undefined) => {
  const currency = customer?.defaultCurrency || DEFAULT_CURRENCY;
  const loads = useCustomerRecords<Load>("loads", customer?.id);
  const invoices = useCustomerRecords<Invoice>("invoices", customer?.id);
  const balance = useCustomerBalance(customer?.id, currency);
  const loadItems = loads.items ?? NO_LOADS;
  const invoiceItems = invoices.items ?? NO_INVOICES;

  return {
    balance,
    currency,
    invoices: { ...invoices, items: invoiceItems },
    loads: { ...loads, items: loadItems },
    summary: useMemo(() => summarizeCustomerLoads(loadItems, new Date()), [loadItems]),
    uninvoiced: useMemo(() => uninvoicedLoads(loadItems, invoiceItems, currency), [currency, invoiceItems, loadItems]),
  };
};

export type CustomerActivity = ReturnType<typeof useCustomerActivity>;
