import { useTranslation } from "react-i18next";

import { StatusTag } from "@/components/ui/StatusTag";
import type { TmsApproval } from "@/types/tms-flow/tmsFlow.types";
import {
  assessSuggestionConfidence,
  assessSuggestionScore,
  type SuggestionAssessmentLevel as SuggestionLevel,
} from "@/utils/tms-flow/suggestionAssessment";

const assessmentTone: Record<SuggestionLevel, "success" | "processing" | "warning" | "neutral"> = {
  verySuitable: "success",
  suitable: "processing",
  consider: "warning",
  unknown: "neutral",
};

export function SuggestionAssessmentTags({ suggestion }: { suggestion: TmsApproval["suggestion"] }) {
  const { t } = useTranslation();
  const scoreLevel = assessSuggestionScore(suggestion.score);
  const confidenceLevel = assessSuggestionConfidence(suggestion.confidence);

  return (
    <div className="tms-assessment-tags">
      <StatusTag
        className="tms-assessment-tag"
        label={t("tmsDispatch.assessment.fitLabel", { level: t(`tmsDispatch.assessment.levels.${scoreLevel}`) })}
        tone={assessmentTone[scoreLevel]}
      />
      <StatusTag
        className="tms-assessment-tag"
        label={t("tmsDispatch.assessment.confidenceLabel", { level: t(`tmsDispatch.assessment.levels.${confidenceLevel}`) })}
        tone={assessmentTone[confidenceLevel]}
      />
    </div>
  );
}
