/** `/tms/approvals` và `/tms/live-tracking` cũ: chuyển sang tab tương ứng của `/tms/dispatch`, giữ nguyên query param. */
import { Navigate, useLocation } from "react-router-dom";

import { routes } from "@/constants/routes";

export const LegacyDispatchTabRedirect = ({ tab }: { tab: "tracking" | "approvals" }) => {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  params.set("tab", tab);
  return <Navigate replace to={`${routes.tmsFlow.dispatch}?${params.toString()}`} />;
};
