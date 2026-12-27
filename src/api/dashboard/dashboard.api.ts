/** Các báo cáo của tab "Kinh doanh" trên màn Tổng quan. */
import { getLogisticsApiClient } from "@/lib/apiClient";

export const REPORT_ENDPOINTS = {
  aging: "/api/reports/receivables/aging",
  costs: "/api/reports/costs/by-category",
  customers: "/api/reports/customers/concentration",
  delays: "/api/reports/operations/delays",
  drivers: "/api/reports/drivers/ranking",
  executive: "/api/reports/executive-summary",
  lanes: "/api/reports/profitability/by-lane",
  monthly: "/api/reports/financials/monthly",
  onTime: "/api/reports/operations/on-time-delivery",
  transit: "/api/reports/operations/transit-time",
  truckProfit: "/api/reports/profitability/by-truck",
} as const;

export type ReportName = keyof typeof REPORT_ENDPOINTS;
export type ReportParams = Readonly<Record<string, number | string>>;

export const fetchReport = async <T>(name: ReportName, params: ReportParams, signal?: AbortSignal): Promise<T> => {
  const { data } = await getLogisticsApiClient().instance.get<T>(REPORT_ENDPOINTS[name], { params, signal });
  return data;
};
