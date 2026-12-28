/**
 * Hook cung cấp Live Badges (chỉ số thời gian thực) cho thanh điều hướng AppSider.
 * Cung cấp:
 * 1. Số lượng đề xuất điều phối AI chờ duyệt, gắn vào mục menu Điều phối (`app:tms-dispatch`)
 *    vì tab Chờ duyệt nằm trong màn Điều phối.
 * 2. Số giấy tờ của tài xế sắp hết hạn (`app:driver-expiring`).
 */

import { createContext, useContext } from "react";
import { defaultContext, useQuery, QueryClient } from "@tanstack/react-query";
import { fetchPendingSuggestions } from "@/api/tms-flow/tmsFlow.api";
import { driverProfileApi } from "@/api/drivers/driver-profile.api";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";

export type NavBadge = {
  count: number;
  /** Câu hiện khi rê chuột vào mục menu, nhận `count`. */
  tooltipKey: string;
};

export type NavBadgesMap = Record<string, NavBadge>;

export interface UseNavLiveBadgesOptions {
  allowedKeys?: ReadonlySet<string>;
  refetchIntervalMs?: number;
}

const dummyQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      enabled: false,
      retry: false,
    },
  },
});
const DummyQueryContext = createContext<QueryClient | undefined>(dummyQueryClient);

export const useNavLiveBadges = (
  options: UseNavLiveBadgesOptions = {},
): NavBadgesMap => {
  const { allowedKeys, refetchIntervalMs = 60_000 } = options;
  const { tenant } = useCurrentTenant();

  // Kiểm tra xem ứng dụng có QueryClientProvider hay không để an toàn tuyệt đối trong unit test
  const actualQueryClient = useContext(defaultContext);
  const hasClient = Boolean(actualQueryClient);
  const queryContext = hasClient ? undefined : DummyQueryContext;

  const isApprovalsAllowed = allowedKeys
    ? allowedKeys.has("app:tms-dispatch")
    : true;
  const isExpiringAllowed = allowedKeys
    ? allowedKeys.has("app:driver-expiring")
    : true;

  // 1. Số lượng đề xuất AI chờ duyệt
  const pendingQuery = useQuery({
    queryKey: ["tms", "pending-suggestions", tenant?.tenantKey],
    queryFn: fetchPendingSuggestions,
    context: queryContext,
    enabled: hasClient && isApprovalsAllowed,
    staleTime: refetchIntervalMs,
    refetchInterval: refetchIntervalMs,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: false,
    retry: false,
  });

  // 2. Số giấy tờ của tài xế hết hạn trong vòng 30 ngày
  const expiringQuery = useQuery({
    queryKey: ["drivers", "expiring-count", 30],
    queryFn: ({ signal }) =>
      driverProfileApi.listExpiring({ days: 30, page: 1, pageSize: 1 }, signal),
    context: queryContext,
    enabled: hasClient && isExpiringAllowed,
    staleTime: refetchIntervalMs,
    refetchInterval: refetchIntervalMs,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: false,
    retry: false,
  });

  const badges: NavBadgesMap = {};

  const pendingCount = pendingQuery.data?.length ?? 0;
  if (pendingCount > 0) {
    badges["app:tms-dispatch"] = {
      count: pendingCount,
      tooltipKey: "navigation.badges.suggestions",
    };
  }

  const expiringCount = expiringQuery.data?.totalItems ?? 0;
  if (expiringCount > 0) {
    badges["app:driver-expiring"] = {
      count: expiringCount,
      tooltipKey: "navigation.badges.expiringPapers",
    };
  }

  return badges;
};
