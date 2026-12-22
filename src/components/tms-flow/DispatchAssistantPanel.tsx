import { Button, Tooltip } from "antd";
import { Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";

import { DispatchSuggestionEmpty } from "@/components/tms-flow/DispatchSuggestionEmpty";
import { FlowPanel } from "@/components/tms-flow/FlowPanel";
import { SuggestionAssessmentTags } from "@/components/tms-flow/SuggestionAssessmentTags";
import type { TmsApproval, TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";
import { summarizeSuggestionReasoning } from "@/utils/tms-flow/suggestionAssessment";

interface DispatchAssistantPanelProps {
  focusedShipment: TmsShipmentView | undefined;
  /** Pending AI decisions of the focused shipment. */
  approvals: readonly TmsApproval[];
  onOpenOverview: () => void;
  onReview: (approval: TmsApproval) => void;
}

/** Right-hand panel of `/tms/dispatch`: AI suggestions for the focused shipment. */
export function DispatchAssistantPanel({
  focusedShipment,
  approvals,
  onOpenOverview,
  onReview,
}: DispatchAssistantPanelProps) {
  const { t } = useTranslation();
  return (
    <FlowPanel
      subtitle={focusedShipment ? `Load #${focusedShipment.number}` : undefined}
      title={t("tmsDispatch.assistant.title")}
    >
      {approvals.length === 0 ? (
        <div className="tms-stack">
          {focusedShipment ? (
            <DispatchSuggestionEmpty loadId={focusedShipment.id} />
          ) : (
            <>
              <p className="tms-empty">{t("tmsDispatch.assistant.empty")}</p>
              <Button
                icon={<Sparkles size={14} aria-hidden="true" />}
                onClick={onOpenOverview}
              >
                {t("tmsDispatch.assistant.openOverview")}
              </Button>
            </>
          )}
        </div>
      ) : (
        <div className="tms-stack">
          {approvals.map((approval) => {
            const { suggestion, truck } = approval;
            const truckLabel = truck?.licensePlate
              ?? suggestion.truckNumber
              ?? truck?.number
              ?? suggestion.truckId;
            const title = suggestion.driverName
              ? `${truckLabel} · ${suggestion.driverName}`
              : truckLabel;

            return (
              <div className="tms-agent-card" key={suggestion.decisionId}>
                <span className="tms-agent-card__kicker">
                  <Sparkles size={14} aria-hidden="true" /> {t("tmsDispatch.assistant.recommendation")}
                </span>
                <Tooltip title={title}>
                  <h3 className="tms-agent-card__title table-cell-ellipsis">{title}</h3>
                </Tooltip>
                <SuggestionAssessmentTags suggestion={suggestion} />
                <ul className="tms-approval-reason tms-agent-card__body">
                  {summarizeSuggestionReasoning(suggestion.reasoning).map((sentence, index) => (
                    <li key={`${index}-${sentence}`}>{sentence}</li>
                  ))}
                </ul>
                <div className="tms-agent-card__actions">
                  <Button
                    block
                    onClick={() => onReview(approval.load ? approval : { ...approval, load: focusedShipment })}
                    type="primary"
                  >
                    Xem và quyết định
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </FlowPanel>
  );
}
