/** Ba báo cáo lợi nhuận của backend. Báo cáo theo xe tính trên mọi đơn nên chỉ gọi khi mở tab đó. */
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { fetchReport } from "@/api/dashboard/dashboard.api";
import { financialQueryKeys, listLoadProfitabilityPage } from "@/api/profitability/profitability.api";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import type { LaneProfitabilityReport, TruckProfitabilityReport } from "@/types/handoff.generated";
import { laneProfitRows, loadProfitRow, truckProfitRows, type ProfitRow } from "@/utils/profitability/profitRows";

const STALE_MS = 30_000;

export interface ProfitReport<T extends ProfitRow = ProfitRow> {
  error: unknown;
  isFetching: boolean;
  isLoading: boolean;
  refetch: () => void;
  rows: T[] | undefined;
}

interface QueryState {
  error: unknown;
  isFetching: boolean;
  isInitialLoading: boolean;
  refetch: () => unknown;
}

const reportOf = <T extends ProfitRow>(query: QueryState, rows: T[] | undefined): ProfitReport<T> => ({
  error: rows ? null : query.error,
  isFetching: query.isFetching,
  isLoading: query.isInitialLoading,
  refetch: () => void query.refetch(),
  rows,
});

/** Kèm công ty để số liệu tài chính của công ty này không hiện cho công ty khác. */
const useReportKey = () => {
  const { tenant } = useCurrentTenant();
  const tenantKey = tenant?.tenantKey;
  return {
    byLoad: (loadId?: string) => financialQueryKeys.byLoad(tenantKey, loadId),
    enabled: Boolean(tenantKey),
    keyOf: (name: string) => ["profitability", tenantKey, name] as const,
  };
};

export const useLaneProfit = () => {
  const { enabled, keyOf } = useReportKey();
  const query = useQuery({
    enabled,
    queryFn: ({ signal }) => fetchReport<LaneProfitabilityReport[]>("lanes", {}, signal),
    queryKey: keyOf("by-lane"),
    retry: false,
    staleTime: STALE_MS,
  });
  return reportOf(query, useMemo(() => query.data && laneProfitRows(query.data), [query.data]));
};

export const useTruckProfit = (isOpen: boolean) => {
  const { enabled, keyOf } = useReportKey();
  const query = useQuery({
    enabled: enabled && isOpen,
    queryFn: ({ signal }) => fetchReport<TruckProfitabilityReport[]>("truckProfit", {}, signal),
    queryKey: keyOf("by-truck"),
    retry: false,
    staleTime: STALE_MS,
  });
  return reportOf(query, useMemo(() => query.data && truckProfitRows(query.data), [query.data]));
};

export const useLoadProfit = ({ page, pageSize }: { page: number; pageSize: number }) => {
  const { byLoad, enabled } = useReportKey();
  const query = useQuery({
    enabled,
    keepPreviousData: true,
    queryFn: ({ signal }) => listLoadProfitabilityPage(page, pageSize, undefined, signal),
    queryKey: [...byLoad(), page, pageSize],
    retry: false,
    staleTime: STALE_MS,
  });
  const rows = useMemo(() => query.data?.rows.map(loadProfitRow), [query.data]);
  return { ...reportOf(query, rows), total: query.data?.pagination?.total ?? rows?.length };
};

/** Một đơn mở từ link nhưng không nằm trong trang đang xem. */
export const useOneLoadProfit = (loadId: string | undefined) => {
  const { byLoad, enabled } = useReportKey();
  const query = useQuery({
    enabled: enabled && Boolean(loadId),
    queryFn: ({ signal }) => listLoadProfitabilityPage(1, 1, loadId, signal),
    queryKey: byLoad(loadId),
    retry: false,
    staleTime: STALE_MS,
  });
  return reportOf(query, useMemo(() => query.data?.rows.map(loadProfitRow), [query.data]));
};
