import { useCan } from "@refinedev/core";
import { Spin } from "antd";
import { useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { DispatchTabs } from "@/components/tms-flow/DispatchTabs";
import { DispatchPage } from "@/pages/tms-flow/DispatchPage";
import { LiveTrackingPage } from "@/pages/tms-flow/LiveTrackingPage";
import { useTmsContext } from "@/hooks/tms-flow/useTmsContext";
import { dispatchTabTarget, parseDispatchTab, type DispatchTab } from "@/utils/tms-flow/dispatchTabs";

/** /tms/dispatch: một màn bản đồ, 3 tab. MapShell tự giữ lại Mapbox instance khi đổi tab. */
export function DispatchWorkspacePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const tms = useTmsContext();
  const access = useCan({ resource: "ai-dispatch", action: "AI_DISPATCH_VIEW" });
  const canApprove = access.data?.can === true;

  const changeTab = useCallback(
    (next: DispatchTab) => navigate(tms.buildUrl(dispatchTabTarget[next])),
    [navigate, tms],
  );

  const requested = parseDispatchTab(searchParams.get("tab"));
  if (requested === "approvals" && access.isLoading) {
    return <div className="tms-page tms-flow--centered"><Spin size="large" /></div>;
  }
  // Không có quyền duyệt thì quay về tab Chờ điều phối thay vì báo 403.
  const tab: DispatchTab = requested === "approvals" && !canApprove ? "queue" : requested;

  const renderTabs = (approvalCount?: number) => (
    <DispatchTabs active={tab} approvalCount={approvalCount} canApprove={canApprove} onChange={changeTab} />
  );

  // key={tab}: buộc DispatchPage mount lại giữa "queue" và "approvals" để không mang theo modal hay selection của tab trước.
  if (tab === "tracking") return <LiveTrackingPage key="tracking" renderTabs={renderTabs} />;
  return <DispatchPage key={tab} approvalsOnly={tab === "approvals"} renderTabs={renderTabs} />;
}
