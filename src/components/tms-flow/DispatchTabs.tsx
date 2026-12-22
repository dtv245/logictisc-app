import { Segmented } from "antd";
import { ClipboardList, Navigation, Sparkles } from "lucide-react";

import "@/components/tms-flow/DispatchControls.scss";
import type { DispatchTab } from "@/utils/tms-flow/dispatchTabs";

export interface DispatchTabsProps {
  active: DispatchTab;
  canApprove: boolean;
  approvalCount?: number;
  onChange: (tab: DispatchTab) => void;
}

export const DispatchTabs = ({ active, canApprove, approvalCount, onChange }: DispatchTabsProps) => (
  <Segmented<DispatchTab>
    className="tms-dispatch-tabs"
    data-testid="dispatch-tabs"
    value={active}
    onChange={onChange}
    options={[
      {
        value: "queue",
        label: (
          <span className="tms-dispatch-tabs__label">
            <ClipboardList aria-hidden="true" size={15} />
            <span>Chờ điều phối</span>
          </span>
        ),
      },
      {
        value: "tracking",
        label: (
          <span className="tms-dispatch-tabs__label">
            <Navigation aria-hidden="true" size={15} />
            <span>Theo dõi xe</span>
          </span>
        ),
      },
      ...(canApprove
        ? [{
            value: "approvals" as const,
            label: (
              <span
                aria-label={approvalCount ? `Chờ duyệt (${approvalCount})` : "Chờ duyệt"}
                className="tms-dispatch-tabs__label"
              >
                <Sparkles aria-hidden="true" size={15} />
                <span>Chờ duyệt</span>
                {approvalCount ? (
                  <span aria-hidden="true" className="tms-dispatch-tabs__badge">{approvalCount}</span>
                ) : null}
              </span>
            ),
          }]
        : []),
    ]}
  />
);
