/** Tab đang mở của Điều phối, đọc từ địa chỉ trang. Chờ duyệt và lịch sử cần quyền xem đề xuất. */
import { useLocation, useSearchParams } from "react-router-dom";

import { routes } from "@/constants/routes";
import { useDispatchPermissions } from "@/hooks/tms-flow/useDispatchSuggestion";

export type DispatchTab = "queue" | "tracking" | "pending" | "history";

export const useDispatchTab = (): { canView: boolean; isLoading: boolean; tab: DispatchTab } => {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const { canView, isLoading } = useDispatchPermissions();

  const tab = (): DispatchTab => {
    if (pathname === routes.tmsFlow.liveTracking) return "tracking";
    if (!canView && !isLoading) return "queue";
    if (params.get("tab") === "history") return "history";
    return params.get("view") === "pending" ? "pending" : "queue";
  };
  return { canView, isLoading, tab: tab() };
};
