/** Vì sao app xếp xe đang chọn ở hạng đó. Chỉ lời do AI viết mới mang nhãn "AI gợi ý". */
import { Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";

import { StatusTag } from "@/components/ui/StatusTag";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import type { AiDispatchSession } from "@/types/ai/ai.types";
import type { StatusToneMap } from "@/types/status.types";
import type { TmsAiSuggestion } from "@/types/tms-flow/tmsFlow.types";
import { isWrittenByAi } from "@/utils/tms-flow/dispatchChecks";
import { summarizeSuggestionReasoning } from "@/utils/tms-flow/suggestionAssessment";

const TAG: StatusToneMap = { ai: { icon: <Sparkles />, tone: "suggestion" }, formula: "neutral" };

interface DispatchReasonCardProps {
  session?: AiDispatchSession;
  suggestion: TmsAiSuggestion;
}

export const DispatchReasonCard = ({ session, suggestion }: DispatchReasonCardProps) => {
  const { t } = useTranslation();
  const { dayTime } = useLoadFormat();
  const isAi = isWrittenByAi(suggestion);
  const text = (key: string, values?: Record<string, unknown>) => t(`dispatchBoard.reason.${key}`, values);

  return (
    <section className="panel-note" data-testid="dispatch-reason">
      <StatusTag label={text(isAi ? "ai" : "formula")} statusKey={isAi ? "ai" : "formula"} statusMap={TAG} />
      <strong>{text("title", { rank: suggestion.rank ?? 1, truck: suggestion.truckNumber ?? "" })}</strong>
      <p>
        {isAi
          ? summarizeSuggestionReasoning(suggestion.reasoning).join(" ")
          : `${text("byFormula")} ${text("formulaBasis")}`}
      </p>
      <p className="panel-note__source">
        {[
          isAi && text("byAi"),
          session && text("session", { number: session.number, time: session.startedAt ? dayTime(session.startedAt) : "" }),
        ].filter(Boolean).join(" ")}
      </p>
    </section>
  );
};
