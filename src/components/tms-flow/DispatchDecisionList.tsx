import { Checkbox, Tooltip } from "antd";
import { MapPin, Truck } from "lucide-react";

import "@/components/tms-flow/DispatchControls.scss";
import { SuggestionAssessmentTags } from "@/components/tms-flow/SuggestionAssessmentTags";
import type { TmsApproval } from "@/types/tms-flow/tmsFlow.types";

interface DispatchDecisionListProps {
  approvals: readonly TmsApproval[];
  /** Decision open in the detail panel. */
  focusedDecisionId: string | undefined;
  allSelected: boolean;
  selectedCount: number;
  isDecisionSelected: (decisionId: string) => boolean;
  onToggleDecision: (decisionId: string, checked: boolean) => void;
  onToggleAll: (checked: boolean) => void;
  onOpenDecision: (decisionId: string) => void;
}

/** Pending AI decisions on `/tms/approvals`, with bulk-approval checkboxes. */
export function DispatchDecisionList({
  approvals,
  focusedDecisionId,
  allSelected,
  selectedCount,
  isDecisionSelected,
  onToggleDecision,
  onToggleAll,
  onOpenDecision,
}: DispatchDecisionListProps) {
  return (
    <div className="tms-decision-list">
      {approvals.length > 0 ? (
        <div className="tms-decision-list__toolbar">
          <Checkbox
            checked={allSelected}
            indeterminate={selectedCount > 0 && selectedCount < approvals.length}
            onChange={(event) => onToggleAll(event.target.checked)}
          >
            Chọn tất cả ({approvals.length})
          </Checkbox>
          {selectedCount > 0 ? (
            <span className="tms-decision-list__selected-pill">
              Đã chọn {selectedCount}/{approvals.length}
            </span>
          ) : null}
        </div>
      ) : null}
      {approvals.map((approval) => {
        const { suggestion, truck } = approval;
        const isSelected = suggestion.decisionId === focusedDecisionId;
        const truckLabel = truck?.licensePlate ?? suggestion.truckNumber ?? truck?.number ?? suggestion.truckId;
        return (
          <div
            className={`tms-decision-row-wrap${isSelected ? " is-focused" : ""}${
              isDecisionSelected(approval.suggestion.decisionId) ? " is-checked" : ""
            }`}
            key={approval.suggestion.decisionId}
          >
            <Checkbox
              aria-label={`Chọn đề xuất ${approval.load?.number ?? approval.suggestion.decisionId}`}
              checked={isDecisionSelected(approval.suggestion.decisionId)}
              onChange={(event) => onToggleDecision(approval.suggestion.decisionId, event.target.checked)}
            />
            <button
              className={`tms-decision-row tms-decision-row--approval${isSelected ? " is-selected" : ""}`}
              aria-pressed={isSelected}
              data-testid={`decision-row-${approval.suggestion.decisionId}`}
              onClick={() => onOpenDecision(approval.suggestion.decisionId)}
              type="button"
            >
              <div className="tms-decision-row__header">
                <Tooltip
                  title={
                    approval.load
                      ? `#${approval.load.number} · ${approval.load.name}`
                      : `Đề xuất ${approval.suggestion.decisionId.slice(0, 8)}`
                  }
                >
                  <strong className="table-cell-ellipsis">
                    {approval.load
                      ? `#${approval.load.number} · ${approval.load.name}`
                      : `Đề xuất ${approval.suggestion.decisionId.slice(0, 8)}`}
                  </strong>
                </Tooltip>
              </div>
              {approval.load ? (
                <div className="tms-decision-row__lane table-cell-ellipsis">
                  <MapPin size={12} aria-hidden="true" />
                  <span>{approval.load.originCity} → {approval.load.destinationCity}</span>
                </div>
              ) : null}
              <div className="tms-decision-row__sub table-cell-ellipsis">
                <Truck size={12} aria-hidden="true" />
                <Tooltip
                  title={`${truckLabel}${suggestion.driverName ? ` · ${suggestion.driverName}` : ""}`}
                >
                  <span className="table-cell-ellipsis">
                    {truckLabel}
                    {suggestion.driverName
                      ? ` · ${suggestion.driverName}`
                      : ""}
                  </span>
                </Tooltip>
              </div>
              <div className="tms-decision-row__tags">
                <SuggestionAssessmentTags suggestion={approval.suggestion} />
              </div>
            </button>
          </div>
        );
      })}
      {approvals.length === 0 ? (
        <p className="tms-empty">Không có đề xuất điều phối AI đang chờ duyệt.</p>
      ) : null}
    </div>
  );
}
