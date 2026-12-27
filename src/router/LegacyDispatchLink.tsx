/**
 * Link cũ của màn Điều phối: `/tms/approvals` nay là chính màn Điều phối,
 * `/tms/dispatch?tab=tracking` nay là trang Bản đồ xe. Giữ nguyên xe, đơn và đề xuất trong link.
 */
import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";

import { routes } from "@/constants/routes";

export const LegacyDispatchLink = ({ children }: { children?: ReactNode }) => {
  const { pathname, search } = useLocation();
  const params = new URLSearchParams(search);
  const tab = params.get("tab");
  const isTracking = tab === "tracking";
  if (pathname === routes.tmsFlow.dispatch && !isTracking && tab !== "approvals") return children;

  params.delete("tab");
  const path = isTracking ? routes.tmsFlow.liveTracking : routes.tmsFlow.dispatch;
  const query = params.toString();
  return <Navigate replace to={query ? `${path}?${query}` : path} />;
};
