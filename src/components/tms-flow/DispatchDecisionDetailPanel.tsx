import { Button, Tooltip } from "antd";
import { ExternalLink, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";

import { FlowPanel } from "@/components/tms-flow/FlowPanel";
import { SuggestionAssessmentTags } from "@/components/tms-flow/SuggestionAssessmentTags";
import { SuggestionTechnicalDetails } from "@/components/tms-flow/SuggestionTechnicalDetails";
import type { TmsApproval } from "@/types/tms-flow/tmsFlow.types";
import { summarizeSuggestionReasoning } from "@/utils/tms-flow/suggestionAssessment";

interface DispatchDecisionDetailPanelProps {
  /** Decision chosen in the list or by URL; undefined when none matches. */
  decision: TmsApproval | undefined;
  /** True when the URL asked for a specific decision or load. */
  hasRequestedDecision: boolean;
  onOpenShipment: (shipmentId: string) => void;
  onReview: (approval: TmsApproval) => void;
}

/** Right-hand panel of `/tms/approvals`: the chosen AI decision and its reasoning. */
export function DispatchDecisionDetailPanel({
  decision,
  hasRequestedDecision,
  onOpenShipment,
  onReview,
}: DispatchDecisionDetailPanelProps) {
  const { t } = useTranslation();
  const truckLabel = decision?.truck?.licensePlate
    ?? decision?.suggestion.truckNumber
    ?? decision?.truck?.number
    ?? decision?.suggestion.truckId;
  return (
    <FlowPanel
      action={
        decision?.load ? (
          <Button
            icon={<ExternalLink size={14} aria-hidden="true" />}
            onClick={() => onOpenShipment(decision.load?.id ?? "")}
          >
            Mở lô hàng
          </Button>
        ) : null
      }
      subtitle={
        decision?.load
          ? `Load #${decision.load.number}`
          : undefined
      }
      title={t("tmsDispatch.approval.detailTitle")}
    >
      {decision ? (
        <div className="tms-stack">
          <div className="tms-agent-card">
            <span className="tms-agent-card__kicker">
              <Sparkles size={14} aria-hidden="true" /> {t("tmsDispatch.assistant.recommendation")}
            </span>
            <Tooltip
              title={truckLabel}
            >
              <h3 className="tms-agent-card__title table-cell-ellipsis">
                {truckLabel}
                {decision.suggestion.driverName
                  ? ` · ${decision.suggestion.driverName}`
                  : ""}
              </h3>
            </Tooltip>
            <SuggestionAssessmentTags suggestion={decision.suggestion} />
            <ul className="tms-approval-reason tms-agent-card__body">
              {summarizeSuggestionReasoning(decision.suggestion.reasoning).map((sentence, index) => (
                <li key={`${index}-${sentence}`}>{sentence}</li>
              ))}
            </ul>
            <SuggestionTechnicalDetails suggestion={decision.suggestion} />
            <div className="tms-agent-card__actions">
              <Button
                block
                onClick={() => onReview(decision)}
                type="primary"
              >
                Xem và quyết định
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <p className="tms-empty">
          {hasRequestedDecision
            ? "Đề xuất được yêu cầu không còn trong hàng đợi chờ duyệt."
            : "Chọn một đề xuất đang chờ duyệt."}
        </p>
      )}
    </FlowPanel>
  );
}
