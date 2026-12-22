import { Collapse } from "antd";
import { useTranslation } from "react-i18next";

import type { TmsAiSuggestion } from "@/types/tms-flow/tmsFlow.types";
import {
  formatSuggestionConfidence,
  formatSuggestionScore,
  suggestionMetricItems,
} from "@/utils/tms-flow/presentation";

type SuggestionTechnicalSource = Pick<TmsAiSuggestion, "rank" | "score" | "confidence" | "metrics">;

/**
 * "Xem chi tiết kỹ thuật" của một gợi ý chọn xe: thứ hạng, điểm, độ tin cậy và
 * từng chỉ số đã định dạng — không in JSON thô của backend.
 */
export function SuggestionTechnicalDetails({ suggestion }: { suggestion: SuggestionTechnicalSource }) {
  const { t } = useTranslation();
  const notAvailable = t("tmsDispatch.assessment.notAvailable");
  const metrics = suggestionMetricItems(suggestion.metrics);

  return (
    <Collapse
      items={[{
        key: "technical",
        label: t("tmsDispatch.assessment.technicalDetails"),
        children: (
          <dl className="tms-technical-details" data-testid="suggestion-technical-details">
            <div><dt>{t("tmsDispatch.approval.fields.rank")}</dt><dd>{suggestion.rank ?? notAvailable}</dd></div>
            <div><dt>{t("tmsDispatch.approval.fields.rawScore")}</dt><dd>{formatSuggestionScore(suggestion.score) ?? notAvailable}</dd></div>
            <div><dt>{t("tmsDispatch.approval.fields.rawConfidence")}</dt><dd>{formatSuggestionConfidence(suggestion.confidence) ?? notAvailable}</dd></div>
            {metrics.length > 0 ? (
              metrics.map((item) => (
                <div key={item.key}><dt>{item.label}</dt><dd>{item.value}</dd></div>
              ))
            ) : (
              <div><dt>{t("tmsDispatch.approval.fields.metrics")}</dt><dd>{notAvailable}</dd></div>
            )}
            <div className="tms-technical-details__note">{t("tmsDispatch.assessment.thresholdNote")}</div>
          </dl>
        ),
      }]}
    />
  );
}
