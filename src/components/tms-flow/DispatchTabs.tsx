import { Segmented } from "antd";

import type { DispatchTab } from "@/utils/tms-flow/dispatchTabs";

export interface DispatchTabsProps {
  active: DispatchTab;
  canApprove: boolean;
  approvalCount?: number;
  onChange: (tab: DispatchTab) => void;
}

export const DispatchTabs = ({ active, canApprove, approvalCount, onChange }: DispatchTabsProps) => (
  <Segmented<DispatchTab>
    data-testid="dispatch-tabs"
    value={active}
    onChange={onChange}
    options={[
      { value: "queue", label: "Chờ điều phối" },
      { value: "tracking", label: "Theo dõi xe" },
      ...(canApprove
        ? [{ value: "approvals" as const, label: approvalCount ? `Chờ duyệt (${approvalCount})` : "Chờ duyệt" }]
        : []),
    ]}
  />
);
