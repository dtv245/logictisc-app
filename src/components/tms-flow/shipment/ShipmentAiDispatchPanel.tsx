/** Pending AI dispatch suggestion of a shipment, with a button to review it. */
import { Button, Tooltip } from "antd";

import { StatusTag } from "@/components/StatusTag";
import { FlowPanel } from "@/components/tms-flow/FlowPanel";
import type { TmsApproval } from "@/types/tms-flow/tmsFlow.types";

export interface ShipmentAiDispatchPanelProps {
  approval: TmsApproval | undefined;
  onReview: () => void;
}

export function ShipmentAiDispatchPanel({ approval, onReview }: ShipmentAiDispatchPanelProps) {
  return (
    <FlowPanel
      subtitle={
        approval
          ? `Mã đề xuất #${approval.suggestion.decisionId.slice(0, 8)}`
          : undefined
      }
      title="Điều phối AI"
    >
      {approval ? (
        <div className="tms-stack">
          <div className="tms-row">
            <StatusTag
              label={approval.suggestion.confidence ?? "Cần xác minh"}
              tone="neutral"
            />
            <span className="tms-muted">
              {approval.suggestion.rank == null
                ? "Chưa xếp hạng"
                : `Hạng #${approval.suggestion.rank}`}{" "}
              ·{" "}
              {approval.suggestion.score == null
                ? "Chưa có điểm"
                : `Điểm ${Number(approval.suggestion.score).toFixed(1)}`}
            </span>
          </div>
          <Tooltip title={approval.suggestion.reasoning}>
            <p className="tms-muted" style={{ margin: 0 }}>
              {approval.suggestion.reasoning}
            </p>
          </Tooltip>
          <Button onClick={onReview} type="primary">
            Xem và quyết định
          </Button>
        </div>
      ) : (
        <p className="tms-empty">
          Lô hàng này hiện không có đề xuất điều phối AI đang chờ duyệt.
        </p>
      )}
    </FlowPanel>
  );
}
